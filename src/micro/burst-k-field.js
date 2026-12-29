// A symbolic light field. The three overlapping distributions fade independently.
// Points are graphics samples; there are no electron paths or calculated orbitals.
import * as T from 'three'

const hash = `
float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
    mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
    mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`
const shellVertex = `
varying vec3 eyePos;
varying vec3 normalV;
varying vec3 local;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  eyePos=p.xyz;
  normalV=normalize(normalMatrix*normal);
  local=position;
  gl_Position=projectionMatrix*p;
}`

// Reflect a small, asymmetric bank of soft boxes on each atom. Purple is the
// identity colour for potassium; it does not stand for an emission spectrum.
export function lacquer() {
  return new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color() },
      secondary: { value: new T.Color() },
      energy: { value: 0 },
      amount: { value: 1 },
      metal: { value: 0 },
      spark: { value: 0 },
    },
    vertexShader: shellVertex,
    fragmentShader: `
uniform vec3 tint,secondary;
uniform float energy,amount,metal,spark;
varying vec3 eyePos,normalV,local;
${hash}
void main(){
 vec3 n=normalize(normalV),v=-normalize(eyePos);
 vec3 r=reflect(-v,n);
 float face=max(0.,dot(n,v));
 float fres=pow(1.-face,2.9);
 vec3 diff=normalize(vec3(-.42,.76,.49));
 float a=dot(n,diff);
 float sky=smoothstep(-.58,1.,a);
 vec3 pc=local*2.4;
 float fld=noise(pc*1.2);
 float clouds=noise(pc*4.6+fld*4.)*.6+.4*noise(pc*9.+fld*6.);
 float dust=hash(floor(pc*56.));
 vec3 beam=vec3(.22,.79,1.);
 vec3 key=vec3(1.,.90,.77);
 float streak=pow(1.-abs(r.y-.25)*.55,26.) * smoothstep(.2,.59,-r.x);
 float glint=pow(max(0.,dot(r,diff)),35.);
 float wide=exp(-38.*pow(abs(r.y-.57),2.)-5.*pow(abs(r.x+.51),2.))*smoothstep(.0,.4,r.z);
 float window=smoothstep(.84,.98,dot(r,normalize(vec3(.74,.3,-.41))));
 float reflections=.4+.6*sky;
 vec3 base=mix(tint*.14,tint,sky*sky*.91+.12);
 base+=secondary*(pow(1.-face,1.65)*.89+.14*clouds+.11*max(0.,-n.y));
 base+=secondary*.48*smoothstep(.70,.85,clouds)+secondary*.27*smoothstep(.973,1.,dust);
 base+=metal*(.07+.47*smoothstep(.2,.75,r.y))*vec3(.68,.63,.83)*reflections;
 base+=metal*.36*vec3(.4,.46,.8)*pow(max(0.,1.-abs(r.y+.3)),9.);
 base+=streak*key*.68+glint*key*2.1+wide*key*.83+window*beam*.66;
 base+=fres*(.77+.4*abs(n.x))*mix(beam,key,.46);
 vec3 rimLight=mix(secondary,vec3(.46,1.,.93),.42);
 base+=energy*rimLight*(.24+.84*smoothstep(.18,.85,1.-face));
 base+=spark*vec3(.78,.39,.66)*(.18+.66*max(0.,dot(n,normalize(vec3(-eyePos.x,1.,0.)))));
 base=base/(.89+base*.48);
 gl_FragColor=vec4(base*amount,1.);
 #include <colorspace_fragment>
}`,
  })
}

export function atmosphere() {
  const plane = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { time: { value: 0 }, aspect: { value: 1 }, flash: { value: 0 }, heat: { value: 0 } },
      vertexShader: `
     varying vec2 vUv;
     void main(){vUv=uv; gl_Position=vec4(position.xy,.9999,1.);}
    `,
      fragmentShader: `
    varying vec2 vUv;
    uniform float time,aspect,flash,heat;
    ${hash}
    void main(){
      vec2 u=vUv-.5;
      u.x*=aspect;
      float grain=hash(floor(vec3(gl_FragCoord.xy,0.)));
      float a=noise(vec3(u.x*14.-u.y*5.6,u.y*1.6,time*1.3));
      float b=noise(vec3(u.x*47.-u.y*16.6+1.2*a,u.y*2.6,time*2.6));
      float shaft=pow(a*.65+b*.35,3.)*smoothstep(-.49,.25,u.y);
      float plume=noise(vec3(u*5.5+a*.66,time));
      float center=exp(-4.4*dot(u,u));
      float wet=1.-smoothstep(.01,.22,u.y);
      vec3 base=mix(vec3(.038,.025,.095),vec3(.017,.087,.148),wet);
      base+=vec3(.025,.095,.145)*center*plume;
      base+=vec3(.085,.29,.31)*shaft*wet;
      base+=vec3(.08,.08,.17)*smoothstep(.0,.23,u.y)*center;
      float vein=pow(.5+.5*sin(19.*u.x+11.*u.y+9.*a+6.*b),11.);
      float bar=exp(-1100.*pow(abs(u.y-.061+.011*sin(13.*u.x-time*23.)),2.));
      base+=vec3(.075,.165,.21)*vein*shaft;
      base+=vec3(.128,.27,.39)*bar*center*(.25+heat*.81+flash);
      base+=vec3(.29,.058,.32)*heat*center*plume;
      base+=flash*vec3(.29,.19,.32)*center*(.34+shaft*1.8+plume*.55);
      base*=.59+.41*center;
      gl_FragColor=vec4(base+.012*(grain-.5),1.);
    }`,
    }),
  )
  plane.frustumCulled = false
  plane.renderOrder = -50
  return plane
}

// A shallow surface cutaway behind the pair. Ripples and backlight align to
// the macro cue. No molecular-scale waterline or interface speed is inferred.
export function surface() {
  const g = new T.PlaneGeometry(14, 6, 112, 48)
  g.rotateX(-Math.PI / 2)
  const m = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, heat: { value: 0 }, flash: { value: 0 }, disturb: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
    uniform float time,disturb,heat;
    varying vec3 worldP;
    void main(){
      vec3 p=position;
      float d=length(p.xz+vec2(0.,-2.));
      float q=time-.443;
      float k=sin(d*8.-time*87.+p.z*.6)*.056*heat;
      k+=sin(d*6.-q*101.)*.11*disturb*exp(-abs(d-1.1-q*18.));
      p.y+=k+.055*sin(p.x*1.76+time*5.)*cos(p.z*2.9+time*6.);
      worldP=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
      varying vec3 worldP;
      uniform float time,flash,heat;
      void main(){
        vec3 norm=normalize(cross(dFdx(worldP),dFdy(worldP)));
        vec2 p=worldP.xz;
        float edge=smoothstep(1.5,3.,p.y);
        float striation=sin(p.x*1.6-time*4.)*.47+sin(p.y*4.5+time*4.5)*.17;
        float line=pow(abs(cos(p.y*4.+striation+p.x*.15)),6.);
        float highlight=pow(abs(dot(norm,normalize(vec3(-.12,1.,.15)))),32.);
        vec3 c=vec3(.048,.38,.56)*(.19+highlight*.44+line*.38);
        c+=vec3(.33,.24,.69)*heat*line+vec3(.7,.58,.95)*flash*highlight;
        gl_FragColor=vec4(c,(.14+edge*.55)*(.96-.78*smoothstep(1.,5.,abs(p.x))));
      }`,
  })
  const o = new T.Mesh(g, m)
  o.position.set(0, 0.18, -3.47)
  o.renderOrder = -12
  return o
}

export function field(rng, n, rgb) {
  const geo = new T.BufferGeometry()
  const pos = [],
    strength = []
  for (let i = 0; i < n; i++) {
    const phi = rng() * 2 * Math.PI,
      y = rng() * 2 - 1,
      x = Math.sqrt(1 - y * y)
    const r = 0.6 + rng() ** 2 * 0.45
    pos.push(x * r * Math.cos(phi), y * r, x * r * Math.sin(phi))
    strength.push(0.25 + 0.75 * rng() ** 2)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('gain', new T.Float32BufferAttribute(strength, 1))
  const m = new T.ShaderMaterial({
    uniforms: { alpha: { value: 0.1 }, rgb: { value: new T.Color(rgb) }, size: { value: 2 } },
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute float gain;
      uniform float size;
      varying float intensity;
      void main(){
        intensity=gain;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=max(1.,size*(.8+gain));
      }`,
    fragmentShader: `
      varying float intensity;
      uniform vec3 rgb;
      uniform float alpha;
      void main(){
        vec2 d=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(rgb,alpha*intensity*exp(-5.*dot(d,d)));
      }`,
  })
  return new T.Points(geo, m)
}

// Annular backlight for a labelled atom. Orthographic billboards never change
// the atom inventory or encode a physical length.
export function corona(color) {
  const o = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color(color) }, gain: { value: 0 }, phase: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    varying vec2 uv0;
    void main(){
      uv0=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    varying vec2 uv0;
    uniform float gain,phase;
    uniform vec3 tint;
    void main(){
      float d=length(uv0),phi=atan(uv0.y,uv0.x);
      float inner=exp(-d*d*7.);
      float rim=exp(-pow(abs(d-.467)*32.,2.))*(.71+.28*cos(phi*4.+phase));
      float vein=pow(max(0.,cos(phi*21.+sin(phi*6.+phase))),5.)*inner;
      gl_FragColor=vec4(tint,gain*(inner*1.15+.34*rim+.20*vein));
    }`,
    }),
  )
  o.renderOrder = 1
  return o
}
