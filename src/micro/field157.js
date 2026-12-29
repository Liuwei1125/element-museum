import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'

const { PI, abs, min, max, sin, cos, hypot, sign } = Math
const tau = 2 * PI
const gap = 0.16
const up = new T.Vector3(0, 1, 0)
const V = (...v) => new T.Vector3(...v)
const clamp = (v, a = 0, b = 1) => max(a, min(v, b))
const soft = { transparent: true, depthWrite: false }
const glow = { ...soft, blending: T.AdditiveBlending }
const field = (v) => ({ value: v })
const add = (scene, o, y = 0) => {
  o.position.y = y
  o.frustumCulled = false
  scene.add(o)
  return o
}
const mesh = (scene, g, m, y) => add(scene, new T.Mesh(g, m), y)
const electron = new T.Color(0.055, 0.62, 1)
const convention = new T.Color(1, 0.49, 0.06)
const magnetic = new T.Color(0.48, 0.25, 1)
const cold = new T.Color(0.03, 0.34, 1)
const warm = new T.Color(1, 0.11, 0.04)
const dot = (o, r, theta, y) => o.set(r * cos(theta), y, -r * sin(theta))

// Look from +y towards the origin. +I = CCW, +theta takes +x towards −z.
// Scattering is synthetic and antithetic. The angular ensemble mean is exactly
// −turns, even on non-monotonic seeks. No charge crosses a saw cut.
export const carrierCount = 80
// The moving body in the two demonstrations is different. For z_m the
// magnet height, dΦ/dz_m = 2πr B_r. For the ring height dΦ/dz_r = −2πr B_r.
const sense = (v) => (abs(v) < 1e-10 ? 0 : sign(v))
export function fieldSense(f, nd) {
  const radial = nd ? sense((f.loops[f.probe].z - f.z) * f.polarity) : sense(f.primary)
  const conventional = sense(f.current)
  return { radial, conventional, electron: -conventional, body: (nd ? 1 : -1) * radial * conventional }
}
const scale = 60
const rnd = (q) => {
  const a = sin(q * 72.13 + 134.8) * 41451.411
  return a - Math.floor(a)
}
export function fieldElectron(i, t, turns, split = false, seed = 0) {
  const pair = (i >> 1) + 117 * (seed + 1)
  const clock = t * 226
  const noise =
    sin(clock * (0.61 + 0.4 * rnd(pair)) + pair * 19.43) * 0.39 +
    sin(clock * 1.53 + pair * 43.8) * 0.24 +
    sin(clock * 0.213 + pair * 28.7) * 0.37
  const scatter = (i % 2 ? 1 : -1) * 0.081 * noise
  const margin = split ? gap + 0.09 : 0
  const a = -PI / 2 + margin + ((i + 0.5) * (tau - 2 * margin)) / carrierCount
  return a + scatter - (split ? 0 : tau * turns)
}

// The macro camera uses metres. Here we track the neighbourhood of the magnet.
// Every slice stays at its real offset relative to the pole centre.
export function fieldSlice(f, nd) {
  const all = f.mode === 'all'
  if (!all) return { loops: [{ ...f, index: f.probe, y: 0 }], origin: 0 }
  if (!nd) {
    const y = -0.27 + (1.2 * Math.log1p(max(0, f.z) * 35)) / Math.log(15)
    return { origin: y, loops: [{ ...f, index: 0, y }] }
  }
  const origin = clamp((f.z - 0.15) * 3.65, -0.64, 0.64)
  const loops = []
  f.loops.forEach((l, index) => {
    const y = origin + (l.z - f.z) * scale
    if (abs(y) <= 1.31) loops.push({ ...l, index, y })
  })
  for (const dir of [-1, 1]) {
    const group = loops
      .filter((l) => (l.z - f.z) * dir > 0)
      .sort((a, b) => abs(b.current) - abs(a.current) || abs(a.z - f.z) - abs(b.z - f.z))
    if (group.length) group[0].peak = dir
  }
  return { origin, loops }
}

const standardVertex = `varying vec3 p,N,V;varying float windowY;
void main(){
 p=position;N=normalMatrix*normal;
 vec4 local=vec4(position,1.);
 #ifdef USE_INSTANCING
 local=instanceMatrix*local;
 #endif
 windowY=local.y;vec4 q=modelViewMatrix*local;
 V=-q.xyz;gl_Position=projectionMatrix*q;
}`
const sky = `varying vec2 uv0;uniform float power,aspect;
float rnd(vec2 st){vec3 p=fract(st.xyx*vec3(.1145,.0931,.1739));p+=dot(p,p.yzx+35.15);return fract((p.x+p.y)*p.z);}
void main(){
 vec2 p=uv0*vec2(max(1.,aspect),max(1.,1./aspect));
 float d=dot(p,p);
 vec3 col=vec3(.011,.018,.045)+vec3(.049,.093,.172)*exp(-1.54*d);
 col+=vec3(.104,.036,.162)*exp(-3.*d)*(.54+.6*power);
 float x=.75*p.x-.29*p.y;
 col+=vec3(.037,.1,.26)*exp(-17.*abs(x+.42)-2.4*d);
 col+=vec3(.13,.04,.032)*exp(-4.*dot(p-vec2(.33,-.49),p-vec2(.33,-.49)));
 col+=vec3(.06,.15,.23)*pow(max(.0,rnd(floor(gl_FragCoord.xy/1.5))),460.)*exp(-1.8*d);
 gl_FragColor=vec4(col+(.5-rnd(gl_FragCoord.xy))*.014,1.);
}`
const metal = `varying vec3 p,N,V;
uniform vec3 tint;uniform float power,poles;
float pow2(float x){return x*x;}
float letter(vec2 u, float pole){
 vec2 p=u*1.95;
 float d=1.;
 if(pole>0.){
 d=min(abs(abs(p.x)-.34),abs(p.x+.66*p.y)*.81);
 }else{
 float a=abs(length(vec2(p.x*1.23,p.y-.234))-.25);
 float b=abs(length(vec2(p.x*1.23,p.y+.234))-.25);
 d=min(p.x<.047||p.y>.241?a:1.,p.x>-.047||p.y<-.241?b:1.);
 }
 return (1.-smoothstep(.035,.086,d))*(1.-smoothstep(.45,.58,abs(p.y)));
}
void main(){
 vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
 float rim=pow(max(0.,1.-abs(dot(n,v))),2.65);
 float a=atan(p.x,p.z);
 float wire=sin(a*4.5+p.y*5.9);
 float light=pow(.5+.5*sin(r.x*8.+r.y*2.6-.9),6.);
 float gloss=pow(max(0.,dot(r,normalize(vec3(-.46,.65,.64)))),18.);
 float cut=pow(.5+.5*cos(13.*a),11.);
 float brushed=.023*sin(p.y*650.+5.*wire)+.018*sin(length(p.xz)*203.);
 vec3 color=tint;
 if(abs(poles)>.5){
   float s=p.y*poles;
   vec3 paint=s>0.?vec3(.92,.116,.091):vec3(.035,.38,.88);
   color=mix(vec3(.65,.71,.8),paint,smoothstep(.012,.026,abs(p.y))*(1.-smoothstep(.265,.285,abs(p.y))));
   if(abs(p.y)>.297&&length(p.xz)<.392)color=paint*.89;
 }
 vec3 c=color*(.55+.36*n.y+brushed+.22*wire+.39*light)+.29*color*rim;
 c+=vec3(.98,.98,1.)*(.23*light+.77*gloss+.02*cut+.27*rim);
 c+=power*vec3(.33,.106,.034)*(.83+.17*sin(a*72.));
 if(abs(poles)>.5){
   float k=letter(vec2(a-.142,p.y-sign(p.y)*.14)*vec2(1.73,4.08),p.y*poles);
   c=mix(c,vec3(.99,1.,1.),k*(1.-smoothstep(.37,.48,abs(a-.142))));
   c+=vec3(.21,.28,.42)*exp(-180.*abs(abs(p.y)-.012));
 }
 gl_FragColor=vec4(c,1.);
}`
function metalMat(hex, poles = 0) {
  return new T.ShaderMaterial({
    uniforms: { tint: field(new T.Color(hex).convertLinearToSRGB()), power: field(0), poles: field(poles) },
    vertexShader: standardVertex,
    fragmentShader: metal,
  })
}
function body(scene, nd) {
  const u = { aspect: field(1), power: field(0) }
  const back = mesh(
    scene,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      vertexShader: 'varying vec2 uv0;void main(){uv0=position.xy;gl_Position=vec4(uv0,.999,1.);}',
      fragmentShader: sky,
    }),
  )
  back.renderOrder = -100
  const grouped = add(scene, new T.Group())
  const base = metalMat(nd ? 0xb4b9c4 : 0xc26930, nd ? 1 : 0)
  if (nd) {
    const side = [
      [0, -0.3],
      [0.418, -0.3],
      [0.444, -0.296],
      [0.46, -0.282],
      [0.464, -0.266],
      [0.464, 0.266],
      [0.46, 0.282],
      [0.444, 0.296],
      [0.418, 0.3],
      [0, 0.3],
    ]
    mesh(
      grouped,
      new T.LatheGeometry(
        side.map(([x, y]) => new T.Vector2(x, y)),
        128,
      ),
      base,
    )
  } else {
    const turns = 16,
      points = []
    for (let j = 0; j <= turns * 42; j++) {
      const angle = (j / 42) * tau
      points.push(dot(V(), 0.587, angle, -1.115 + (j / 42) * 0.039))
    }
    const path = new T.CatmullRomCurve3(points)
    mesh(grouped, new T.TubeGeometry(path, points.length, 0.0214, 8), base)
    const cap = metalMat(0x647691)
    for (const y of [-1.14, -0.474]) mesh(grouped, new T.CylinderGeometry(0.636, 0.636, 0.035, 80), cap, y)
    const rod = metalMat(0x394962)
    mesh(grouped, new T.CylinderGeometry(0.219, 0.22, 2.123, 80), rod, -0.088)
    for (const y of [0.976, -1.152]) mesh(grouped, new T.CylinderGeometry(0.22, 0.22, 0.019, 80), cap, y)
  }
  const q = V()
  return (f, origin, fx, w, h) => {
    grouped.visible = f.mode === 'all'
    const power = clamp(abs(nd ? f.current / 9 : f.primary / 34))
    u.power.value = power
    u.aspect.value = w / h
    if (!grouped.visible) return
    if (nd) {
      grouped.position.y = origin
      base.uniforms.poles.value = f.polarity
      for (const d of [-1, 1]) {
        const hue = f.polarity * d > 0 ? warm : cold
        fx.point(q.set(0, origin + d * 0.23, -0.32), hue, 0.53, 0.23, 0, 0.75)
        for (const x of [-0.45, 0.45]) fx.point(q.set(x, origin + d * 0.24, 0.03), hue, 0.19, 0.43, 1)
      }
    } else {
      base.uniforms.power.value = 0.05 + power
      for (const x of [-0.585, 0.585]) fx.point(q.set(x, -0.81, 0.06), convention, 0.44, 0.27 * power, 0, 0.13)
    }
  }
}

// Ribbons follow the perspective projection. The smooth transverse profile
// keeps subpixel lines and narrow luminous edges visible at phone scale.
function ribbons(scene, count, order) {
  const geo = new T.BufferGeometry()
  const attr = (name, n) => {
    const a = new T.BufferAttribute(new Float32Array(count * 2 * n), n)
    geo.setAttribute(name, a)
    return a
  }
  const points = attr('position', 3),
    tangent = attr('tangent0', 3),
    colors = attr('rgb', 3),
    width = attr('span', 1)
  const ix = new Uint16Array(count * 6)
  for (let j = 0; j < count; j++) ix.set([2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2], j * 6)
  geo.setIndex(new T.BufferAttribute(ix, 1))
  const u = { resolution: field(new T.Vector2()) }
  const m = new T.ShaderMaterial({
    ...glow,
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `attribute vec3 tangent0,rgb;attribute float span;
 varying vec3 c;varying float uv0;
 uniform vec2 resolution;
 void main(){
  c=rgb;uv0=sign(span);
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec4 d=modelViewMatrix*vec4(tangent0,0.);
  vec4 q=projectionMatrix*p;
  vec2 k=d.xy*p.z-p.xy*d.z;
  vec2 delta=vec2(k.y,-k.x)*inversesqrt(max(.00000001,dot(k,k)));
  gl_Position=q+vec4(delta*2.*span*q.w/resolution,0.,0.);
 }`,
    fragmentShader: `varying vec3 c;varying float uv0;
 void main(){float r=uv0*uv0;gl_FragColor=vec4(c*(exp(-6.*r)*.23+exp(-82.*r)),1.);}`,
  })
  m.forceSinglePass = true
  const layer = mesh(scene, geo, m)
  layer.renderOrder = order
  let n = 0,
    e = 0
  return {
    layer,
    begin() {
      n = e = 0
    },
    push(pt, dir, color, gain, r, first = false) {
      const i = n * 2
      for (let j = 0; j < 2; j++) {
        points.setXYZ(i + j, pt.x, pt.y, pt.z)
        tangent.setXYZ(i + j, dir.x, dir.y, dir.z)
        colors.setXYZ(i + j, color.r * gain, color.g * gain, color.b * gain)
        width.setX(i + j, j === 0 ? -r : r)
      }
      if (n && !first) {
        ix.set([i - 2, i - 1, i, i - 1, i + 1, i], e)
        e += 6
      }
      n++
    },
    resize(w, h) {
      u.resolution.value.set(w, h)
    },
    end() {
      geo.setDrawRange(0, e)
      geo.index.needsUpdate =
        points.needsUpdate =
        tangent.needsUpdate =
        colors.needsUpdate =
        width.needsUpdate =
          true
    },
  }
}
function spikes(scene) {
  const g = new T.ConeGeometry(1, 1, 12)
  const m = new T.MeshBasicMaterial({ color: 0xffffff, ...soft })
  const layer = add(scene, new T.InstancedMesh(g, m, 160))
  layer.renderOrder = 5
  const temp = new T.Object3D(),
    tint = new T.Color()
  return {
    begin() {
      layer.count = 0
    },
    arrow(pt, direction, hue, size, intensity = 1) {
      const j = layer.count++
      temp.position.copy(pt)
      temp.quaternion.setFromUnitVectors(up, direction.normalize())
      temp.scale.set(size * 0.45, size, size * 0.45)
      temp.updateMatrix()
      layer.setMatrixAt(j, temp.matrix)
      layer.setColorAt(j, tint.copy(hue).multiplyScalar(intensity))
    },
    end() {
      layer.instanceMatrix.needsUpdate = true
      if (layer.instanceColor) layer.instanceColor.needsUpdate = true
    },
  }
}

function fluxLines(scene, nd) {
  const paths = []
  for (const a of [0, 1, 2]) {
    const n = nd ? 10 : 9
    for (let j = 0; j < n; j++) {
      const phi = ((j + 0.18 * a) * tau) / n
      const x = cos(phi),
        z = sin(phi)
      // Leave the front sector clear to expose the etched N and S.
      if (nd && z > 0.78) continue
      const length = 0.935 + 0.225 * a
      const pole = (theta) =>
        V(
          x * length * sin(theta) ** 3,
          (length * sin(theta) ** 2 + 0.184) * cos(theta),
          z * length * sin(theta) ** 3,
        )
      const al = new T.CatmullRomCurve3(
        [
          [0.08, -1.13],
          [0.115, 0.43 + 0.21 * a],
          [0.24, 0.54 + 0.247 * a],
          [0.6, 0.37 + 0.24 * a],
          [0.845 + 0.206 * a, -0.075 + 0.28 * a],
          [0.88 + 0.239 * a, -0.73],
          [0.71 + 0.154 * a, -1.146],
          [0.39, -1.215],
          [0.08, -1.13],
        ].map(([r, y]) => V(r * x, y, r * z)),
      )
      const path = (u) => (nd ? pole(PI * u) : al.getPoint(u))
      const pts = []
      const count = 96
      for (let j = 0; j <= count; j++) {
        const t = j / count
        const p = path(t)
        const d = path(min(1, t + 0.001))
          .sub(path(max(0, t - 0.001)))
          .normalize()
        const power = (0.87 - 0.093 * a) * (0.685 + 0.24 * z) * (0.68 + 0.42 * abs(x))
        pts.push({ p, d, power })
      }
      paths.push({
        pts,
        arrow: (a === 1 || a === 2) && abs(x) > 0.52,
        offset: nd ? (a === 1 ? 34 : 56) : a === 1 ? 42 : 50,
      })
    }
  }
  const stream = ribbons(scene, paths.length * 98, 1)
  const dir = V(),
    p = V()
  return (f, origin, arrows, w, h) => {
    stream.layer.visible = f.mode === 'all'
    if (!stream.layer.visible) return
    const b = nd ? f.polarity : f.primary / 30
    stream.layer.visible = abs(b) > 1e-6
    if (!stream.layer.visible) return
    stream.begin()
    stream.resize(w, h)
    for (const { pts, arrow, offset } of paths) {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]
        p.copy(a.p)
        if (nd) p.y += origin
        stream.push(p, a.d, magnetic, a.power * min(1.23, Math.sqrt(abs(b))) * 1.33, clamp(w / 105, 3.8, 6), !i)
      }
      if (arrow) {
        const a = pts[offset]
        p.copy(a.p)
        if (nd) p.y += origin
        arrows.arrow(p, dir.copy(a.d).multiplyScalar(sign(b)), magnetic, 0.078, 1.35 * min(1, abs(b) * 2))
      }
    }
    stream.end()
  }
}

function sleeve(scene, nd) {
  const group = add(scene, new T.Group())
  const paint = new T.ShaderMaterial({
    uniforms: { all: field(1), nd: field(nd ? 1 : 0), power: field(1) },
    vertexShader: standardVertex,
    ...soft,
    side: T.DoubleSide,
    fragmentShader: `varying vec3 p,N,V;
 uniform float nd,all,power;varying float windowY;
 void main(){
 vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
 float dots=abs(dot(n,v));
 float a=atan(p.x,p.z);
 float rim=pow(max(0.,1.-dots),2.4);
 float roughness=sin(p.y*262.+a*.18);
 float stripe=pow(.5+.5*sin(r.x*10.+r.y*5.),5.);
 float glint=pow(max(0.,dot(r,normalize(vec3(.12,.6,.7)))),10.);
 float tick=smoothstep(.971,.998,cos(a*70.));
 float seam=1.-smoothstep(.021,.04,abs(abs(p.y)-.120));
 float overlay=nd*all;
 float axial=step(.90,abs(n.y));
 vec3 metal=mix(vec3(.42,.65,.86),vec3(.934,.462,.192),nd);
 float energy=clamp(.36+.32*stripe+.08*roughness+.24*rim+.14*tick+.11*seam+.22*power,.0,1.);
 vec3 c=metal*energy+vec3(.47,.48,.5)*(.9*glint+.22*stripe+.61*rim);
 float mask=smoothstep(.76,.9,dots)*overlay;
 float opacity=mix(.44+.34*rim+.17*axial,.135+.55*rim+.1*axial,overlay);
 opacity*=mix(1.,.46,mask)*(1.-overlay*smoothstep(1.03,1.37,abs(windowY)));
 gl_FragColor=vec4(c,opacity);
 }`,
  })
  paint.forceSinglePass = true
  const wrappers = []
  // Cross-section mode magnifies the thickness; axial slices in the wide
  // view remain tied to their individual modelled z coordinates.
  for (const split of [false, true]) {
    const outer = nd ? 0.774 : 0.842,
      inner = nd ? 0.689 : 0.621
    const dh = nd ? 0.18 : 0.109
    const lr = [
      [inner + 0.013, -dh],
      [outer - 0.013, -dh],
      [outer, -dh + 0.012],
      [outer, dh - 0.012],
      [outer - 0.013, dh],
      [inner + 0.013, dh],
      [inner, dh - 0.012],
      [inner, -dh + 0.012],
      [inner + 0.013, -dh],
    ]
    const geo = new T.LatheGeometry(
      lr.map(([x, y]) => new T.Vector2(x, y)),
      112,
      split ? gap : 0,
      tau - (split ? 2 * gap : 0),
    )
    const batch = add(group, new T.InstancedMesh(geo, paint, 10))
    batch.renderOrder = 0
    wrappers.push(batch)
  }
  const wall = new T.Matrix4()
  return (f, loops) => {
    paint.uniforms.all.value = f.mode === 'all' ? 1 : 0
    paint.uniforms.power.value = clamp(abs(f.current) / (nd ? 8 : 650))
    for (let i = 0; i < wrappers.length; i++) {
      const b = wrappers[i]
      b.visible = Boolean(i) === Boolean(f.split)
      if (!b.visible) continue
      b.count = loops.length
      for (let j = 0; j < loops.length; j++) {
        const s = f.mode === 'all' ? 1 : 1.25
        wall.makeScale(s, nd ? 0.936 : 1, s)
        wall.setPosition(0, loops[j].y, 0)
        b.setMatrixAt(j, wall)
      }
      b.instanceMatrix.needsUpdate = true
    }
  }
}

function glyphs(scene) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 2, 3, 0])
  const xyz = new T.InstancedBufferAttribute(new Float32Array(3 * 260), 3)
  const params = new T.InstancedBufferAttribute(new Float32Array(3 * 260), 3)
  g.setAttribute('centerAt', xyz)
  g.setAttribute('props', params)
  const o = mesh(
    scene,
    g,
    new T.ShaderMaterial({
      ...soft,
      vertexShader: `attribute vec3 centerAt,props;
 varying vec2 p;varying vec3 factors;
 void main(){p=position.xy;vec4 q=modelViewMatrix*vec4(centerAt,1.);
 q.xy+=p*props.x;factors=props;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 p;varying vec3 factors;
 void main(){
 float r=length(p);
 float w=max(.03,fwidth(r)*.62);
 float opacity=1.-smoothstep(.79-w,.83+w,r);
 float symbol=1.-smoothstep(-.035,.045,max(abs(p.x)-.337,abs(p.y)-.091));
 float rim=exp(-55.*(r-.69)*(r-.69));
 vec2 q=p-vec2(-.27,.36);
 vec3 tint=vec3(.105,.65,.94)*(.91+.18*p.y)+vec3(.7,.95,1.)*rim;
 tint+=vec3(.80)*exp(-28.*dot(q,q))+.28*factors.z;
 tint=mix(tint,vec3(.01,.06,.16),symbol);
 gl_FragColor=vec4(tint,factors.y*opacity);}`,
    }),
  )
  o.renderOrder = 8
  return {
    begin() {
      g.instanceCount = 0
    },
    point(p, r, alpha, k = 0) {
      const i = g.instanceCount++
      xyz.setXYZ(i, p.x, p.y, p.z)
      params.setXYZ(i, r, alpha, k)
    },
    end() {
      params.needsUpdate = xyz.needsUpdate = true
    },
  }
}
function carriers(scene, nd) {
  const streak = ribbons(scene, 5200, 3),
    cloud = glyphs(scene)
  const p = V(),
    d = V(),
    focus = V()
  const polar = (r, a, y) => dot(p, r, a, y)
  const direction = (a, s = 1) => d.set(-sin(a) * s, 0, -cos(a) * s)
  const picks = []
  function draw(f, loops, w, h, arrows, fx) {
    const all = f.mode === 'all',
      trace = f.mode === 'trace'
    const pixels = clamp(min(w, h) / 470, 0.64, 1.25)
    const r = all ? 0.732 : 0.918

    const screenSize = min(w, h)
    streak.begin()
    streak.resize(w, h)
    cloud.begin()
    let candidate = 0
    function pick(index, which, rad) {
      const a = (picks[candidate] ??= { point: V() })
      a.point.copy(p)
      a.index = index
      a.which = which
      a.radius = rad
      candidate++
    }
    for (const l of loops) {
      const primary = nd ? l.index === f.probe : true
      const intensity = clamp(Math.sqrt(abs(l.current) / (nd ? 6 : 650)))
      const y = l.y
      const fade = all && nd ? clamp((1.32 - abs(y)) / 0.31) : 1
      const s = sense(l.current)
      const split = f.split
      const highlight = primary || l.peak
      const edge = split ? gap : 0
      const radius = nd ? 0.784 : 0.858
      const steps = 110
      const k = all ? 1 : 1.25
      const bottom = nd ? 0.158 : 0.11
      for (const v of [-1, 1]) {
        for (let j = 0; j <= steps; j++) {
          const a = -PI / 2 + edge + (j * (tau - 2 * edge)) / steps
          polar(radius * k, a, y + v * bottom)
          const color = nd ? (primary ? electron : convention) : electron
          streak.push(
            p,
            direction(a),
            color,
            (primary ? 0.87 : 0.219) * (0.78 - 0.22 * sin(a)) * fade,
            3 * pixels,
            !j,
          )
        }
      }
      if (!all) {
        for (let j = 0; j < 96; j++) {
          const a = -PI / 2 + edge + ((j + 0.5) * (tau - 2 * edge)) / 96
          for (let b = 0; b < 2; b++) {
            polar(r + (b === 0 ? 1 : -1) * (nd ? 0.05 : 0.101), a, y + (b === 0 ? 1 : -1) * 0.058)
            fx.point(p, nd ? convention : cold, 0.026, j % 4 ? 0.38 : 0.83, 1)
          }
        }
      }
      if (split) {
        for (const side of [-1, 1]) {
          const a = -PI / 2 + gap * side
          polar(radius * k, a, y)
          streak.push(p, up, convention, 0.91, 3.6 * pixels, true)
          polar(radius * k, a, y - bottom)
          streak.push(p, up, convention, 0.94, 3.6 * pixels)
          polar(radius * k, a, y + bottom)
          streak.push(p, up, convention, 0.94, 3.6 * pixels)
          fx.point(p, convention, 0.083, 0.51, 1)
        }
      }
      if (all && nd && fade > 0.19) {
        for (let j = 0; j < 54; j++) {
          polar(r, (j * tau) / 54, y)
          pick(-1, l.index, 3)
        }
      }
      if (s && !split) {
        // Amber is a conventional-current arrow, not a second particle species.
        const show = all && nd ? (!highlight ? 0.31 : 0.87) : 1
        const bright = show * clamp(intensity * 1.78, 0.08, 1) * fade
        const rr = all ? radius + 0.059 : 1.208
        const parallel = all && nd ? 0.087 : all ? 0.105 : 0
        for (let j = 0; j <= steps; j++) {
          const a = (j * tau) / steps
          const wave = 0.88 + 0.12 * cos(3 * a - tau * l.turns * 3)
          polar(rr, a, y + parallel)
          streak.push(p, direction(a), convention, bright * wave, (highlight || !all ? 7.2 : 4.7) * pixels, !j)
        }
        // Keep the arrows steady in azimuth so reversal at a zero crossing is legible.
        if (bright > 0.15)
          for (let j = 0; j < 4; j++) {
            const a = all
              ? (j < 2 ? -PI / 2 : PI / 2) + (j % 2 ? 1 : -1) * 0.54 + 0.14
              : (j / 4 - 0.255) * tau + 0.12
            polar(rr, a, y + parallel)
            arrows.arrow(
              p,
              direction(a, s),
              convention,
              all ? (highlight ? 0.125 : 0.066) * (j < 2 ? 1 : 0.75) : 0.13,
              bright * 1.58,
            )
            fx.point(p, convention, 0.117, bright * 0.48, 1)
          }
        if (!all) {
          for (let j = 0; j <= steps; j++) {
            const a = (j * tau) / steps
            polar(0.633, a, y)
            streak.push(p, direction(a), electron, bright * 0.77, (trace ? 4.9 : 6) * pixels, !j)
          }
          for (const a of [-PI * 0.5, 0, PI * 0.5, PI]) {
            polar(0.633, a, y)
            arrows.arrow(p, direction(a, -s), electron, 0.112, 1.33 * bright)
          }
        }
      }
      const stride = all ? (nd ? (highlight ? 4 : 8) : 2) : 1
      for (let j = 0; j < carrierCount; j += stride) {
        const main = trace && j === f.selected
        const a = fieldElectron(j, f.t, l.turns, f.split, f.seed)
        const y0 = all ? (nd ? -0.035 : -0.017) : 0
        const density = all && nd ? 0.029 : 0.053
        const theta = j * 15.13
        const locate = (u, angle) => {
          const ct = u * 180
          const rad =
            r + density * (nd ? 0.7 : 1.64) * (0.84 * sin(theta + 0.64 * ct) + 0.15 * sin(1.8 * ct + 19.8 * j))
          return polar(rad, angle, y + y0 + density * cos(theta + ct * 1.32))
        }
        locate(f.t, a)
        const gain = (main ? 1 : trace ? 0.31 : all ? (nd ? (highlight ? 0.99 : 0.47) : 0.97) : 0.77) * fade
        const radius = main ? 0.095 : all ? (nd ? (highlight ? 0.036 : 0.023) : 0.042) : 0.04
        const expansion = screenSize < 310 ? 1.19 : 1
        cloud.point(p, radius * expansion, gain, main ? 1 : 0)
        fx.point(p, electron, radius * 4.52, gain * 0.39)
        fx.point(p, electron, radius * 1.85, gain * 0.65, 2)
        if (fade > 0.19) pick(j, l.index, main ? 13 : 9)
        if (main) {
          focus.copy(p)
          fx.point(p, electron, 0.245, 0.83, 2)
          fx.point(p, electron, 0.105, 1.1, 2)
        }
        // A selected tracer follows its own integrated history. Short streaks
        // on the wide shot indicate only local ensemble drift.
        if (main && f.history) {
          const prev = V().copy(p)
          for (let k = 0; k <= 74; k++) {
            const u = max(0, f.t - k * (nd ? 0.00043 : 0.00068))
            const phi = fieldElectron(j, u, f.history(u), f.split, f.seed)
            locate(u, phi)
            if (k) {
              d.copy(p).sub(prev)
              if (!d.lengthSq()) break
              d.normalize()
            } else direction(phi)
            prev.copy(p)
            const opacity = (1 - k / 74) ** 1.2
            streak.push(p, d, electron, opacity * 1.47, 7.1 * pixels, !k)
            fx.point(p, electron, 0.071, 0.36 * opacity, 1)
          }
        } else if (!trace && s && !split) {
          for (let k = 0; k < 6; k++) {
            const phi = a + s * 0.045 * k * intensity
            locate(f.t, phi)
            streak.push(p, direction(phi), electron, (1 - k / 5) * gain * 0.56, 3.8 * pixels, !k)
          }
        }
      }
    }
    picks.length = candidate
    streak.end()
    cloud.end()
    return focus
  }
  return { draw, picks }
}

const gold = '#ffcf78',
  blue = '#86e7ff',
  purple = '#e0c4ff',
  mint = '#74ffcc'
const direction = (value) => (sense(value) > 0 ? '↺' : sense(value) < 0 ? '↻' : '0')
const normal = (value) => (sense(value) > 0 ? '⊙' : sense(value) < 0 ? '⊗' : '0')
function guides(scene, nd, tag, tr) {
  const labels = []
  function make() {
    const el = tag('field157-label')
    Object.assign(el.style, {
      fontFamily: 'system-ui,sans-serif',
      lineHeight: '1.15',
      letterSpacing: '.01em',
      padding: '2px 6px',
      background: '#040a18e8',
      borderColor: '#97c1fb33',
      borderRadius: '6px',
    })
    labels.push(el)
    return el
  }
  const top = make(),
    bottom = make(),
    left = make(),
    right = make(),
    tracker = make(),
    flux = make(),
    section = make()
  const arrows = [mint, '#f1f4ff'].map((color) => {
    const g = add(scene, new T.Group())
    const mat = new T.MeshBasicMaterial({ color, depthTest: false, ...soft })
    const stem = mesh(g, new T.CylinderGeometry(0.012, 0.012, 1, 10), mat)
    const arrow = mesh(g, new T.ConeGeometry(0.061, 0.14, 20), mat)
    stem.renderOrder = arrow.renderOrder = 9
    return (x, y, value) => {
      g.visible = !!sense(value)
      if (!g.visible) return
      const height = 0.28 + 0.49 * clamp(Math.sqrt(abs(value)))
      g.position.set(x, y, 0)
      stem.scale.y = height - 0.11
      stem.position.y = -0.059
      arrow.position.y = height * 0.5 - 0.06
      g.rotation.z = value > 0 ? 0 : PI
    }
  })
  const probe = V(),
    point = V()
  const radialRays = ribbons(scene, 12, 4)
  const disk = mesh(
    scene,
    new T.CircleGeometry(0.536, 100),
    new T.ShaderMaterial({
      ...glow,
      side: T.DoubleSide,
      uniforms: { axis: field(1) },
      vertexShader:
        'varying vec2 disk;void main(){disk=position.xy/.536;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 disk;uniform float axis;
 void main(){
  float d=length(disk);
  float grid=smoothstep(.94,1.,cos(d*38.));
  float rim=exp(-38.*abs(1.-d));
  vec3 c=vec3(.37,.23,.86)*(.12+.22*axis+.16*rim+.061*grid);
  gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
  disk.rotation.x = -PI / 2
  const coord = V()
  return {
    draw(f, s, camera, w, h, focus, spikes, fx) {
      const compact = w < 345 || h < 351
      const tiny = w < 206 || h < 244
      const all = f.mode === 'all',
        trace = f.mode === 'trace'
      const used = []
      let avoid
      for (const el of labels) el.hidden = true
      const write = (el, x, y, txt, color, size = 12) => {
        if (!txt) return
        const pt = compact ? size - 1 : size
        const half = max(13, pt * (txt.length + 2) * 0.312)
        if (y < 10 || y > h - 11 || x < 0 || x > w) return
        x = clamp(x, half + 1, w - half - 1)
        if ((x < 105 && y < 55) || (x > w - 47 && y < 49) || (y > h - 33 && x > w * 0.21 && x < w * 0.79))
          return
        if (avoid && el !== tracker && abs(y - avoid[1]) < 26 && abs(x - avoid[0]) < half + 19) return
        if (used.some(([u, v, r]) => abs(y - v) < pt + 6 && abs(x - u) < r + half)) return
        used.push([x, y, half])
        el.style.left = x + 'px'
        el.style.top = y + 'px'
        el.style.color = color
        el.style.fontSize = pt + 'px'
        el.hidden = false
        el.textContent = txt
      }
      const project = (p) => {
        coord.copy(p).project(camera)
        return [(1 + coord.x) * w * 0.5, (1 - coord.y) * h * 0.5]
      }
      disk.visible = !all
      const { radial } = fieldSense(f, nd)
      radialRays.layer.visible = !all && !trace && !!radial
      if (radialRays.layer.visible) {
        radialRays.begin()
        radialRays.resize(w, h)
        for (let j = 0; j < 4; j++) {
          const a = ((j + 0.5) * PI) / 2
          const d = dot(probe, radial, a, 0)
          for (let i = 0; i < 2; i++) {
            dot(point, 0.44 + (i - 0.5) * 0.185, a, 0.02)
            radialRays.push(point, d, magnetic, 1.13, 6, !i)
          }
          dot(point, 0.44 + radial * 0.075, a, 0.02)
          spikes.arrow(point, d, magnetic, 0.116, 1.55)
          fx.point(point, magnetic, 0.128, 0.34)
        }
        radialRays.end()
      }
      if (all) {
        const { origin, loops } = s
        const atY = nd ? origin * 0.62 : origin * 0.4
        arrows[0](1.18, atY, f.force / (nd ? 0.12 : 4.5))
        arrows[1](-1.18, atY, f.v / (nd ? 0.14 : 2.4))
        const moved = (el, x, key, value, hue) => {
          const [a, b] = project(probe.set(x, atY + 0.603, 0))
          write(el, a, b, key + ' ' + (sense(value) ? (value > 0 ? '↑' : '↓') : '0'), hue)
        }
        moved(right, 1.18, 'F', f.force, mint)
        moved(left, -1.18, 'v', f.v, '#eef4ff')
        if (nd) {
          const high = loops.find((l) => l.peak === 1)
          const low = loops.find((l) => l.peak === -1)
          for (const [l, el] of [
            [high, top],
            [low, bottom],
          ]) {
            if (!l) continue
            const [a, b] = project(probe.set(0.872, l.y, 0.19))
            write(el, a, b, 'I ' + direction(l.current), gold, compact ? 11 : 13)
          }
          const l = loops.find((l) => l.index === f.probe)
          if (l && !tiny) {
            const [x, y] = project(probe.set(-0.84, l.y, 0.31))
            write(section, x, y, '#' + (l.index + 1), blue)
          }
        } else {
          const [x, y] = project(probe.set(0.879, origin, 0.31))
          write(top, x, y, 'I₂ ' + direction(f.current), gold, 13)
          const [a, b] = project(probe.set(0.735, -0.91, 0.173))
          write(bottom, a, b, 'I₁ ' + direction(f.primary), purple, 13)
          const [u, v] = project(probe.set(-0.71, origin, 0.4))
          if (f.split) write(section, u, v, tr('开口', 'Gap'), blue)
        }
      } else {
        for (const draw of arrows) draw(0, 0, 0)
        disk.material.uniforms.axis.value = clamp(abs(f.flux) / (nd ? 0.00011 : 0.00053))
        const [x, y] = project(point.set(0, 0, 0))
        const center = h > 280 && w > 280
        if (trace) {
          const [a, b] = project(focus)
          avoid = [a, b]
          write(tracker, a + (a > x ? -1 : 1) * 32, b + (b > y ? -27 : 27), 'e⁻ #' + (f.selected + 1), blue, 13)
        }
        write(flux, x, y - (center ? 16 : 11), 'Φ ' + normal(f.flux), purple, center ? 16 : 12)
        write(
          section,
          x,
          y + (center ? 16 : 11),
          (nd ? 'Fᵢ ' : 'F ') + normal(nd ? f.probeForce : f.force),
          mint,
          center ? 16 : 12,
        )
        const distance = min(h * 0.257, w * 0.28)
        const bump = avoid && abs(avoid[1] - h * 0.5) < 28 ? (avoid[1] > h * 0.5 ? -31 : 31) : 0
        const yy = h / 2 + bump
        write(left, x - distance, yy, 'e⁻ ' + direction(-f.current), blue, 13)
        write(right, x + distance, yy, 'I ' + direction(f.current), gold, 13)
        if (!compact) {
          const br = radial > 0 ? tr('向外', 'outwards') : radial < 0 ? tr('向内', 'inwards') : '0'
          write(
            top,
            x,
            h * 0.093,
            trace ? tr('⊙ 向上 · ⊗ 向下', '⊙ up · ⊗ down') : 'Bᵣ ' + br + tr(' · ⊙ 向上', ' · ⊙ up'),
            purple,
          )
          write(
            bottom,
            x,
            h * 0.902,
            f.split ? tr('断路 · 无环流', 'Gap · No loop current') : tr('电子漂移与 I 反向', 'Drift opposes I'),
            blue,
          )
        }
      }
    },
    dispose() {
      for (const el of labels) el.remove()
    },
  }
}

export function field157({ renderer, canvas, state = {}, id, tr, tag, onPick, onProbe }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.02, 32)
  const nd = id === 60
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 2.21
  controls.maxDistance = 10
  const fx = lights(scene, 1600),
    arrows = spikes(scene)
  const field = fluxLines(scene, nd)
  const apparatus = body(scene, nd),
    wall = sleeve(scene, nd)
  const charge = carriers(scene, nd),
    info = guides(scene, nd, tag, tr)
  let dirty = true,
    prior,
    lastW,
    lastH,
    mode = state.mode || 'all'
  const reset = () => {
    controls.target.set(0, 0, 0)
    const wide = mode === 'all'
    controls.minPolarAngle = wide ? 0.42 : 0.001
    controls.maxPolarAngle = wide ? 1.549 : 1.11
    controls.minAzimuthAngle = wide ? -0.97 : -PI
    controls.maxAzimuthAngle = wide ? 0.97 : PI
    if (wide) camera.position.set(0.812, 1.94, 5.627)
    else if (mode === 'trace') camera.position.set(1.42, 4.47, 3.73)
    else camera.position.set(0, 6, 0.009)
    controls.update()
    dirty = true
  }
  reset()
  if (state.fieldEye) camera.position.fromArray(state.fieldEye)
  controls.update()
  controls.addEventListener('change', () => (dirty = true))
  const abort = new AbortController(),
    events = { capture: true, signal: abort.signal }
  let down
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      down = e.isPrimary && e.button === 0 ? e : null
    },
    events,
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      down = null
    },
    events,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (
        !prior ||
        !down ||
        e.pointerId !== down.pointerId ||
        hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 5
      )
        return
      down = null
      const rect = canvas.getBoundingClientRect()
      const p = V(),
        d = V(),
        o = V()
      let best = Infinity,
        hit = null
      const centre = mode === 'all' && nd ? fieldSlice(prior, nd).origin : 0
      const occluded = (p) => {
        if (mode !== 'all') return false
        // Intersect a bounded pole/rod cylinder before accepting a projected pick.
        o.copy(camera.position)
        d.copy(p).sub(o)
        const a = d.x * d.x + d.z * d.z,
          b = o.x * d.x + o.z * d.z,
          r = nd ? 0.46 : 0.22
        const det = b * b - a * (o.x * o.x + o.z * o.z - r * r)
        if (det <= 0 || a < 1e-9) return false
        const near = max(0, (-b - Math.sqrt(det)) / a),
          far = min(1, (-b + Math.sqrt(det)) / a)
        if (near >= far) return false
        const y0 = o.y + d.y * near,
          y1 = o.y + d.y * far
        return max(y0, y1) > (nd ? centre - 0.3 : -1.13) && min(y0, y1) < (nd ? centre + 0.3 : 0.978)
      }
      for (const item of charge.picks) {
        p.copy(item.point).project(camera)
        if (abs(p.z) > 1) continue
        const d = hypot(
          e.clientX - rect.left - (1 + p.x) * rect.width * 0.5,
          e.clientY - rect.top - (1 - p.y) * rect.height * 0.5,
        )
        if (d > item.radius + (e.pointerType === 'touch' ? 9 : 4)) continue
        const distance = d + (item.index < 0 ? 9 : 0)
        if (distance < best && !occluded(item.point)) {
          hit = item
          best = distance
        }
      }
      if (!hit) return
      if (nd && mode === 'all' && hit.which !== prior.probe) onProbe?.(hit.which)
      if (hit.index >= 0) onPick?.(hit.index)
    },
    events,
  )
  return {
    draw(f, w, h) {
      if (!w || !h || (!dirty && prior === f && lastW === w && lastH === h)) return
      if (f.mode !== mode) {
        mode = f.mode
        reset()
      }
      prior = f
      lastW = w
      lastH = h
      dirty = false
      camera.aspect = w / h
      camera.fov = (360 / PI) * Math.atan(max(1.644, 1.505 / camera.aspect) / 6)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const s = fieldSlice(f, nd)
      fx.begin()
      arrows.begin()
      apparatus(f, s.origin, fx, w, h)
      field(f, s.origin, arrows, w, h)
      wall(f, s.loops)
      const focus = charge.draw(f, s.loops, w, h, arrows, fx)
      info.draw(f, s, camera, w, h, focus, arrows, fx)
      arrows.end()
      fx.end()
      renderer.render(scene, camera)
    },
    reset,
    dispose() {
      state.fieldEye = camera.position.toArray()
      abort.abort()
      controls.dispose()
      info.dispose()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
        if (o.isInstancedMesh) o.dispose()
      })
    },
  }
}
