import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { seed, pulse, s, tau, v } from '../experiments/energy.js'
import { polished, gasBackdrop, fibreSurface, radiance } from './combustion151-materials.js'

const { cos, sin, PI, exp, abs, max, min } = Math
const sat = (x) => Math.max(0, Math.min(1, x))
const axial = 3.34
const angle = (104.5 * PI) / 180

// t is a phase on the ten-second exhibit clock. A sample has a monotonic
// endpoint interpolation and a separate, transient radiance envelope.
export function hydrogenState(t, value = 0.5) {
  const arrival = 0.083 + 0.264 * sat(value)
  const glow = pulse(t, 0.055, 0.128, 0.417, 0.809)
  return {
    front: sat((t - 0.083) / 0.264),
    arrival,
    glow,
    heat: glow * exp(-abs(t - arrival) * (t < arrival ? 49 : 9)),
    progress: s(t, max(0.061, arrival - 0.032), arrival + 0.032),
  }
}

export function ironState(t, value = 0.5) {
  // Follow the main orange glow in fire.js. Individual tangled fibres in
  // that render have extra local delays absent from this idealized strand.
  const arrival = 0.52 + (0.76 * (sat(value) - 0.5)) / 1.42
  return {
    front: sat(0.5 + ((t - 0.52) * 1.42) / 0.76),
    arrival,
    heat: exp(-abs(t - arrival) * 15.7) * s(t, 0.07, 0.29) * (1 - s(t, 0.72, 1)),
    progress: s(t, arrival - 0.051, arrival + 0.147),
  }
}

// Index the same two oxygen and four hydrogen nuclei in both inventories.
// The continuous mapping is an accounting aid, not a trajectory or collision.
export function hydrogenSites(t, value = 0.5) {
  const { progress: q } = hydrogenState(t, value)
  const sites = []
  const spin = 0.064 * sin(16 * t)
  const lean = 0.15 + 0.17 * cos(t * 12.8)
  const rise = 0.11 * s(t, 0.37, 0.79)
  for (const i of [-1, 1]) {
    const origin = v(i * 0.282, 0.041 * i, 0)
    const center = v(i * (0.755 + 0.067 * sin(t * 14)), 0.14 * sin(t * 9 + i) + rise, 0.05 * i)
    sites.push(origin.lerp(center, q))
  }
  for (const j of [1, -1]) {
    for (const i of [-1, 1]) {
      const a = lean * j
      const p = v(i * 0.195 * cos(a) + j * 0.065, j * 0.86 + i * 0.195 * sin(a), -0.044 * i)
      const target = sites[(i + 1) / 2].clone()
      const theta = angle * 0.5 * j + spin + 0.12 * i * sin(9 * t)
      target.x += i * 0.535 * cos(theta)
      target.y += 0.535 * sin(theta)
      p.lerp(target, q)
      p.z += sin(q * PI) * 0.23 * i
      sites.push(p)
    }
  }
  return sites
}

function lens(env, iron) {
  const { renderer, canvas, tr, state, tag, onPick } = env
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 65),
    scene = new T.Scene()
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 4.2
  controls.maxDistance = 14
  controls.minAzimuthAngle = -1.04
  controls.maxAzimuthAngle = 1.04
  controls.minPolarAngle = 0.78
  controls.maxPolarAngle = 2.22
  let dirty = true,
    previous = '',
    w = 0,
    h = 0
  const uniforms = Object.fromEntries(
    Object.entries({
      front: 0,
      heat: 0,
      age: 0,
      portion: 0,
      dimmer: 1,
      focus: 0,
      t: 0,
      spot: 0,
      span: new T.Vector2(),
    }).map(([k, value]) => [k, { value }]),
  )
  const u = uniforms
  function reset() {
    camera.position.copy(iron ? v(-0.92, 0.88, 8) : v(0.19, 0.56, 8))
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  reset()
  if (state?.lens151) {
    camera.position.fromArray(state.lens151)
    controls.update()
  }
  controls.addEventListener('change', () => (dirty = true))
  canvas.addEventListener('dblclick', reset)
  const cards = []
  const tagAt = (i, point, text, offsetX = 0, offsetY = 0, tone = '#cefbff') => {
    let e = cards[i]
    if (!e) {
      e = cards[i] = tag('combustion-tag')
    }
    const p = point.clone().project(camera)
    const x = 0.5 * (1 + p.x) * w + offsetX,
      y = 0.5 * (1 - p.y) * h + offsetY
    if (!text || y < 41 || y > h - 32 || x < 8 || x > w - 8) return
    const margin = min(Math.max(19, text.length * 3.7 + 9), 0.4 * w)
    e.style.left = Math.max(margin, min(w - margin, x)) + 'px'
    e.style.top = y + 'px'
    e.textContent = text
    e.hidden = false
    e.style.color = tone
  }
  let start
  function down(e) {
    if (!onPick || e.button !== 0 || !e.isPrimary) {
      start = null
      return
    }
    start = [e.clientX, e.clientY, e.pointerId]
  }
  function drag(e) {
    if (start && (start[2] !== e.pointerId || Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 5))
      start = null
  }
  function cancel() {
    start = null
  }
  function up(e) {
    drag(e)
    if (!start) return
    start = null
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const edge = (a) => v(a * axial, a * (iron ? 0.68 : 0), 0).project(camera).x
    // Inverting the projected probe line keeps the interactive direction
    // correct after orbiting and zooming.
    let lo = -0.5,
      hi = 0.5
    for (let j = 0; j < 17; j++) {
      const mid = (lo + hi) / 2
      if (edge(mid) < x) lo = mid
      else hi = mid
    }
    const value = iron ? 0.5 + lo : 0.5 - lo
    onPick(Math.round(value * 100) / 100)
  }
  const events = { pointerdown: down, pointermove: drag, pointercancel: cancel, pointerup: up }
  for (const [event, fn] of Object.entries(events)) canvas.addEventListener(event, fn, true)
  scene.add(gasBackdrop(u, iron))
  const body = polished(u)
  const models = []
  const make = (geo, n, material = body) => {
    const o = new T.InstancedMesh(geo, material, n)
    o.setColorAt(0, new T.Color())
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    o.instanceColor.setUsage(T.DynamicDrawUsage)
    o.frustumCulled = false
    models.push(o)
    scene.add(o)
    return o
  }
  const small = make(new T.SphereGeometry(1, 14, 10), 530)
  const big = make(new T.SphereGeometry(1, 44, 29), 42)
  const rod = make(new T.CylinderGeometry(1, 1, 1, 12), 345)
  const flare = make(new T.PlaneGeometry(2, 2), 200, radiance(u))
  const m = new T.Object3D(),
    base = new T.Color(),
    d = v(),
    yAxis = v(0, 1, 0)
  const apply = (o, c, power = 1) => {
    m.updateMatrix()
    o.setMatrixAt(o.count, m.matrix)
    o.setColorAt(o.count++, base.setRGB(...c).multiplyScalar(power))
  }
  const point = (o, p, r, c, power = 1) => {
    if (r < 0.0005 || power <= 0) return
    m.position.copy(p)
    m.scale.setScalar(r)
    m.quaternion.identity()
    apply(o, c, power)
  }
  const link = (a, b, r, c, power = 1) => {
    if (r < 0.0003 || power <= 0) return
    m.position.lerpVectors(a, b, 0.5)
    d.subVectors(b, a)
    m.scale.set(r, d.length(), r)
    m.quaternion.setFromUnitVectors(yAxis, d.normalize())
    apply(rod, c, power)
  }
  const options = { scene, u, tr, tagAt, big, small, point, link, flare, camera }
  const display = iron ? wire(options) : gas(options)
  function draw(t, width, height, { focus = 'all', low = true, value = 0.5 } = {}) {
    if (!width || !height) return
    const key = [t, width, height, focus, low, value].join('/')
    if (previous === key && !dirty) return
    w = width
    h = height
    controls.update()
    camera.aspect = w / h
    const span = Math.max(2.04, 1.82 / camera.aspect)
    camera.fov = (2 * Math.atan(span / 8) * 180) / PI
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const stats = iron ? ironState(t, value) : hydrogenState(t, value)
    u.span.value.set(span * camera.aspect, span)
    u.front.value = stats.front
    u.age.value = stats.heat
    u.portion.value = stats.progress
    u.heat.value = iron ? pulse(t, 0.09, 0.35, 0.64, 0.89) : stats.glow
    u.dimmer.value = low ? 0.65 : 1
    u.spot.value = (value - 0.5) * axial
    u.t.value = t
    u.focus.value = focus === 'charge' ? 1 : focus === 'matter' ? 2 : 0
    for (const e of cards) if (e) e.hidden = true
    for (const o of models) o.count = 0
    display(t, value, focus, stats, w, h)
    for (const o of models) {
      o.instanceMatrix.needsUpdate = true
      o.instanceColor.needsUpdate = true
    }
    renderer.render(scene, camera)
    previous = key
    dirty = false
  }
  return {
    draw,
    reset,
    dispose() {
      if (state) state.lens151 = camera.position.toArray()
      for (const [event, fn] of Object.entries(events)) canvas.removeEventListener(event, fn, true)
      canvas.removeEventListener('dblclick', reset)
      controls.dispose()
      for (const e of cards) if (e) e.remove()
      const pool = new Set()
      scene.traverse((o) => {
        if (o.geometry) pool.add(o.geometry)
        if (o.material) pool.add(o.material)
        if (o.isInstancedMesh) pool.add(o)
      })
      for (const item of pool) item.dispose()
    },
  }
}

const sky = [0.23, 0.86, 1],
  amber = [1, 0.675, 0.134],
  white = [0.75, 0.87, 0.98],
  oxygen = [0.97, 0.25, 0.115],
  rust = [0.63, 0.265, 0.125],
  silk = [0.4, 0.59, 0.72]
const red = [1, 0.212, 0.042]

function gas({ u, tr, tagAt, big, small, point, link, flare, camera }) {
  const random = seed(12537)
  const parcels = Array.from({ length: 70 }, (_, i) => ({
    x: (random() - 0.5) * 6.27,
    y: (random() - 0.5) * 5.87,
    z: -1 - random() * 2.8,
    phase: tau * random(),
    distance: random() * 0.04 + 0.052,
    oxy: i % 3 === 0,
  }))
  const local = v(),
    fwd = v(),
    p1 = v(),
    p2 = v()
  return (t, value, focus, stats, w, h) => {
    const monitor = focus === 'matter',
      dual = focus === 'charge',
      dim = u.dimmer.value
    const q = stats.progress
    for (const m of parcels) {
      const k = m.phase + 15 * t
      const val = sat(0.5 - m.x / axial)
      const d = hydrogenState(t, val).progress
      const rx = m.x + 0.13 * cos(k) + 0.31 * (0.45 - val) * s(t, 0.05, 0.39)
      const ry = m.y + 0.23 * sin(k) + 0.9 * s(t, 0.29, 0.93)
      const r = m.distance
      const e = (dual ? 0.155 : monitor ? 0.25 : 0.58) * (0.15 + 0.85 * s(Math.hypot(rx, ry), 0.72, 1.98))
      local.set(rx, ry, m.z + 0.19 * sin(m.phase + 9 * t))
      fwd.set(cos(k), sin(k), 0.51 * cos(0.61 * k)).normalize()
      p1.copy(local).addScaledVector(fwd, -0.78 * r)
      p2.copy(local).addScaledVector(fwd, 0.78 * r)
      const before = 1 - s(d, 0, 0.5)
      const color = m.oxy ? oxygen : white
      point(small, p1, before * r, color, e)
      point(small, p2, before * r, color, e)
      if (m.oxy) continue
      const after = s(d, 0.5, 1) * r
      point(small, local, after * 1.26, oxygen, e)
      for (const side of [-1, 1]) {
        fwd.set(cos(k + (side * angle) / 2), sin(k + (side * angle) / 2), 0)
        point(small, p1.copy(local).addScaledVector(fwd, 1.67 * r), after * 0.76, white, e)
      }
    }

    const sites = hydrogenSites(t, value)
    const amp = Math.sin(q * PI) * dim
    // In bond view, split H–H and O=O marks fade before O–H marks appear.
    const old = 1 - s(q, 0.07, 0.47)
    const fresh = s(q, 0.51, 0.92)
    for (const [i, p] of sites.entries()) {
      const o = i < 2
      const c = o ? oxygen : monitor ? (i < 4 ? sky : amber) : white
      const rad = o ? 0.258 : 0.179
      point(big, p, rad, c, monitor && o ? 0.46 : 1)
      point(flare, p, rad * 3.18, c, (0.28 + 0.28 * amp) * (monitor && !o ? 1.46 : 1))
      if (i >= 2) link(p, sites[i % 2], fresh * (dual ? 0.079 : 0.052), dual ? sky : silk)
    }
    for (const i of [2, 4]) link(sites[i], sites[i + 1], 0.058 * old, dual ? amber : silk)
    for (const j of [-1, 1]) {
      const offset = v(0, 0.069 * j, 0)
      link(sites[0].clone().add(offset), sites[1].clone().add(offset), 0.033 * old, dual ? amber : rust)
    }
    const scale = (Math.min(h / 4.08, w / 3.64) * 8) / camera.position.length()
    const margin = Math.max(21, scale * 0.276 + 10)
    const done = q > 0.92,
      waiting = q < 0.08
    if (monitor) {
      for (let i = 2; i < 6; i++)
        tagAt(
          i,
          sites[i],
          (i < 4 ? 'A' : 'B') + ((i % 2) + 1),
          (i % 2 ? 1 : -1) * (0.181 * scale + 10),
          0,
          i < 4 ? '#72edff' : '#ffda83',
        )
    } else if (waiting || done) {
      if (done)
        for (let i = 0; i < 2; i++) tagAt(i, sites[i], 'H₂O', (i === 0 ? 1 : -1) * 0.39 * scale, -margin - 7)
      else {
        tagAt(0, sites[3], 'H₂', 0, -margin)
        tagAt(1, sites[4], 'H₂', 0, margin)
        tagAt(2, sites[1], 'O₂', margin + 7, 0, '#ffc5a9')
      }
    }
    // The cyan needle is the selected control volume, not a moving particle.
    const x = (0.5 - value) * axial
    const guide = v(x, -1.418, 0.05)
    const front = v((0.5 - stats.front) * axial, -1.418, 0.05)
    link(v(-1.67, -1.418, 0.05), v(1.67, -1.418, 0.05), 0.008, silk, 0.42)
    link(guide.clone().add(v(0, -0.074, 0)), guide.clone().add(v(0, 0.074, 0)), 0.019, sky)
    point(flare, guide, 0.215, sky, 1)
    point(small, front, 0.044, amber)
    point(flare, front, 0.31, amber, 0.79 * stats.glow)
    if (!waiting && !done && w > 205) tagAt(6, sites[3], tr('键的重排示意', 'Bond change'), 0, -margin - 6)
    if (h > 299) tagAt(7, guide, Math.round(value * 100) + '%', 0, 23)
  }
}

export const hydrogenView = (env) => lens(env, false)
export const ironView = (env) => lens(env, true)

// A representative strand enlarged independently from the scale of the gas.
function path(x) {
  return v(x, 0.198 * x + 0.058 * sin(x * 3.2), 0.053 * cos(2.63 * x))
}
const radius = 0.385
// Schematic reference lattice, truncated on (110). A hot steel fibre
// is not required to retain this structure during combustion.
export function ironSlab() {
  const sites = []
  const spacing = 0.64,
    a = spacing / Math.SQRT2
  for (const q of [0, 0.5])
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++)
        for (let k = -2; k <= 2; k++) {
          const level = i + j + 2 * q,
            x = (i - j) * a,
            z = (k + q) * spacing
          if (level <= 0 && level >= -2 && abs(x) <= 2.2 && abs(z) < 1.14) sites.push(v(x, level * a - 0.43, z))
        }
  return sites
}
export function captureOxygen(t, value) {
  const { arrival } = ironState(t, value)
  const approach = s(t, arrival - 0.23, arrival + 0.02)
  const split = s(t, arrival - 0.028, arrival + 0.069)
  const height = 1.12 - 0.98 * approach - 0.26 * split
  const lean = 0.41 * sin(17 * t) * (1 - approach)
  const x = 0.18 + 0.282 * split
  const pair = [-1, 1].map((i) => v(i * x * cos(lean), height + i * 0.18 * sin(lean), 0.173 + 0.084 * split))
  return { split, pair }
}
function wire({ scene, u, tr, tagAt, big, small, point, link, flare }) {
  const random = seed(264)
  const curve = new T.CatmullRomCurve3(Array.from({ length: 48 }, (_, j) => path((j / 47 - 0.5) * 5.88)))
  const fibre = new T.Mesh(new T.TubeGeometry(curve, 150, radius, 48), fibreSurface(u))
  scene.add(fibre)
  const disc = new T.Mesh(new T.PlaneGeometry(2, 2, 1, 1), fibreSurface(u, true))
  disc.scale.setScalar(1.236)
  scene.add(disc)
  const slab = ironSlab()
  const clouds = Array.from({ length: 50 }, (_, i) => ({
    angle: 0.21 + random() * 2.74 + (i % 3 === 0 ? PI : 0),
    x: (random() - 0.5) * 4.35,
    phase: random() * tau,
    r: 0.044 + 0.037 * random(),
    delay: random() * 0.146 - 0.07,
    drift: 0.18 + 0.8 * random(),
    base: 0.6 + random() * 0.84,
  }))
  const sparks = Array.from({ length: 154 }, () => ({
    x: random() * 3.78 - 1.89,
    phase: random(),
    start: 0.13 * (random() - 0.5),
    speed: 1 + 1.32 * random(),
    duration: 0.052 + 0.16 * random(),
    angle: tau * random(),
    r: 0.004 + 0.012 * random(),
  }))
  const ring = new T.Mesh(
    new T.TorusGeometry(0.416, 0.008, 9, 56),
    new T.MeshBasicMaterial({ color: 0x78ecfa }),
  )
  ring.rotation.y = Math.PI / 2
  scene.add(ring)
  const p = v(),
    a = v(),
    b = v(),
    dir = v()
  return (t, value, focus, stats, w, h) => {
    const section = focus === 'matter',
      track = focus === 'charge',
      dimmer = u.dimmer.value
    const x = (value - 0.5) * axial
    fibre.visible = ring.visible = !section && !track
    disc.visible = section
    if (track) {
      const { pair, split } = captureOxygen(t, value)
      const heat = stats.heat
      const oxide = stats.progress
      for (const p of slab) {
        const dist = exp(-0.72 * p.x * p.x - 1.42 * (p.z - 0.23) ** 2 + 1.38 * (p.y + 0.43))
        const glow = dist * heat * dimmer
        const k = dist * s(oxide, 0.22, 0.97)
        const tint = [
          0.396 + 0.27 * k + 0.72 * glow,
          0.516 - 0.24 * k + 0.09 * glow,
          0.619 - 0.4 * k - 0.16 * glow,
        ]
        point(small, p, 0.266, tint)
        if (glow > 0.043) point(flare, p, 0.935, red, glow * 0.86)
      }
      for (const j of [-1, 1]) {
        const pos = pair[(j + 1) / 2]
        point(big, pos, 0.175, oxygen)
        point(flare, pos, 0.715, red, 0.57 + 0.53 * heat * dimmer)
        link(pos, v(j * 0.458, -0.43, 0.32), 0.032 * s(split, 0.56, 0.95), amber, 0.58)
        link(pos, v(j * 0.901, -0.43, 0), 0.024 * s(split, 0.56, 0.95), amber, 0.64)
      }
      const bond = 1 - s(split, 0.07, 0.78)
      link(pair[0], pair[1], 0.05 * bond, rust)
      tagAt(
        0,
        v(0, pair[1].y, 0.21),
        split < 0.12 ? 'O₂' : split > 0.79 ? tr('表面氧', 'Adsorbed O') : tr('解离示意', 'Dissociation'),
        0,
        -min(h * 0.09, 53),
        '#ffc2ad',
      )
      tagAt(1, v(-0.055, -0.8, 0.76), 'Fe (110)', 0, 10)
      return
    }
    ring.position.copy(path(x))
    ring.rotation.x = 0
    ring.rotation.z = 0.16
    const oxy = stats.progress
    if (section) {
      // The decomposition of the radius is illustrative. The dark rim is
      // a variable oxide scale, not a uniquely identified crystalline phase.
      const shift = stats.heat * 0.07
      point(flare, v(0, 0, -3.05), 4.9, red, (0.21 + shift) * dimmer)
      tagAt(0, v(0, 0, 0), 'Fe', 0, 0)
      if (oxy > 0.14) tagAt(1, v(0.18, 0.972, 0), tr('氧化层', 'Oxide scale'), 0, -4, '#ffe0ae')
      for (let i = 0; i < 26; i++) {
        const c = clouds[i],
          theta = c.phase + 1.13 * c.drift * t
        const r = 1.32 + 1.43 * c.base - 0.94 * s(oxy, c.delay, c.delay + 0.59)
        const fade = 1 - s(oxy, c.delay + 0.34, c.delay + 0.92)
        p.set(cos(theta) * r, sin(theta) * r, 0)
        a.set(cos(theta + 0.039) * r, sin(theta + 0.039) * r, 0)
        point(small, p, c.r * fade, oxygen, 0.88)
        point(small, a, c.r * fade, oxygen, 0.88)
      }
      return
    }
    const selected = path(x)
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i]
      if (abs(x - c.x) < 0.37) continue
      const local = ironState(t, c.x / axial + 0.5)
      const landing = local.arrival + c.delay
      const sticking = s(t, landing - 0.167, landing + 0.034)
      const diss = s(t, landing - 0.003, landing + 0.063)
      const angle = c.angle + 0.155 * sin(t * 19 + c.phase) * (1 - sticking)
      const depth = radius + c.r * 0.58 + c.base * (1 - sticking)
      const xpos = c.x + 0.22 * (1 - sticking) * sin(c.phase + t * 11)
      const d = path(xpos)
      p.set(xpos, d.y + depth * sin(angle), d.z + depth * cos(angle))
      dir
        .set(1, (1 - sticking) * 0.81 * cos(c.phase + 8 * t), (1 - sticking) * 0.65 * sin(c.phase + 8 * t))
        .normalize()
      const separation = c.r * (0.91 + 0.75 * diss)
      const r = c.r * (1 - 0.42 * diss) * 0.79
      const tint = 0.49
      a.copy(p).addScaledVector(dir, separation)
      b.copy(p).addScaledVector(dir, -separation)
      point(small, a, r, oxygen, tint)
      point(small, b, r, oxygen, tint)
      link(a, b, 0.023 * (1 - diss), rust, tint)
      if (local.heat > 0.14) point(flare, p, c.r * 5, red, local.heat * dimmer * 0.65)
    }
    const head = path((stats.front - 0.5) * axial)
    point(flare, head, 2.46, red, u.heat.value * dimmer * 0.83)
    for (const spark of sparks) {
      const fire = ironState(t, 0.5 + spark.x / axial).arrival + spark.start
      const f = (t - fire) / spark.duration
      if (f < 0 || f >= 1) continue
      const centre = path(spark.x)
      const at = (f, q) => {
        const reach = radius + spark.speed * f * (1.19 - 0.19 * f)
        return q.set(
          spark.x + f * (spark.phase - 0.5) * 1.92,
          centre.y + reach * sin(spark.angle) - 0.81 * f * f,
          centre.z + reach * cos(spark.angle),
        )
      }
      const fade = 1 - s(f, 0.24, 1)
      at(f, a)
      at(max(0, f - 0.084), b)
      const r = spark.r * fade
      link(a, b, r * 0.68, amber, 1.43 * fade)
      point(small, a, r * 1.53, amber, 1.5 * fade)
      point(flare, a, spark.r * 21, red, fade * dimmer * 0.94)
    }
    // Enlarged selected oxygen pair. The split is an uptake symbol only.
    const landing = stats.arrival
    const close = s(t, landing - 0.214, landing + 0.023)
    const split = s(t, landing - 0.011, landing + 0.08)
    const scale = 1.08
    const gap = 0.118 * scale + 0.141 * split
    const rs = 0.125 * scale * (1 - 0.41 * split)
    const tilt = (1 - close) * 0.61 * cos(t * 16)
    const xpair = x + 0.057 * cos(t * 12) * (1 - close)
    p.set(xpair, path(xpair).y + 0.38 + 0.795 * (1 - close) + rs * 0.41, 0.211)
    dir.set(cos(tilt), sin(tilt), 0)
    a.copy(p).addScaledVector(dir, gap)
    b.copy(p).addScaledVector(dir, -gap)
    point(big, a, rs, oxygen)
    point(big, b, rs, oxygen)
    link(a, b, 0.039 * (1 - split), rust)
    point(flare, a, 0.62, red, 0.6 * dimmer * stats.heat)
    point(flare, b, 0.62, red, 0.6 * dimmer * stats.heat)
    if (split < 0.14) tagAt(0, p, 'O₂', 0, -min(h * 0.087, 48), '#ffc3ac')
    if (split > 0.71) tagAt(0, p, tr('氧化层', 'Oxide scale'), 0, -min(h * 0.094, 56), '#ffcd98')
    const prose =
      stats.heat > 0.31
        ? tr('热点', 'Hotspot')
        : stats.progress < 0.03
          ? tr('金属', 'Metal')
          : tr('氧化中', 'Oxidation')
    tagAt(
      1,
      selected.clone().add(v(0, -0.45, 0)),
      (w < 218
        ? ''
        : stats.progress > 0.995 && stats.heat < 0.12
          ? tr('已冷却 · ', 'Cooled · ')
          : prose + ' · ') +
        Math.round(value * 100) +
        '%',
      0,
      min(h * 0.088, 39),
    )
  }
}
