// Material fields are keyed to positions in object space. Scratches stay put
// as the spectator rotates an object, including across lathe seams.
import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
const noise = new ImprovedNoise()
export const fb = (x, y, z) =>
  noise.noise(x, y, z) +
  0.47 * noise.noise(2.13 * x + 1, 2.13 * y + 3, 2.13 * z - 0.43) +
  0.19 * noise.noise(5.33 * x + 3, 5.33 * y - 1, 5.33 * z + 8)
export const rn = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const field = `
float exHash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float exN(vec2 p){
 vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 return mix(mix(exHash(i),exHash(i+vec2(1,0)),t.x),mix(exHash(i+vec2(0,1)),exHash(i+1.),t.x),t.y);
}
float exF(vec2 p){
 return .53*exN(p)+.267*exN(2.37*p+7.1)+.137*exN(5.28*p)+.066*exN(10.2*p-8.3);
}
`
export function patterned(mat, code, tail = '', params = {}, extra = '') {
  const inject = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => {
    inject.call(mat, s, r)
    Object.assign(s.uniforms, params)
    s.vertexShader =
      'varying vec3 exP; varying vec3 exNrm;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nexP=position;exNrm=normal;')
    s.fragmentShader =
      'varying vec3 exP; varying vec3 exNrm;\n' +
      extra +
      '\n' +
      field +
      s.fragmentShader
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + code + '\n')
        .replace('#include <opaque_fragment>', tail + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => code + tail + extra
  return mat
}
// Refracted optical depth and the shadow of the meniscus, all evaluated in
// a local volume. Samples use a lit, neutral backing in the liquid layer.
export function absorb(m, r, top, tint, base = 0.7, dose = 1) {
  const p = { exLiquid: { value: new T.Vector4(r, top, base, dose) }, exTint: { value: new T.Color(tint) } }
  patterned(
    m,
    '',
    `
 float R=exLiquid.x,depth=exLiquid.y-exP.y;
 float incidence=abs(dot(normalize(vViewPosition),normal));
 float liquidAngle=1.-smoothstep(.42,.94,abs(exNrm.y));
 float width=pow(max(.001,incidence),.78);
 float fillet=smoothstep(.002,.055,depth/R);
 float opticalPath=exLiquid.w*mix(.79, .17+width*1.03,liquidAngle);
 vec3 trans=pow(max(exTint,vec3(.0001)),vec3(opticalPath));
 float rim=exp(-pow(abs(depth/R-.035)*10.,2.));
 float caustic=.85+.11*sin(depth*4.)+.20*cos(exP.x*4.+exP.z*2.)+.18*exF(exP.xy*3.2);
 float cusp=pow(1.-incidence,4.2);
 outgoingLight=outgoingLight*(.11+.35*cusp)+trans*exLiquid.z*caustic*(1.-.68*rim)+vec3(.02,.025,.026)*cusp;
 outgoingLight+=vec3(1.,.91,.83)*pow(max(0.,dot(reflect(-normalize(vViewPosition),normal),normalize(vec3(-.3,.6,1.)))),145.)*.94;
 diffuseColor.a=clamp(.83+.12*rim+.04*width,.0,.99);
 `,
    p,
    'uniform vec4 exLiquid; uniform vec3 exTint;',
  )
  return p.exLiquid.value
}
export function brushed(m, finish, scale = 1) {
  return patterned(
    m,
    `
 vec3 nn=abs(exNrm);nn*=nn;
 vec2 face=exP.xy*nn.z+exP.zy*nn.x+exP.xz*nn.y;
 vec2 p=face*exWear.y;
 float diskSide=1.-smoothstep(.07,.99,abs(exNrm.y));
 float track=mix(length(exP.xz),exP.y,diskSide)*exWear.y;
 float age=exF(p*6.+1.1), spot=exN(p*105.);
 float hair=exN(vec2(track*490.,p.x*2.6));
 float dust=smoothstep(.81,1.,spot)*.66;
 float fleck=smoothstep(.5,.76,age)*smoothstep(.34,.79,exN(p*33.));
 float scratch=pow(exN(p*mat2(131.,-2.4,417.,1.2)),9.);
 float cut=mix(hair-.5,spot-.5,exWear.x);
 roughnessFactor=clamp(roughnessFactor+cut*.17+age*.087-.043+scratch*.18+fleck*.15,.13,.94);
 normal=normalize(normal+vec3(cut+.3*scratch,dust*.32+.6*cut-.032,(age-.5)*.35)*(.057+.084*exWear.x));
 diffuseColor.rgb*=vec3(1.+(age-.5)*.17+(spot-.5)*.16-fleck*.18-dust*.14);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,.9,.73),fleck*.38);
 `,
    '',
    { exWear: { value: new T.Vector2(finish, scale) } },
    'uniform vec2 exWear;',
  )
}
// Irregular porous surfaces, ranging from tarnish to a solidified casting.
export function oxidized(m, density = 1, scale = 1) {
  return patterned(
    m,
    `
 vec2 pp=(exP.xy+vec2(.49,-.34)*exP.z)*exWear.y;
 float patina=exF(pp*3.73+exF(pp*5.7)*1.8);
 float tooth=exF(pp*31.+.68*patina);
 float pits=smoothstep(.52,.7,tooth+.18*(patina-.5));
 float flecks=exN(pp*290.)-.5;
 float flake=smoothstep(.62,.74,exN(pp*79.3));
 float old=clamp(exWear.x*(smoothstep(.37,.76,patina)+pits*.26),0.,1.);
 roughnessFactor=clamp(roughnessFactor+old*.24-.113+flecks*.11+flake*.16,.18,.89);
 metalnessFactor*=1.-old*.5;
 diffuseColor.rgb*=mix(vec3(1.08),vec3(.27,.26,.24),old)*(.94+flecks*.54-.27*pits+.16*flake);
 vec3 slope=vec3(tooth-.5+.42*flecks,patina-.5+.43*flecks,flake*.41);
 normal=normalize(normal+slope*exWear.x*.6);
 `,
    '',
    { exWear: { value: new T.Vector2(density, scale) } },
    'uniform vec2 exWear;',
  )
}
