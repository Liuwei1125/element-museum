import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lights } from './radiance152-field.js'
import { couplePoint, tapVoltage } from './couple156-model.js'

const xSpan = 1.132,
  Y = 0.486
const cobalt = new T.Color(0.07, 0.55, 1),
  gold = new T.Color(1, 0.4, 0.053),
  electron = new T.Color(0.13, 0.82, 1),
  mint = new T.Color(0.28, 1, 0.88)
const blend = { transparent: true, blending: T.AdditiveBlending, depthWrite: false }
function put(g, o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z)
  g.add(o)
  return o
}
const mesh = (g, geo, m, ...args) => put(g, new T.Mesh(geo, m), ...args)
const plain = `varying vec3 n,p,eye;
 void main(){
   n=normalMatrix*normal; p=(modelMatrix*vec4(position,1.)).xyz;
   vec4 v=modelViewMatrix*vec4(position,1.);
   eye=-v.xyz;
   gl_Position=projectionMatrix*v;
 }`
const thermal = `uniform vec2 ends;
 vec3 temp(vec3 p){
 float u=clamp(.5+p.x/2.264,0.,1.);
 float t=mix(ends.x,ends.y,u);
 return mix(vec3(.06,.49,1.),vec3(1.,.27,.029),smoothstep(0.,.62,t));
 }`
// Cutaway of an effective metallic wire. Sites are symbolic, with distinct
// alloy labels rather than an inferred phase or real-space crystal solution.
function metal(g, u) {
  const shell = new T.ShaderMaterial({
    ...blend,
    uniforms: u,
    vertexShader: plain,
    fragmentShader: `
 varying vec3 n,p,eye;
 ${thermal}
 void main(){
  float rim=pow(1.-abs(dot(normalize(n),normalize(eye))),2.);
  float line=pow(.5+.5*cos(188.*p.x),32.);
  float rail=pow(abs(cos(atan(p.z,abs(p.y)-.486)*11.)),40.);
  float edge=smoothstep(1.07,1.12,abs(p.x));
  float flash=pow(max(0.,dot(normalize(n),normalize(vec3(.14,.62,.72)))),46.);
  vec3 c=temp(p);
  gl_FragColor=vec4(c*(.032+rim*(.18+.46*line)+.03*rail+.025*line+.4*edge)+.111*flash,1.);
 }`,
  })
  const cover = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: plain,
    fragmentShader: `
 varying vec3 n,p,eye;
 ${thermal}
 void main(){
  vec3 N=normalize(n),V=normalize(eye);
  float rim=pow(1.-abs(dot(N,V)),2.);
  float x=atan(p.z,abs(p.y)-.486);
  float stripe=pow(abs(sin(46.*x)),18.);
  float fluting=pow(abs(sin(p.y*93.)),12.);
  float spec=pow(max(0.,dot(N,normalize(vec3(.19,.76,.71)+V))),36.);
  vec3 c=temp(p)*(.24+rim*.6+stripe*.067+fluting*.14);
  gl_FragColor=vec4(c+.09+spec*.72,1.);
 }`,
  })
  const wireMat = new T.ShaderMaterial({
    ...blend,
    uniforms: u,
    vertexShader: plain,
    fragmentShader: `
 varying vec3 n,p,eye;
 ${thermal}
 void main(){
  float rim=pow(1.-abs(dot(normalize(n),normalize(eye))),1.7);
  gl_FragColor=vec4(temp(p)*(.14+rim*.74),1.);
 }`,
  })
  const pin = new T.MeshStandardMaterial({ color: 0x7292ac, metalness: 0.63, roughness: 0.29 })
  for (const side of [-1, 1]) {
    mesh(g, new T.CylinderGeometry(0.209, 0.209, 2 * xSpan, 56), shell, 0, Y * side, 0).rotation.z = Math.PI / 2
    for (const x of [-1, 1]) {
      mesh(g, new T.CylinderGeometry(0.227, 0.227, 0.135, 72), cover, 1.177 * x, Y * side).rotation.z =
        Math.PI / 2
      for (const dx of [-0.06, 0, 0.06])
        mesh(g, new T.TorusGeometry(0.228, 0.008, 6, 60), wireMat, 1.177 * x + dx, Y * side).rotation.y =
          Math.PI / 2
    }
    mesh(g, new T.CylinderGeometry(0.128, 0.128, 0.177, 64), pin, 1.319, Y * side).rotation.z = Math.PI / 2
    mesh(g, new T.CylinderGeometry(0.138, 0.138, 0.021, 64), cover, 1.394, Y * side).rotation.z = Math.PI / 2
  }
  const bend = new T.CatmullRomCurve3(
    [
      [-1.2, Y, 0],
      [-1.344, 0.4, 0],
      [-1.39, 0, 0],
      [-1.344, -0.4, 0],
      [-1.2, -Y, 0],
    ].map((p) => new T.Vector3(...p)),
  )
  mesh(g, new T.TubeGeometry(bend, 56, 0.091, 20), cover)
  mesh(g, new T.SphereGeometry(0.155, 40, 30), cover, -1.39, 0, 0)
  put(g, new T.AmbientLight(0xecf4ff, 1.68))
  put(g, new T.DirectionalLight(0xe3f6ff, 2.05), 1, 2, 1)
}
function wireSites(g) {
  const cols = 28,
    layers = 8
  const m = new T.MeshStandardMaterial({ metalness: 0.48, roughness: 0.34, transparent: true, opacity: 0.89 })
  const sites = new T.InstancedMesh(new T.SphereGeometry(0.0225, 10, 7), m, 2 * cols * layers)
  sites.frustumCulled = false
  g.add(sites)
  const matrix = new T.Matrix4(),
    c = new T.Color(),
    tint = new T.Color()
  function paint(f) {
    const pos = f.t * 193
    let index = 0
    for (const side of [1, -1]) {
      for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1),
          x = (2 * u - 1) * (xSpan - 0.042)
        const temp = (f.ta * (1 - u) + f.tb * u) / 1600
        const jitter = 0.0038 + 0.0148 * Math.sqrt(temp)
        tint.copy(cobalt).lerp(gold, Math.min(1, temp * 1.81))
        for (let j = 0; j < layers; j++) {
          const a = j * Math.PI * 0.25 + 0.23 * (i % 2)
          const id = index++
          matrix.makeTranslation(
            x + jitter * Math.cos(pos + id * 47),
            Y * side + 0.178 * Math.sin(a) + jitter * Math.sin(pos * 1.21 + id * 63),
            0.178 * Math.cos(a) + jitter * Math.sin(pos * 0.69 + id * 13),
          )
          sites.setMatrixAt(id, matrix)
          const fraction = (Math.sin(id * 781.64) * 143.4 + 145) % 1
          const re = fraction < (side === 1 || f.same ? 0.05 : 0.26)
          c.copy(tint)
            .multiplyScalar(re ? 0.45 : 0.21)
            .addScalar(re ? 0.37 : 0.059)
          sites.setColorAt(id, c)
        }
      }
    }
    sites.instanceMatrix.needsUpdate = true
    sites.instanceColor.needsUpdate = true
    m.opacity = f.mode === 'all' ? 0.65 : 0.38
  }
  return paint
}
// Cross-section chart. Its ordinate is the two-wire reading that would be
// obtained by ending both alloys at x, never the EMF of a single metal.
function profile(g) {
  const n = 80
  const geo = new T.BufferGeometry()
  const pts = new T.BufferAttribute(new Float32Array(6 * (n + 1)), 3)
  const indexes = []
  for (let i = 0; i < n; i++) {
    const j = i * 2
    indexes.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
  }
  geo.setIndex(indexes)
  geo.setAttribute('position', pts)
  const attr = new T.BufferAttribute(new Float32Array(2 * (n + 1)), 1)
  for (let i = 0; i <= n; i++) attr.setX(i * 2 + 1, 1)
  geo.setAttribute('height', attr)
  const u = { signV: { value: 1 } }
  const chart = mesh(
    g,
    geo,
    new T.ShaderMaterial({
      ...blend,
      side: T.DoubleSide,
      uniforms: u,
      vertexShader: `attribute float height; varying float q; varying float x;
 void main(){q=height;x=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float q,x;uniform float signV;
 void main(){
 vec3 c=signV>0.?vec3(1.,.54,.18):vec3(.16,.72,1.);
 float edge=1.-smoothstep(.012,.04,1.-q);
 float ticks=pow(abs(cos(x*27.74)),38.);
 gl_FragColor=vec4(c*(.03+.26*q+.98*edge+.22*ticks)+.37*edge,1.);
 }`,
    }),
  )
  chart.frustumCulled = false
  const ruler = mesh(
    g,
    new T.BoxGeometry(xSpan * 2, 0.006, 0.005),
    new T.MeshBasicMaterial({ color: 0x5a8598 }),
    0,
    0,
    -0.032,
  )
  // Both sampling collars are moved together. They are a virtual cut
  // through the two arms, not a conducting bridge that would short the meter.
  const probe = new T.Group()
  g.add(probe)
  const marker = new T.MeshBasicMaterial({ color: 0xadffdb })
  for (const side of [-1, 1]) {
    mesh(probe, new T.TorusGeometry(0.231, 0.007, 6, 60), marker, 0, side * Y).rotation.y = Math.PI / 2
    mesh(probe, new T.OctahedronGeometry(0.032), marker, 0, side * 0.232)
  }
  for (let j = -6; j <= 6; j++) mesh(probe, new T.BoxGeometry(0.006, 0.018, 0.006), marker, 0, j * 0.032)
  return (f, fx, v, uTap) => {
    probe.visible = ruler.visible = chart.visible = f.mode === 'balance'
    if (!chart.visible) return
    probe.position.x = xSpan * (2 * uTap - 1)
    const yTap = tapVoltage(f, uTap) * 0.0093
    fx.point(v.set(probe.position.x, yTap, 0), mint, 0.13, 1.1, 2)
    fx.point(v, mint, 0.17, 0.55)
    const col = f.voltage < 0 ? cobalt : gold
    u.signV.value = Math.sign(f.voltage)
    for (let i = 0; i <= n; i++) {
      const fraction = i / n,
        x = xSpan * (2 * fraction - 1),
        y = tapVoltage(f, fraction) * 0.0093
      pts.setXYZ(i * 2, x, 0, 0)
      pts.setXYZ(i * 2 + 1, x, y, 0)
      fx.point(v.set(x, y, 0), col, 0.041, 0.62)
      if (i % 10 === 0) fx.point(v, col, 0.074, 0.94, 3)
    }
    pts.needsUpdate = true
  }
}
export function couple156({ renderer, canvas, tr, tag, state = {}, onPick }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.01, 25)
  const orbit = new OrbitControls(camera, canvas)
  orbit.minDistance = 2.05
  orbit.maxDistance = 8.4
  orbit.maxPolarAngle = 2.08
  orbit.minPolarAngle = 0.94
  orbit.minAzimuthAngle = -0.85
  orbit.maxAzimuthAngle = 0.85
  orbit.enablePan = false
  let dirty = true,
    last = ''
  let tap = state.reProbe ?? 0.5
  const reset = () => {
    camera.position.set(0.49, 0.675, 4.928).setLength(5)
    orbit.target.set(0, 0, 0)
    orbit.update()
    dirty = true
  }
  reset()
  if (state.reEye) camera.position.fromArray(state.reEye)
  orbit.addEventListener('change', () => (dirty = true))
  const u = { ends: { value: new T.Vector2(0, 0) } }
  const bg = mesh(
    scene,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      uniforms: u,
      vertexShader: `varying vec2 q;
  void main(){q=position.xy;gl_Position=vec4(q,.999,1.);}`,
      fragmentShader: `varying vec2 q; uniform vec2 ends;
    float hash(vec2 p){vec3 p3=fract(p.xyx*.1162);p3+=dot(p3,p3.yzx+31.32);return fract((p3.x+p3.y)*p3.z);}
    void main(){
      vec3 a=mix(vec3(.036,.122,.231),vec3(.37,.087,.021),smoothstep(.0,.68,ends.x));
      vec3 b=mix(vec3(.036,.122,.231),vec3(.37,.087,.021),smoothstep(.0,.68,ends.y));
      vec2 v=vec2(abs(q.x)-.74,q.y);
      vec3 c=mix(a,b,smoothstep(-1.,1.,q.x))*.62*exp(-2.*v.x*v.x-5.*v.y*v.y);
      gl_FragColor=vec4(c+vec3(.016,.029,.066)+.013*(hash(gl_FragCoord.xy)-.5),1.);
    }`,
    }),
  )
  bg.renderOrder = -10
  bg.frustumCulled = false
  metal(scene, u)
  const paintSites = wireSites(scene),
    paintCurve = profile(scene)
  const fx = lights(scene, 5500)
  const v = new T.Vector3(),
    tint = new T.Color(),
    targets = []
  const events = new AbortController()
  let start = null,
    profileActive = false,
    touching = null
  const probeRay = new T.Raycaster()
  const plane = new T.Plane(new T.Vector3(0, 0, 1), 0)
  function probeAt(e) {
    const rect = canvas.getBoundingClientRect()
    probeRay.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height,
      ),
      camera,
    )
    return probeRay.ray.intersectPlane(plane, new T.Vector3())
  }
  function setTap(u) {
    state.reProbe = tap = Math.max(0, Math.min(1, Math.round(100 * u) / 100))
    dirty = true
  }
  const capture = { capture: true, signal: events.signal }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!profileActive || !e.isPrimary || e.button !== 0) return
      const p = probeAt(e)
      if (!p || Math.abs(p.x) > 1.17 || Math.abs(p.y) > 0.28) return
      e.stopImmediatePropagation()
      canvas.setPointerCapture(e.pointerId)
      touching = e.pointerId
      start = null
      setTap(0.5 + p.x / (2 * xSpan))
    },
    capture,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== touching) return
      const p = probeAt(e)
      if (p) setTap(0.5 + p.x / (2 * xSpan))
    },
    capture,
  )
  for (const key of ['pointercancel', 'pointerup', 'lostpointercapture'])
    canvas.addEventListener(
      key,
      (e) => {
        if (e.pointerId === touching) touching = null
      },
      capture,
    )

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      start = [e.clientX, e.clientY]
    },
    { signal: events.signal },
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!start || Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 6) return
      start = null
      const rect = canvas.getBoundingClientRect()
      let dist = 27,
        pick
      for (const [x, y, id] of targets) {
        const d = Math.hypot(e.clientX - rect.left - x, e.clientY - rect.top - y)
        if (d < dist) {
          pick = id
          dist = d
        }
      }
      if (pick != null) onPick?.(pick)
    },
    { signal: events.signal },
  )
  const labels = Array.from({ length: 6 }, () => tag('re156-key'))
  for (const node of labels)
    Object.assign(node.style, {
      transform: 'translate(-50%,-50%)',
      width: 'max-content',
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
      color: '#d9eaff',
      background: '#061423d9',
      borderColor: '#89afd147',
      padding: '3px 6px',
      textAlign: 'center',
      font: '600 11px/1.2 system-ui',
    })
  const footer = labels[5]
  Object.assign(footer.style, { top: 'auto', bottom: '38px', left: '50%', transform: 'translateX(-50%)' })
  footer.addEventListener(
    'keydown',
    (e) => {
      if (!profileActive) return
      const value = {
        ArrowLeft: tap - 0.01,
        ArrowDown: tap - 0.01,
        ArrowRight: tap + 0.01,
        ArrowUp: tap + 0.01,
        Home: 0,
        End: 1,
      }[e.key]
      if (value == null) return
      e.preventDefault()
      e.stopPropagation()
      setTap(value)
    },
    { signal: events.signal },
  )
  function part([x, y, z]) {
    return v.set(x * (xSpan - 0.02), Y * Math.sign(y) + (y - Math.sign(y)) * 0.544, z * 0.56)
  }
  function draw(f, w, h) {
    if (!w || !h) return
    const key = [f.t, f.ta, f.tb, f.mode, +f.same, f.selected, f.seed, w, h].join('/')
    if (!dirty && key === last) return
    dirty = false
    last = key
    camera.aspect = w / h
    camera.fov = (360 / Math.PI) * Math.atan(Math.max(1.81 / camera.aspect, 1.36) / 5)
    camera.updateProjectionMatrix()
    orbit.update()
    camera.updateMatrixWorld()
    const trace = f.mode === 'trace',
      balance = f.mode === 'balance'
    const small = w < 340 || h < 322
    const note = (i, x, y, z, txt, width = 26) => {
      v.set(x, y, z).project(camera)
      const px = (1 + v.x) * w * 0.5,
        py = (1 - v.y) * h * 0.5
      const el = labels[i]
      el.hidden = py < 38 || py > h - 69 || px < width || px > w - width
      if (el.hidden) return
      el.textContent = txt
      el.style.left = px + 'px'
      el.style.top = py + 'px'
      el.style.fontSize = small ? '9px' : '11px'
    }
    u.ends.value.set(f.ta / 1600, f.tb / 1600)
    fx.begin()
    targets.length = 0
    paintSites(f)
    profileActive = balance
    paintCurve(f, fx, v, tap)
    for (let j = 0; j < 28; j++) {
      const x = ((j / 27) * 2 - 1) * xSpan,
        q = (f.ta - (j / 27) * f.delta) / 1600
      tint.copy(cobalt).lerp(gold, Math.min(1, q * 1.69))
      for (const side of [-1, 1]) fx.point(v.set(x, side * Y, 0), tint, 0.47, 0.042)
    }
    // Two independently measured end temperatures, one common welded junction.
    for (const side of [-1, 1]) {
      const q = (side < 0 ? f.ta : f.tb) / 1600
      tint.copy(cobalt).lerp(gold, Math.min(1, q * 1.69))
      fx.point(v.set(side * 1.164, Y, 0), tint, 0.43, 0.49)
      fx.point(v.set(side * 1.164, -Y, 0), tint, 0.43, 0.49)
      for (let j = 0; j < 31; j++) {
        const y = (j - 15) * 0.029
        if (side === 1 && Math.abs(y) < 0.35) continue
        const x = side === 1 ? 1.282 : -1.39 + y * y * 0.44
        fx.point(v.set(x, y, 0), tint, 0.255, side === 1 ? 0.081 : 0.104)
      }
    }
    fx.point(v.set(-1.39, 0, 0), f.ta > 450 ? gold : cobalt, 0.25, 0.6, 2)
    for (let id = 0; id < f.total; id++) {
      const chosen = trace && id === f.selected
      const weight = chosen ? 1.3 : trace ? 0.28 : balance ? 0.48 : 0.75
      const radius = chosen ? 0.094 : 0.053
      const source = part(f.points[id])
      fx.point(source, electron, radius * 2.34, weight * 0.36)
      fx.point(source, electron, radius, weight * 1.26)
      fx.point(source, mint, radius * 0.49, weight * 1.6)
      if (chosen) {
        fx.point(source, mint, 0.134, 1.22, 2)
        fx.point(source, mint, 0.25, 0.35, 2)
      }
      source.project(camera)
      if (Math.abs(source.x) < 1 && Math.abs(source.y) < 1)
        targets.push([((1 + source.x) * w) / 2, ((1 - source.y) * h) / 2, id])
      const count = chosen ? 370 : 12
      // A trail is sampled from the exact same path as the head when scrubbing.
      for (let j = 1; j < count; j++) {
        const time = f.t - j / (256 * (chosen ? 5 : 6))
        if (time < 0) break
        const p = part(couplePoint(f, id, time))
        const gain = (1 - j / count) * weight
        fx.point(p, chosen ? mint : electron, chosen ? 0.031 : 0.021, gain * (chosen ? 0.24 : 0.21))
        if (chosen) fx.point(p, mint, 0.095, gain * 0.012)
      }
    }
    const plus = f.voltage > 0 ? '+' : f.voltage < 0 ? '−' : '0',
      minus = f.voltage > 0 ? '−' : f.voltage < 0 ? '+' : '0'
    note(0, -0.34, 0.897, 0, small ? 'W5' : 'W – 5% Re')
    note(1, -0.34, -0.897, 0, small ? (f.same ? 'W5' : 'W26') : f.same ? 'W – 5% Re' : 'W – 26% Re')
    note(2, -1.39, 0, 0.172, 'A', 11)
    note(3, 1.36, 0.495, 0.145, plus, 10)
    note(4, 1.36, -0.495, 0.145, minus, 10)
    footer.hidden = w < 160 || h < 194 || (!balance && h < 293 && w / h > 1)
    footer.style.bottom = balance && h < 293 ? '23px' : '38px'
    footer.tabIndex = balance ? 0 : -1
    const mv = tapVoltage(f, tap)
    const display =
      mv === 0 ? '0' : (mv < 0 ? '−' : '+') + (Math.abs(mv) < 0.0005 ? 'ε' : Math.abs(mv).toFixed(3))
    if (balance) {
      footer.setAttribute('role', 'slider')
      footer.setAttribute('aria-label', tr('沿程测量位置', 'Sampling position'))
      footer.setAttribute('aria-valuenow', String(Math.round(100 * tap)))
      footer.setAttribute('aria-valuetext', Math.round(100 * tap) + '% · ' + display + ' mV')
    } else {
      for (const attr of ['role', 'aria-label', 'aria-valuenow', 'aria-valuetext']) footer.removeAttribute(attr)
    }
    footer.style.fontSize = small ? '9px' : '11px'
    footer.textContent = trace
      ? 'e⁻ #' + (f.selected + 1) + ' · ' + tr('群体无净漂移', 'Zero mean drift')
      : balance
        ? tr('拖动游标', 'Drag probe') + ' · ' + Math.round(tap * 100) + '% · ' + display + ' mV'
        : tr('A 焊点　B 参考端', 'A weld　B reference') + '　I = 0'
    fx.end()
    renderer.render(scene, camera)
  }
  return {
    draw,
    reset,
    dispose() {
      state.reEye = camera.position.toArray()
      events.abort()
      orbit.dispose()
      for (const item of labels) item.remove()
      scene.traverse((o) => {
        o.material?.dispose()
        o.geometry?.dispose()
      })
    },
  }
}
