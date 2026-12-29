import * as T from 'three'
import { seed, tau } from '../experiments/energy.js'

const common = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false }
const uniforms = (data) => Object.fromEntries(Object.entries(data).map(([k, value]) => [k, { value }]))
const add = (scene, o) => {
  o.frustumCulled = false
  scene.add(o)
  return o
}
export function mist(scene) {
  const u = uniforms({ clock: 0, lit: 0, aspect: 1, tint: new T.Color(), fire: 0, crowd: 0, age: 0, drive: 1 })
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,.999,1.);}`,
      fragmentShader: `varying vec2 st;
  uniform float aspect,clock,lit,fire,crowd,age,drive;
  uniform vec3 tint;
  float hash(vec2 p){
   vec3 a=fract(p.xyx*vec3(.1073,.1099,.1031));
   a+=dot(a,a.yzx+31.16);return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float turbulence(vec2 a){
    float f=0.,power=.52;
    for(int j=0;j<5;j++){f+=power*noise(a);a=mat2(1.54,1.29,-1.29,1.54)*a+3.67;power*=.495;}
    return f;
  }
  void main(){
    vec2 p=st*vec2(max(1.,aspect),max(1.,1./aspect));
    float v=1.-smoothstep(.37,1.76,length(st));
    vec2 a=mix(p.yx,p.xy,fire)*vec2(1.73,.89)-vec2(.04*age,clock*(1.2+1.1*fire));
    float m=turbulence(a+3.14),d=turbulence(a-vec2(4.2*m,1.17*m));
    float n=turbulence(2.9*a+vec2(m*5.13,d*3.39));
    float sheets=pow(max(0.,n*d*1.8),2.);
    float band=a.x+.29*(d-.5)+.43*(m-.5)+.28*(n-.5);
    float f=fire>.5?exp(-band*band*.55):exp(-band*band*1.52)+.35*exp(-abs(band)*18.);
    vec3 gas=mix(vec3(.126,.322,.66),tint,.29+.36*n);
    vec3 thermal=mix(vec3(.75,.13,.035),tint,.47+.44*m);
    vec3 fog=mix(gas,thermal,fire);
    float shape=(.19+.83*crowd)*(.15+sheets)*(f+.09);
    vec3 c=vec3(.011,.021,.055)+.012*(hash(gl_FragCoord.xy)-.5)
      +vec3(.047,.13,.281)*exp(-dot(p,p)*1.43)*(.38+.76*drive);
    c+=drive*v*(fog*shape+vec3(.018,.054,.141)*m);
    c+=drive*lit*tint*v*(.086+.16*sheets);
    c+=v*drive*(.64+.36*lit)*vec3(.142,.258,.45)*pow(max(.0,m-.31),2.);
    c+=.041*v*vec3(.3,.9,1.)*exp(-32.*abs(p.y-.11-1.63*p.x));
    gl_FragColor=vec4(c,1.);
  }`,
    }),
  )
  sky.renderOrder = -100
  add(scene, sky)
  return u
}

// Static probability samples. A split into pin-sharp specks and
// diffracted flecks carries fine structure through small phone viewports.
export function pointCloud(scene, count) {
  const u = uniforms({ tint: new T.Color(), gain: 1, px: 2, nearZ: 0 })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * count), 3))
  const a = add(
    scene,
    new T.Points(
      geo,
      new T.ShaderMaterial({
        ...common,
        uniforms: u,
        vertexShader: `
   uniform float px,nearZ; varying float spark,defocus,fade;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    float t=fract(dot(position,vec3(73.84,112.39,245.091)));
    spark=pow(t,22.);
    float d=abs(p.z+nearZ);
    defocus=smoothstep(.51,1.16,d);
    fade=clamp(1.05+(p.z+nearZ)*.35,.26,1.52);
    gl_PointSize=clamp((.82+spark*.65+defocus*1.85)*px,1.5,16.);
    gl_Position=projectionMatrix*p;
   }`,
        fragmentShader: `
    uniform float gain; uniform vec3 tint;varying float spark,defocus,fade;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float d=dot(p,p);
      float core=exp(-42.*d)+.31*exp(-14.*d);
      vec3 col=mix(tint,vec3(1.),.08+.39*spark);
      float a=gain*fade*(.236+spark*.62)*mix(1.,.17,defocus);
      gl_FragColor=vec4(col*core,a);
    }`,
      }),
    ),
  )
  return {
    a,
    replace(arr) {
      geo.attributes.position.array.set(arr)
      geo.attributes.position.needsUpdate = true
    },
    light(tint, gain, px, camera) {
      u.tint.value.copy(tint)
      u.gain.value = gain
      u.px.value = px
      u.nearZ.value = -a.position.clone().applyMatrix4(camera.matrixWorldInverse).z
    },
  }
}

// Instanced camera-facing glints. No point-size limit for close-up blooms.
export function lights(scene, capacity) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 2, 3, 0])
  const attr = (n) =>
    new T.InstancedBufferAttribute(new Float32Array(capacity * n), n).setUsage(T.DynamicDrawUsage)
  const xyz = attr(3),
    rgb = attr(3),
    span = attr(4)
  geo.setAttribute('rayCentre', xyz)
  geo.setAttribute('light', rgb)
  geo.setAttribute('span', span)
  add(
    scene,
    new T.Mesh(
      geo,
      new T.ShaderMaterial({
        ...common,
        vertexShader: `
    attribute vec3 rayCentre,light;attribute vec4 span;
    varying vec2 uv0;varying vec3 col;varying float glyph;
    void main(){
      uv0=position.xy;col=light;glyph=span.w;
      vec4 q=modelViewMatrix*vec4(rayCentre,1.);
      float a=cos(span.z),b=sin(span.z);
      q.xy+=mat2(a,b,-b,a)*(uv0*span.xy);
      gl_Position=projectionMatrix*q;
    }`,
        fragmentShader: `
    varying vec2 uv0;varying vec3 col;varying float glyph;
    void main(){
     float r=dot(uv0,uv0);
     float glow=exp(-6.*r);
     float t=glow;
     if(glyph>.5){
       float d=sqrt(r);
       if(glyph<1.5)t=glow*.27+exp(-23.*r)*.58+exp(-280.*r)*1.8;
       else if(glyph<2.5)t=glow*.5+exp(-pow(abs(d-.61)*10.,2.))*.19;
       else t=glow*.17+exp(-28.*r)*.86+exp(-136.*r)*1.71;
     }
     gl_FragColor=vec4(col*t,1.);
    }`,
      }),
    ),
  )
  let i = 0
  return {
    begin() {
      i = 0
    },
    point(p, c, r, gain, mode = 0, length = r, rotation = 0) {
      if (gain < 0.0001 || i >= capacity) return
      xyz.setXYZ(i, p.x, p.y, p.z)
      rgb.setXYZ(i, c.r * gain, c.g * gain, c.b * gain)
      span.setXYZW(i, length, r, rotation, mode)
      i++
    },
    end() {
      geo.instanceCount = i
      xyz.needsUpdate = rgb.needsUpdate = span.needsUpdate = true
    },
  }
}

// A surrounding ensemble, deliberately synthetic. Scene time determines
// every position and clock offset, including when running in reverse.
export function bath(scene) {
  const rng = seed(37347),
    n = 1300
  const pos = new Float32Array(3 * n),
    extra = new Float32Array(4 * n)
  for (let i = 0; i < n; i++) {
    pos.set([(rng() - 0.5) * 8, (rng() - 0.5) * 8, rng() * 5 - 3.85], 3 * i)
    extra.set([rng(), rng(), rng() * tau, rng()], 4 * i)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('misc', new T.BufferAttribute(extra, 4))
  const u = uniforms({ clock: 0, tint: new T.Color(), px: 1, fire: 0, gain: 1, crowd: 0 })
  add(
    scene,
    new T.Points(
      geo,
      new T.ShaderMaterial({
        ...common,
        uniforms: u,
        vertexShader: `uniform float clock,px,fire,crowd;attribute vec4 misc;
   varying float opacity,heat,defocus;
   void main(){
    vec3 p=position;
    float v=misc.y*.81+.18;
    p.x+=.18*sin(misc.z+clock*8.);
    p.y+=.21*cos(misc.z+clock*7.);
    float drift=clock*(1.2+v*2.8);
    p.x=mix(mod(p.x+drift+4.,8.)-4.,p.x,fire);
    p.y=mix(p.y,mod(p.y+drift+4.,8.)-4.,fire);
    p.z+=.3*sin(misc.z+clock*6.);
    vec4 view=modelViewMatrix*vec4(p,1.);
    heat=pow(.5+.5*sin(clock*(13.+misc.x*17.)+misc.z),5.);
    defocus=smoothstep(1.8,3.62,abs(view.z+8.));
    gl_PointSize=clamp(px*(.28+misc.w*misc.w)*(1.9+heat*9.6+defocus*7.)*(.34+crowd),1.,82.);
    opacity=(.28+.58*crowd)*(.27+misc.w)*(.35+heat)*(.04+.96*smoothstep(.24,1.94,length(p.xy)+crowd*.6));
    gl_Position=projectionMatrix*view;
   }`,
        fragmentShader: `
    uniform vec3 tint;uniform float fire,gain;varying float opacity,heat,defocus;
    void main(){
      float d=dot(gl_PointCoord-.5,gl_PointCoord-.5);
      vec3 c=mix(mix(vec3(.4,.74,1.),vec3(.93,.38,.145),fire),tint,.13+.81*heat);
      float a=exp(-20.*d)*.42+exp(-91.*d)*.61+exp(-352.*d)*1.03;
      float b=(1.-smoothstep(.109,.147,d))*.093+.13*exp(-pow(abs(d-.12)*54.,2.));
      gl_FragColor=vec4(c*mix(a,b,defocus),gain*opacity);
    }`,
      }),
    ),
  )
  return u
}
