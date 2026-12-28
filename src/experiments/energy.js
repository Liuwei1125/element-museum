import * as T from 'three'
export const s = (p, a = 0, b = 1) => T.MathUtils.smoothstep(p, a, b)
export const pulse = (p, a, b, c, d) => s(p, a, b) * (1 - s(p, c, d))
export const seed = (n) => () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
export const tau = Math.PI * 2
export const v = (...args) => new T.Vector3(...args)
export function attach(g, o, x = 0, y = 0, z = 0) {
  g.add(o)
  o.position.set(x, y, z)
  return o
}
export const mesh = (g, geo, m, ...xyz) => attach(g, new T.Mesh(geo, m), ...xyz)
export const metal = (color = 0xd9dfec, roughness = 0.24, metalness = 0.94, options = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...options })
export const glass = (color = 0xdaedff, opacity = 0.19) =>
  new T.MeshPhysicalMaterial({
    color,
    roughness: 0.05,
    metalness: 0.18,
    clearcoat: 1,
    transparent: true,
    opacity,
    side: T.DoubleSide,
    depthWrite: false,
  })
export const emit = (color, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity) })
export const tube = (g, m, pts, r = 0.022, res = 96) =>
  mesh(
    g,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => (Array.isArray(p) ? v(...p) : p))), res, r, 10),
    m,
  )
export const lathe = (g, m, points, ...xyz) =>
  mesh(
    g,
    new T.LatheGeometry(
      points.map((a) => new T.Vector2(...a)),
      96,
    ),
    m,
    ...xyz,
  )
export function hoop(g, m, r, t, y = 0) {
  const o = mesh(g, new T.TorusGeometry(r, t, 10, 96), m, 0, y, 0)
  o.rotation.x = Math.PI * 0.5
  return o
}
const rgb = (c) => new T.Color(c).convertLinearToSRGB()
const additive = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }
// Camera-facing diffraction and bloom lobes, anchored in three-dimensional space.
export function glare(g, color, size, star = 0, x = 0, y = 0, z = 0) {
  const m = new T.ShaderMaterial({
    ...additive,
    depthTest: false,
    uniforms: { tint: { value: rgb(color) }, power: { value: 1 }, star: { value: star } },
    vertexShader: `varying vec2 q;
 void main(){
   q=uv*2.-1.;
   vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
   mv.xy+=position.xy*vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
   gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `varying vec2 q;
 uniform vec3 tint;uniform float power,star;
 void main(){
   float r=length(q);
   float a=max(0.,exp(-r*4.4)-.013);
   float f=.40*a*a+.25*a+1.9*exp(-r*21.);
   float beam=exp(-abs(q.y)*135.)*exp(-abs(q.x)*4.5)+.5*exp(-abs(q.x)*196.-abs(q.y)*9.);
   gl_FragColor=vec4(tint*(f+star*beam)*(1.-smoothstep(.73,1.,r)),power);
 }`,
  })
  const obj = mesh(g, new T.PlaneGeometry(), m, x, y, z)
  obj.scale.setScalar(size)
  obj.renderOrder = 30
  obj.frustumCulled = false
  return Object.assign(
    (a) => {
      obj.visible = a > 0.001
      m.uniforms.power.value = a
    },
    { obj },
  )
}

let noisePixels
// A seamlessly tiled, four-channel field. Hardware trilinear interpolation
// allows warped, advected density to be sampled in depth without billboard layers.
function cloudField() {
  const N = 64,
    rand = seed(4730)
  if (!noisePixels) {
    noisePixels = new Uint8Array(N ** 3 * 4)
    for (let k = 0; k < 4; k++) {
      const base = [8, 16, 32, 64][k],
        mask = base - 1,
        sample = new Float32Array(base ** 3)
      for (let i = 0; i < sample.length; i++) sample[i] = rand()
      const at = (x, y, z) => sample[(x & mask) + base * ((y & mask) + base * (z & mask))]
      function lerp(a, b, k) {
        return a + k * (b - a)
      }
      for (let i = 0; i < N ** 3; i++) {
        const x = ((i % N) * base) / N,
          y = ((Math.floor(i / N) % N) * base) / N,
          z = (Math.floor(i / N / N) * base) / N
        const a = x | 0,
          b = y | 0,
          c = z | 0,
          u = s(x - a),
          v = s(y - b),
          w = s(z - c)
        const row = (b, c) => lerp(at(a, b, c), at(a + 1, b, c), u)
        const plane = (c) => lerp(row(b, c), row(b + 1, c), v)
        noisePixels[i * 4 + k] = lerp(plane(c), plane(c + 1), w) * 255
      }
    }
  }
  const tex = new T.Data3DTexture(noisePixels, N, N, N)
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
// 3-D, optically integrated plume with view-dependent path length. mode 1
// is a travelling flame front, mode 2 a progressively dispersing vapour.
export function volume(g, color, hot, mode = 0) {
  const m = new T.ShaderMaterial({
    ...additive,
    side: T.DoubleSide,
    uniforms: {
      field: { value: cloudField() },
      clock: { value: 0 },
      power: { value: 1 },
      shade: { value: rgb(color) },
      hot: { value: rgb(hot) },
      kind: { value: mode },
      age: { value: 0 },
    },
    vertexShader: `varying vec3 ray,eye;
    void main(){
     eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
     ray=position-eye;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `varying vec3 ray,eye;
   uniform highp sampler3D field;
   uniform vec3 shade,hot;
   uniform float clock,power,kind,age;
   vec4 turb(vec3 p){return texture(field,p)-.5;}
   void main(){
     bool inside=all(lessThan(abs(eye),vec3(1.)));
     if(inside==gl_FrontFacing)discard;
     vec3 dir=normalize(ray), r=1./dir;
     vec3 l=(-1.-eye)*r,h=(1.-eye)*r,ln=min(l,h),hn=max(l,h);
     float start=max(max(ln.x,ln.y),ln.z),end=min(min(hn.x,hn.y),hn.z);
     start=max(start,0.);
     float stepSize=(end-start)/32.;
     float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
     vec3 p=eye+dir*(start+offset*stepSize);
     float depth=0.,fire=0.;
     for(int i=0;i<32;i++){
       float f=p.y*.5+.5;
       vec3 w=p;
       if(kind<.5){
         w.xz-=f*f*.30*vec2(sin(clock*2.7+4.*f),cos(4.3*f-clock*2.25));
         w.y*=1.14;
       }
       vec3 q=w*vec3(.25,.22,.25)-clock*vec3(.035,.23,-.02);
       vec4 a=turb(q*.71);
       vec4 n=turb(q+vec3(a.x,a.z,a.y)*.103);
       float detail=dot(n,vec4(.49,.27,.14,.065))+.18*a.x;
       float rho,mask;
       if(kind<.5){
         float width=(.11+.52*pow(1.-f,.76))*smoothstep(.0,.13,f);
         float dist=length(w.xz+vec2(a.x,a.y)*.27*f);
         float ed=dist-width+.025+detail*(.36+1.12*f);
         mask=smoothstep(0.,.08,f)*(1.-smoothstep(.69,1.,f));
         rho=mask*(.18*smoothstep(-.075,.23,-ed)+.54*exp(-abs(ed)*31.)+.59*max(0.,-ed))*(1.-.62*f);
       }else{
         w.xz+=.16*vec2(a.y,a.z)*w.y;
         float dist=length(w+vec3(a.x,a.z,a.y)*.19);
         if(kind<1.5){
           vec4 fine=turb(q*1.73+vec3(a.z,n.x,a.y)*.15+clock*.061);
           detail+=dot(fine,vec4(.24,.14,.063,.023));
         }
         float ed=dist-.63+detail*.64;
         mask=1.-smoothstep(.71,1.,dist);
         rho=mask*(kind>1.5?smoothstep(.03,.38,-ed)*(.34+detail+.45*a.x):
           (exp(-abs(ed)*24.)*1.24+smoothstep(-.1,.38,-ed)*(.45+.49*a.z)*(1.-age*.85)));
       }
       float d=stepSize*max(0.,rho);
       depth+=d;fire+=d*(1.+detail*1.1);
       p+=dir*stepSize;
     }
     float glow=depth*power;
     vec3 base=mix(shade,hot,smoothstep(.07,.86,fire*power));
     vec3 radiance=base*(1.-exp(-glow*2.6))+hot*max(0.,glow-.63)*.91;
     if(kind>.5 && kind<1.5){
       float vortex=clamp(.54+(fire-depth)*3.4,0.,1.);
       radiance=mix(shade,hot,smoothstep(.28,.94,glow+.17*vortex))*min(1.,glow*1.73)*(.28+.79*vortex);
     }
     gl_FragColor=vec4(radiance,1.);
   }`,
  })
  const o = mesh(g, new T.BoxGeometry(2, 2, 2), m)
  o.renderOrder = 12
  return (p, power, x, y, z, rx, ry, rz, age = 0) => {
    o.visible = power > 0.001
    o.scale.set(Math.max(rx, 0.001), Math.max(ry, 0.001), Math.max(rz, 0.001))
    o.position.set(x, y, z)
    m.uniforms.power.value = power
    m.uniforms.clock.value = p
    m.uniforms.age.value = age
  }
}

// Analytic ballistic trajectories with camera-facing tapered ribbons. The
// same draw call evaluates hundreds of distinct particles at any show time.
export function trails(g, opts = {}) {
  const {
    count = 700,
    color = '#ff6515',
    core = '#fff5bb',
    duration = 0.24,
    gravity = 5.4,
    span = 0.08,
    thick = 0.008,
    style = 0,
    spread = 1,
    begin = 0.17,
    finish = 0.72,
    scale = 1,
    origin = [0, 0, 0],
    key = 20,
    ring = false,
  } = opts
  const geo = new T.InstancedBufferGeometry(),
    r = seed(key),
    attrs = [],
    params = [],
    seeds = []
  const steps = style === 1 ? 21 : 10
  let index = [],
    arr = []
  for (let i = 0; i <= steps; i++) {
    arr.push(i / steps, -1, 0, i / steps, 1, 0)
    if (i) {
      const j = 2 * i
      index.push(j - 2, j - 1, j, j - 1, j + 1, j)
    }
  }
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
  for (let j = 0; j < count; j++) {
    const a = tau * r(),
      y = r() * 2 - 1,
      d = Math.sqrt(1 - y * y)
    const start = begin + (finish - begin) * (style === 1 ? r() : 0.5 + (r() + r() - 1) * 0.5)
    const speed =
      scale * (ring ? 0.947 + 0.086 * r() : style === 1 ? 0.78 + r() * 0.32 : 0.17 + r() ** 1.45 * 1.09)
    const dir =
      style === 2
        ? v(spread * (r() - 0.5) * 1.38, 0.75 + r() * 0.58, (r() - 0.5) * spread)
        : v(Math.cos(a) * d * spread, y, Math.sin(a) * d)
    if (ring) dir.set(Math.cos(a), Math.sin(a) * 0.86, 0.48 * Math.sin(a) + 0.054 * (r() - 0.5)).normalize()
    attrs.push(...dir.multiplyScalar(speed), start)
    params.push(
      duration * (0.69 + 0.49 * r()),
      span * (0.23 + 1.86 * r()),
      thick * (0.33 + r() ** 1.9 * 1.29),
      r(),
    )
    seeds.push((r() - 0.5) * 0.74, (r() - 0.5) * 0.45, (r() - 0.5) * 0.55, r())
  }
  for (const [label, a] of [
    ['velocity', attrs],
    ['parameters', params],
    ['rnd', seeds],
  ])
    geo.setAttribute(label, new T.InstancedBufferAttribute(new Float32Array(a), 4))
  geo.instanceCount = count
  const mat = new T.ShaderMaterial({
    ...additive,
    side: T.DoubleSide,
    uniforms: {
      clock: { value: 0 },
      color: { value: rgb(color) },
      core: { value: rgb(core) },
      power: { value: 1 },
      blur: { value: 1 },
      origin: { value: v(...origin) },
    },
    vertexShader: `
   attribute vec4 velocity,parameters,rnd;
   uniform float clock,blur;
   uniform vec3 origin;
   varying vec4 st;
   vec3 travel(float t){
     float drag=(1.-exp(-1.49*t))*.99;
     vec3 center=origin+rnd.xyz*${style === 1 ? '0.023' : style === 2 ? '.22' : '.76'};
     vec3 p=center+velocity.xyz*drag;
     p.y-=${gravity.toFixed(4)}*t*t*.5;
     p.x+=.006*sin(t*25.+rnd.w*34.);
     return p;
   }
   void main(){
     float t=(clock-velocity.w)/parameters.x;
     if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);st=vec4(0.);return;}
     float u=max(0.,t-position.x*parameters.y);
     vec4 p=modelViewMatrix*vec4(travel(u),1.);
     vec3 h=(modelViewMatrix*vec4(travel(u+.001),1.)).xyz;
     vec2 vec=normalize(h.xy-p.xy+vec2(.0000001));
     float w=parameters.z*(1.-position.x*.84)*length(modelViewMatrix[0].xyz)*blur;
     p.xy+=vec2(-vec.y,vec.x)*w*position.y;
     if(position.x<.001)p.xy+=vec*w*.87;
     st=vec4(position.xy,t,parameters.w);
     gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: `uniform vec3 color,core;uniform float power,blur;varying vec4 st;
   void main(){
     float e=pow(max(0.,1.-st.x),1.45)*(1.-smoothstep(.43,1.,st.z));
     vec3 c=mix(color,core,clamp((.97-st.x-st.z*.47)*(.6+st.w),0.,1.));
     float intensity=blur>1.1?.125:1.32;
     float cap=blur>1.1?smoothstep(0.,.22,st.x):smoothstep(0.,.08,st.x);
     gl_FragColor=vec4(c,e*power*intensity*cap*pow(1.-abs(st.y),1.52)*(.34+st.w));
   }`,
  })
  const a = mesh(g, geo, mat),
    m2 = mat.clone(),
    b = mesh(g, geo, m2)
  m2.uniforms.blur.value = 5.7
  a.frustumCulled = b.frustumCulled = false
  a.renderOrder = 16
  b.renderOrder = 17
  return (p, power = 1, at = null) => {
    for (const m of [mat, m2]) {
      m.uniforms.clock.value = p
      m.uniforms.power.value = power
      if (at) m.uniforms.origin.value.copy(at)
    }
  }
}
