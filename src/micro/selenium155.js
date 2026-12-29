import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'
import { seX } from './selenium155-model.js'
import { trackVertex } from './bromine154-field.js'
const blue = new T.Color(0.08, 0.74, 1),
  gold = new T.Color(1, 0.45, 0.068),
  mint = new T.Color(0.38, 1, 0.86)
const addLight = { transparent: true, depthWrite: false, blending: T.AdditiveBlending }
const vec = (val) => ({ value: val })
function add(scene, geometry, vertexShader, fragmentShader, uniforms, opts = {}, order = 0) {
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...opts }))
  mesh.frustumCulled = false
  mesh.renderOrder = order
  scene.add(mesh)
  return mesh
}
function quads(scene, count, attrs, vertex, fragment, uniforms, opts, order) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 2, 3, 0])
  for (const [key, dim] of Object.entries(attrs))
    geometry.setAttribute(
      key,
      new T.InstancedBufferAttribute(new Float32Array(count * dim), dim).setUsage(T.DynamicDrawUsage),
    )
  const mesh = add(scene, geometry, vertex, fragment, uniforms, opts, order)
  return {
    ...geometry.attributes,
    mesh,
    upload(num) {
      geometry.instanceCount = num
      for (const key of Object.keys(attrs)) geometry.attributes[key].needsUpdate = true
    },
  }
}

// In energy view, a birth has ONE lateral location. Separate lanes reveal
// opposite drift; rays between lanes encode excitation, not travel in space.
const card = `
varying vec2 p;
void main(){
 p=position.xy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const backdrop = `
varying vec2 p;
uniform float lamp,source;
float hash(vec2 p){
 vec3 k=fract(p.xyx*vec3(.163,.113,.138));k+=dot(k,k.yzx+24.77);
 return fract((k.x+k.y)*k.z);
}
void main(){
 float beam=p.x-source;
 vec3 base=vec3(.012,.027,.066);
 base+=vec3(.032,.114,.215)*exp(-3.*dot(p,p));
 base+=vec3(.112,.033,.011)*exp(-5.*pow(abs(p.y+.35),2.)-1.9*p.x*p.x);
 base+=lamp*vec3(.01,.088,.102)*exp(-beam*beam*13.);
 gl_FragColor=vec4(base*(1.-.29*dot(p,p))+(hash(gl_FragCoord.xy)-.5)*.015,1.);
}`
const surface = `
varying vec2 p;
uniform float lamp,source,field,signY,time,zoomed;
float line(float n){return 1.-smoothstep(0.,max(fwidth(n),.001)*1.03,abs(fract(n+.5)-.5));}
void main(){
 float u=p.x/1.42,v=p.y/.48;
 float r=max(abs(u),abs(v));
 vec3 color=signY>0.?vec3(.068,.58,1.):vec3(1.,.425,.065);
 float band=.035+.065*abs(v)+.027*line(u*15.)+.028*line(v*5.);
 float perimeter=.35*exp(-abs(abs(v)-.986)*47.)+.37*exp(-abs(abs(u)-.992)*105.);
 float stripes=.13*line(u*48.)*smoothstep(.68,.91,abs(v));
 float scatter=exp(-pow(abs(p.x-source)*4.4,2.))*lamp;
 float w=fract((u*signY*sign(field)*4.+time*7.*abs(field))+.5);
 float chevron=line(w-.17*abs(v*5.+3.75))*step(abs(v+.75),.17);
 gl_FragColor=vec4(color*(.83+.36*scatter)*(perimeter+stripes+band+.68*chevron*abs(field)*(1.-zoomed))
   +vec3(.09,.19,.13)*scatter*(1.-v*v),1.);
}`
const glyphV = `
attribute vec3 centerAt;
attribute vec4 paint;
varying vec2 p;
varying vec3 data;
void main(){
 p=position.xy;
 vec4 q=modelViewMatrix*vec4(centerAt,1.);
 q.xy+=paint.x*p;
 gl_Position=projectionMatrix*q;
 data=paint.yzw;
}`
const glyphF = `
varying vec2 p;
varying vec3 data;
void main(){
 float d=length(p),h=data.x;
 float rim=exp(-pow(abs(d-.7)*8.,2.));
 vec3 c=mix(vec3(.053,.768,1.),vec3(1.,.436,.04),h);
 float mask=1.-smoothstep(.68,.82,d);
 float stroke=1.-smoothstep(.055,.115,min(max(abs(p.x)-.27,abs(p.y)),max(abs(p.y)-.27*h,abs(p.x))));
 float gleam=exp(-dot(p-vec2(-.28,.36),p-vec2(-.28,.36))*23.);
 vec3 e=c*(.86+.29*p.y)+.73*gleam+rim*.95;
 vec3 hole=vec3(.157,.054,.012)+(c+.34)*rim*1.5;
 vec3 coated=mix(e,hole,h);
 coated=mix(coated,mix(vec3(.0,.061,.16),vec3(1.,.858,.42),h),stroke*data.z);
 gl_FragColor=vec4(coated,max(mask,.83*rim)*data.y);
}`
export function selenium155({ renderer, canvas, tr, tag, state = {}, onPick }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(37, 1, 0.01, 24)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 2.1
  controls.maxDistance = 8.5
  controls.maxPolarAngle = 1.53
  controls.minPolarAngle = 0.71
  controls.minAzimuthAngle = -1.04
  controls.maxAzimuthAngle = 1.04
  let dirty = true
  function reset() {
    camera.position.set(0.68, 1.92, 4.57).setLength(5)
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  reset()
  if (state.seEye) camera.position.fromArray(state.seEye)
  controls.addEventListener('change', () => {
    dirty = true
  })
  const u = { source: vec(0), field: vec(1), time: vec(0), lamp: vec(0), zoomed: vec(0) }
  const skySource = vec(0)
  add(
    scene,
    new T.PlaneGeometry(2, 2),
    `varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,.999,1.);}`,
    backdrop,
    { ...u, source: skySource },
    { depthWrite: false },
    -10,
  )
  const B = 0.34
  for (const sign of [-1, 1]) {
    const layer = add(
      scene,
      new T.PlaneGeometry(2.84, 0.96),
      card,
      surface,
      { ...u, signY: vec(sign) },
      { ...addLight, side: T.DoubleSide },
      -1,
    )
    layer.rotation.x = -Math.PI * 0.5
    layer.position.y = sign * B
  }
  const fx = lights(scene, 4400)
  const marks = quads(
    scene,
    384,
    { centerAt: 3, paint: 4 },
    glyphV,
    glyphF,
    {},
    { transparent: true, depthWrite: false, depthTest: false },
    8,
  )
  const viewport = vec(new T.Vector2())
  const rays = quads(
    scene,
    4200,
    { start: 3, end: 3, age: 1 },
    trackVertex,
    `varying vec2 q;varying float power;
 void main(){
   vec3 color=power>0.?vec3(.096,.67,1.):vec3(1.,.47,.079);
   gl_FragColor=vec4((color*.53*exp(-3.1*q.y*q.y)+(color+.32)*exp(-22.*q.y*q.y))*abs(power),1.);
 }`,
    { viewport },
    addLight,
    4,
  )
  const v = new T.Vector3(),
    targets = []
  let n = 0,
    l = 0,
    start,
    last
  const local = new AbortController(),
    events = { signal: local.signal }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      start = [e.clientX, e.clientY]
    },
    events,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!start || Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 6) return
      start = null
      const r = canvas.getBoundingClientRect()
      let d = 24,
        id
      for (const [x, y, i] of targets) {
        const dist = Math.hypot(x - e.clientX + r.left, y - e.clientY + r.top)
        if (dist < d) {
          id = i
          d = dist
        }
      }
      if (id != null) onPick?.(id)
    },
    events,
  )
  const label = tag('se155-legend')
  Object.assign(label.style, {
    font: '600 11px/1.3 system-ui',
    top: 'auto',
    bottom: '37px',
    left: '50%',
    transform: 'translateX(-50%)',
    background: '#061323e0',
    maxWidth: '95%',
    width: 'max-content',
    whiteSpace: 'normal',
    textAlign: 'center',
  })
  function dot(x, y, z, h, r, alpha = 1, id = null) {
    v.set(x, y, z)
    const tint = h ? gold : blue
    fx.point(v, tint, r * 3.15, alpha * (r > 0.055 ? 0.44 : 0.27))
    fx.point(v, tint, r * 7, alpha * (r > 0.055 ? 0.088 : 0.043))
    marks.centerAt.setXYZ(n, x, y, z)
    marks.paint.setXYZW(n++, r, +h, alpha, +(r > 0.039))
    if (id != null) {
      v.project(camera)
      targets.push([((v.x + 1) * viewport.value.x) / 2, ((1 - v.y) * viewport.value.y) / 2, id])
    }
  }
  function line(x, y, z, X, Y, Z, strength) {
    rays.start.setXYZ(l, x, y, z)
    rays.end.setXYZ(l, X, Y, Z)
    rays.age.setX(l++, strength)
  }
  function carrier(pair, h, f) {
    const path = h ? pair.hole : pair.electron
    const chosen = f.mode === 'trace' && f.selected === pair.id
    const a = f.mode === 'trace' && !chosen ? 0.145 : 1
    const y = h ? -B : B
    const [x, z] = path.at(-1)
    if (Math.abs(x) >= 1.39) return
    const cut = chosen ? 1 : Math.max(1, path.length - 10)
    for (let j = cut; j < path.length; j++) {
      const [u, v] = path[j - 1],
        [X, Z] = path[j]
      line(
        u,
        y,
        v,
        X,
        y,
        Z,
        (h ? -1 : 1) * a * (chosen ? 0.41 : 0.12) +
          ((h ? -1 : 1) * a * (chosen ? 0.6 : 0.36) * (j - cut)) / (path.length - cut),
      )
    }
    if (chosen) {
      if (!h) line(pair.x0, -B, pair.z0, pair.x0, B, pair.z0, 0.58)
      fx.point(v.set(pair.x0, y, pair.z0), h ? gold : blue, 0.09, 0.76, 2)
      fx.point(v.set(x, y, z), h ? gold : blue, 0.196, 1.12, 2)
    }
    dot(x, y, z, h, chosen ? 0.082 : 0.045, a, pair.id)
  }
  function vacancy(f) {
    const o = f.occupancy
    const pitch = 0.289
    // Re-enact a compact row of valence states. A single hole moves right
    // when a neighbouring electron moves left; there is no positive bead.
    for (let j = -4; j <= 4; j++) {
      const x = j * pitch
      fx.point(v.set(x, -B, 0), blue, 0.184, 0.9, 2)
      if (!o.active || (j !== o.from && j !== o.to)) dot(x, -B, 0, false, 0.081)
      if (j !== 4) line(x, -B, 0, x + pitch, -B, 0, 0.45)
    }
    if (!o.active) return
    const f0 = o.fraction
    const hop = Math.sin(Math.PI * f0)
    const x = o.hole * pitch
    const shift = o.lift < 1 ? o.lift : 1 - o.fill
    dot(x, -B, 0, true, 0.115, shift)
    dot(o.electron * pitch, -B + hop * 0.192, 0, false, 0.093)
    const xpos = o.from * pitch
    if (o.lift < 1 || o.fill > 0) {
      const X = o.lift < 1 ? xpos : x
      line(X, -B, 0, X, B, 0, 0.67)
      dot(X, -B + 2 * B * shift, 0, false, 0.087)
    } else {
      // The first electron can exit the magnified field of view. A different
      // conduction electron may enter and recombine at the final vacancy.
      const dir = Math.sign(f.field)
      const elapsed = f.t - 0.16
      const a = dir === 0 ? Math.sin((elapsed * Math.PI) / 0.14) * 0.11 : -dir * (3 * pitch + elapsed * 3.49)
      const b = dir * (3 * pitch + (0.72 - f.t) * 3.49)
      if (Math.abs(a) < 1.423) dot(a, B, 0.054 * Math.sin(elapsed * 61), false, 0.089)
      if (dir && Math.abs(b) < 1.423) dot(b, B, 0.054 * Math.sin((0.72 - f.t) * 61), false, 0.089)
      line(o.to * pitch, -B + 0.048, 0, o.electron * pitch, -B + hop * 0.192, 0, 0.6)
      line(xpos, -B - 0.039, 0, x, -B - 0.039, 0, -0.72)
    }
  }
  function draw(f, w, h) {
    if (!w || !h) return
    const key = [w, h, f.t, f.intensity, f.field, f.spot, f.seed, f.mode, f.selected].join('/')
    if (!dirty && key === last) return { selected: f.selected, count: f.activeCount }
    dirty = false
    last = key
    const close = f.mode === 'hole'
    camera.aspect = w / h
    camera.fov = (360 / Math.PI) * Math.atan(Math.max(1.82 / camera.aspect, 1.13) / 5)
    camera.updateProjectionMatrix()
    controls.update()
    camera.updateMatrixWorld()
    viewport.value.set(w, h)
    u.lamp.value = close ? 0 : f.light
    u.source.value = seX(f.spot)
    skySource.value = v.set(u.source.value, 0, 0).project(camera).x
    u.field.value = f.activeCount ? f.field : 0
    u.time.value = f.t
    u.zoomed.value = +close
    n = l = targets.length = 0
    fx.begin()
    // Disordered band-tail points are a backdrop, not additional counted carriers.
    for (let j = 0; j < 580; j++) {
      const rnd = (x) => x - Math.floor(x)
      const x = 2.8 * (rnd(Math.sin(47 * j) * 331.7) - 0.5)
      const z = 0.94 * (rnd(Math.sin(17 * j) * 647.3) - 0.5)
      const gap = 0.022 + 0.088 * (0.5 + 0.5 * Math.cos(5 * x + 3 * z + j)) ** 3
      const side = j % 2 ? 1 : -1
      fx.point(v.set(x, side * (B + gap), z), j % 2 ? blue : gold, 0.013 + 0.024 * gap, 0.54, 1)
    }
    if (!close) {
      const x = seX(f.spot)
      for (let j = 0; j < 30; j++) {
        const a = (j / 30 + f.t * 4) % 1
        const d = 0.119 * Math.sin(j * 71.05)
        const y = 1.3 - 1.61 * a
        const z = 0.32 * Math.cos(j * 179.2)
        const gain = f.light * Math.sin(Math.PI * a) * (f.mode === 'trace' ? 0.27 : 1)
        fx.point(v.set(x + d, y, z), mint, 0.008, gain * 0.53, 1, 0.23, 1.56)
        fx.point(v, mint, 0.2, gain * 0.042)
      }
      fx.point(v.set(x, -B, 0.04), mint, 0.28, f.light * 0.37, 2)
      for (let j = 0; j < 8; j++) {
        const a = (j / 8 + f.t * 1.65) % 1
        const bx = x + 0.118 * Math.cos(5 * j),
          z = 0.27 * Math.cos(j * 1.31)
        const intensity = f.light * (f.mode === 'trace' ? 0.3 : 1)
        fx.point(v.set(bx, 1.22 - a * 1.55, z), mint, 0.088, intensity * 0.72, 3)
      }
      for (const pair of f.pairs) {
        if (f.mode === 'trace' && pair.id === f.selected) continue
        if (!pair.active) continue
        if (f.mode !== 'trace' && f.t - pair.birth < 0.014) {
          const a = 1 - (f.t - pair.birth) / 0.014
          line(pair.x0, -B, pair.z0, pair.x0, B, pair.z0, 0.51 * a)
          fx.point(v.set(pair.x0, B, pair.z0), mint, 0.26, a * 0.89, 2)
        }
        carrier(pair, false, f)
        carrier(pair, true, f)
      }
      if (f.mode === 'trace' && f.pairs[f.selected].active) {
        carrier(f.pairs[f.selected], false, f)
        carrier(f.pairs[f.selected], true, f)
      }
    } else vacancy(f)
    const active = f.pairs[f.selected]
    label.hidden = w < 185 || h < 187
    const lang = (a, b) => tr(a, b)
    const driftKey = f.field > 0 ? 'e⁻ ←　h⁺ →' : 'e⁻ →　h⁺ ←'
    const keyText = close
      ? !f.occupancy.active
        ? lang('价带占满 · 此处无空穴', 'Filled row · no vacancy')
        : f.occupancy.lift < 1
          ? lang('吸收光子 · 电子被激发', 'Absorption · electron excited')
          : f.occupancy.fill > 0
            ? lang('复合 · 电子填回空位', 'Recombination · vacancy filled')
            : f.occupancy.to > f.occupancy.from
              ? lang('← 邻位电子　空穴 →', '← Valence e⁻　Hole →')
              : lang('← 空穴　邻位电子 →', '← Hole　Valence e⁻ →')
      : f.mode === 'trace'
        ? '#' +
          (f.selected + 1) +
          ' · ' +
          (!active.active
            ? f.t < active.birth || !f.intensity
              ? lang('尚未光生', 'Not excited')
              : lang('追踪结束', 'Trace ended')
            : lang('同处产生 · 纵向表示能量', 'One origin · Energy ↑'))
        : !f.activeCount
          ? lang('能量 ↑　上 · 导带　下 · 价带', 'Energy ↑ · Conduction / Valence')
          : !f.field
            ? lang('能量 ↑　无净漂移', 'Energy ↑ · No net drift')
            : lang('能量 ↑　平均漂移　', 'Energy ↑ · Mean drift　') + driftKey
    if (label.textContent !== keyText) label.textContent = keyText
    marks.upload(n)
    rays.upload(l)
    fx.end()
    renderer.render(scene, camera)
    return { selected: f.selected, count: f.activeCount }
  }
  return {
    draw,
    reset,
    dispose() {
      state.seEye = camera.position.toArray()
      controls.dispose()
      local.abort()
      label.remove()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
    },
  }
}
