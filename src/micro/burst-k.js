import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { pulse, s, seed, v } from '../experiments/energy.js'
import { atmosphere, lacquer, surface, field, corona } from './burst-k-field.js'

const { sin, cos, PI, max, min } = Math
const angle = (104.5 * PI) / 180
const mix = T.MathUtils.lerp

// Exhibition clock from water3.js. The two fades count neither particles
// nor rate. They align an illustrative before/after diagram to the visible shot.
export function potassiumPhase(t, hit = 0.12) {
  return {
    contact: t >= hit,
    exchange: s(t, hit, 0.3),
    split: s(t, 0.3, 0.443),
    flash: pulse(t, 0.445, 0.448, 0.453, 0.512),
  }
}

// Two persistent K, two persistent O and four persistent H. A and B indicate
// where the two H nuclei in the product came from. The construction below is a
// correspondence between stoichiometric endpoints, not a reaction pathway.
export function potassiumSites(t, hit = 0.12) {
  const { exchange: u, split: l } = potassiumPhase(t, hit)
  const separation = 0.401 - 0.217 * u
  const up = 0.57 * l + 0.51 * s(t, 0.434, 0.78)
  const spin = l * 0.54 + 0.49 * s(t, 0.428, 0.69) + 0.58 * s(t, 0.69, 0.94)
  const dip = 1 - s(t, 0, hit)
  const late = s(t, 0.3, 0.85)
  return [-1, 1].map((side, i) => {
    const drift = 0.13 * sin(t * 8.1) * late
    const k = v(
      side * (0.393 + 0.52 * u + 0.09 * sin(t * 7.5 + i) * late),
      0.61 + 0.49 * dip - 0.7 * u + side * (0.055 + 0.024 * late) + 0.086 * late * cos(t * 9.2 + i * 3.5),
      -0.1 + 0.127 * side + 0.155 * late * sin(i + t * 10),
    )
    const o = v(
      side * (0.826 - 0.126 * u + 0.084 * late * sin(t * 13 + i)),
      -0.586 - 0.235 * u - 0.087 * cos(t * 12 + i) * late + 0.092 * side,
      0.052 - 0.111 * side + 0.095 * late * cos(t * 6 + i),
    )
    // Each surrounding water starts with the two O–H vectors 104.5° apart.
    const a = 0.702 + 0.059 * sin(t * 14 + i) + 0.248 * u
    const h = v(-side * cos(a + angle), sin(a + angle), 0)
      .multiplyScalar(0.476)
      .add(o)
    const tracer = v(-side * cos(a), sin(a), 0)
      .multiplyScalar(0.476)
      .add(o)
    tracer.lerp(
      v(
        side * separation * cos(spin) + drift,
        -0.086 + 0.943 * up + side * separation * sin(spin),
        0.186 + 0.1 * l * sin(t * 10),
      ),
      u,
    )
    return { side, k, o, h, tracer, mark: i ? 'B' : 'A' }
  })
}

// Hydration context is deliberately dim and out of the labelled atom inventory.
// As K⁺ moves into solution, nearby water oxygens tend to face the cation.
function solvent(scene, rnd) {
  const waters = []
  for (let i = 0; i < 60; i++) {
    const x = (rnd() - 0.5) * 8.4
    waters.push({ x, y: 0.04 - rnd() * 3.3, z: -1.08 - rnd() * 3.1, r: rnd() * PI * 2, a: rnd() * PI * 2 })
  }
  for (const sign of [-1, 1]) {
    for (const a of [0.24, -0.61, -1.42, -2.28]) {
      waters.push({ sign, a, r: rnd() * PI * 2 })
    }
  }
  const shape = new T.SphereGeometry(1, 14, 10)
  const cloud = new T.InstancedMesh(
    shape,
    new T.MeshPhongMaterial({
      shininess: 45,
      specular: 0x426484,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
    waters.length * 3,
  )
  cloud.renderOrder = -10
  cloud.frustumCulled = false
  scene.add(cloud)
  const rot = new T.Euler(),
    m = new T.Matrix4(),
    c = new T.Color()
  const o = v(),
    p = v()
  function step(t, u, sites, focus) {
    let j = 0
    for (const { x, y, z, r, a, sign } of waters) {
      let size = 0.73,
        twist = a + cos(t * 11 + r) * 0.61
      if (sign) {
        const site = sites[sign < 0 ? 0 : 1]
        const az = a + 0.15 * cos(t * 6 + r)
        const orbit = 0.74 + 0.11 * cos(r + t * 11)
        o.set(sign * orbit * cos(az), orbit * sin(az), -0.48 - 0.18 * sin(az * 3)).add(site.k)
        o.y -= 0.94 * (1 - u)
        o.z -= 1.45 * (1 - u)
        twist = mix(twist, sign < 0 ? PI - az : az, u)
        size = 0.8 + 0.28 * u
      } else {
        o.set(x + 0.12 * sin(t * 8 + r), y + 0.09 * sin(t * 9 + r * 2), z + 0.11 * cos(t * 7.5 + r))
      }
      rot.set(0.21 * cos(r + t * 4), 0.3 * sin(r + t * 9), twist)
      for (let a = 0; a < 3; a++) {
        const b = a === 1 ? angle / 2 : -angle / 2
        p.set(cos(b), sin(b), 0)
          .multiplyScalar(a ? 0.18 * size : 0)
          .applyEuler(rot)
          .add(o)
        const radius = (a ? 0.071 : 0.121) * size
        cloud.setMatrixAt(j, m.makeScale(radius, radius, radius).setPosition(p))
        c.setHex(a ? 0x89ddfb : 0x946d9b).multiplyScalar((sign ? 0.69 : 0.35) * (focus === 'all' ? 1 : 0.54))
        cloud.setColorAt(j++, c)
      }
    }
    cloud.instanceMatrix.needsUpdate = true
    cloud.instanceColor.needsUpdate = true
  }
  return step
}

export function potassium({ renderer, canvas, stage, tr, state = {}, tag }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.1, 35)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 4.4
  controls.maxDistance = 14.5
  controls.minAzimuthAngle = -1.05
  controls.maxAzimuthAngle = 1.05
  controls.minPolarAngle = 1.06
  controls.maxPolarAngle = 1.675
  function reset() {
    controls.target.set(0, 0.03, 0)
    camera.position.set(0.19, 0.69, 8)
    controls.update()
    dirty = true
  }
  let dirty = true
  reset()
  if (state.kEye) {
    camera.position.fromArray(state.kEye)
    controls.update()
  }
  controls.addEventListener('change', () => {
    dirty = true
  })
  canvas.addEventListener('dblclick', reset)
  const rng = seed(12944)
  const sky = atmosphere(),
    film = surface()
  const lamp = new T.DirectionalLight(0xb6deff, 1.35)
  lamp.position.set(-3, 6, 2)
  scene.add(sky, film, new T.HemisphereLight(0x9ed6ff, 0x746269, 1.13), lamp)
  const water = solvent(scene, rng)
  const orb = new T.SphereGeometry(1, 44, 32),
    stick = new T.CylinderGeometry(1, 1, 1, 20)
  const silks = new T.TorusGeometry(1, 0.015, 8, 80)
  function atom(color, rim) {
    const mat = lacquer()
    mat.uniforms.tint.value.setHex(color)
    mat.uniforms.secondary.value.setHex(rim)
    const ball = new T.Mesh(orb, mat)
    scene.add(ball)
    return ball
  }
  function rod() {
    const o = new T.Mesh(stick, new T.MeshPhongMaterial({ color: 0xccecff, shininess: 55 }))
    scene.add(o)
    return o
  }
  const axis = v(0, 1, 0),
    direction = v()
  function bond(o, a, b, r) {
    o.visible = r > 0.002
    if (!o.visible) return
    const n = direction.subVectors(b, a).length()
    o.scale.set(r, n, r)
    o.position.copy(a).lerp(b, 0.5)
    o.quaternion.setFromUnitVectors(axis, direction.normalize())
  }
  function shine(o, position, radius, strength, energy, spark) {
    const un = o.material.uniforms
    un.amount.value = strength
    un.energy.value = energy
    un.spark.value = spark
    o.position.copy(position)
    o.scale.setScalar(radius)
  }
  function cloud(n, color) {
    const points = field(rng, n, color)
    scene.add(points)
    return points
  }
  const tags = []
  const add = (name, color) => {
    const el = tag('bk-' + name)
    if (color) el.style.color = color
    tags.push(el)
    return el
  }
  const partners = [0x74fff4, 0xffc05b].map((accent, i) => {
    const kGlow = corona(0xcd82ff),
      hGlow = corona(accent)
    scene.add(kGlow, hGlow)
    const ring = new T.Mesh(
      silks,
      new T.MeshBasicMaterial({
        color: accent,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    ring.renderOrder = 3
    scene.add(ring)
    return {
      k: atom(0x817fa9, 0xf1d4ff),
      o: atom(0xc93732, 0xff9951),
      h: atom(0xcddbeb, 0xe2faff),
      tracer: atom(0xf2f6ff, accent),
      trace: cloud(2800, accent),
      ring,
      kGlow,
      hGlow,
      coat: cloud(5200, 0xbb83ff),
      shift: cloud(5900, 0x87f6ff),
      oh: rod(),
      changing: rod(),
      kLabel: add('metal', '#efdfff'),
      oLabel: add('oxygen', '#ffd2b9'),
      mark: add('tracer', i ? '#ffd595' : '#aefff6'),
    }
  })
  const gasBond = rod()
  const hydrogenTag = add('gas', '#cdfaff'),
    ledger = add('ledger', '#d7f5ff')
  const open = v(),
    close = v(),
    pair = v()
  const silver = new T.Color(0xada9c5),
    purple = new T.Color(0x7343d9)
  const px = v()
  let occupied = []
  function place(el, text, at, dx, dy, w, h, extra = 0) {
    px.copy(at).project(camera)
    const x = (px.x * 0.5 + 0.5) * w + dx,
      y = (0.5 - px.y * 0.5) * h + dy
    el.hidden = true
    if (!text || x < 1 || x > w || y < 0 || y > h) return
    const half = 9 + text.length * 3.7 + extra
    const left = Math.max(half + 3, Math.min(w - half - 3, x))
    for (const offset of [0, 22, -22, 42, -42]) {
      const top = y + offset
      if (top < 13 || top > h - 35 || (top < 59 && left < 100 + half) || (top < 52 && left > w - half - 44))
        continue
      if (Math.abs(offset) > 0 && (el === hydrogenTag || el === ledger)) continue
      if (occupied.some(([x0, y0, r]) => Math.abs(x0 - left) < r + half + 2 && Math.abs(y0 - top) < 22))
        continue
      occupied.push([left, top, half])
      el.textContent = text
      el.style.left = left + 'px'
      el.style.top = top + 'px'
      el.hidden = false
      return
    }
  }
  let last = ''
  function draw(t, w, h, opts = {}) {
    const { low = true, focus = 'all' } = opts
    const hit = opts.hit ?? 0.12
    const key = [t, w, h, focus, hit, low].join('/')
    if (!dirty && key === last) return
    last = key
    const ratio = w / h
    camera.aspect = ratio
    camera.fov = (2 * Math.atan(max(1.92, 1.71 / ratio) / 8) * 180) / PI
    camera.updateProjectionMatrix()
    controls.update()
    camera.updateMatrixWorld()
    const { exchange: u, flash } = potassiumPhase(t, hit)
    const wave = pulse(t, 0.443, 0.465, 0.52, 0.693)
    const burst = flash * (low ? 0.21 : 0.9)
    const heat = pulse(t, hit, 0.234, 0.39, 0.514) * (low ? 0.48 : 0.8)
    const filmU = film.material.uniforms,
      skyU = sky.material.uniforms
    filmU.time.value = skyU.time.value = t
    filmU.flash.value = skyU.flash.value = burst
    filmU.heat.value = skyU.heat.value = heat
    skyU.aspect.value = ratio
    filmU.disturb.value = wave
    const sites = potassiumSites(t, hit)
    water(t, u, sites, focus)
    const matter = focus === 'matter',
      charge = focus === 'charge'
    const moving = sin(PI * u)
    const scale = (min(w / 3.42, h / 3.84) * 8) / camera.position.distanceTo(controls.target)
    const pointSize = Math.max(1.55, scale * 0.017 * renderer.getPixelRatio())
    const fieldGain = min(1, ((scale * renderer.getPixelRatio()) / 83) ** 1.8)
    const use = (o, a, b, c, r, alpha) => {
      o.visible = alpha > 0.004
      if (!o.visible) return
      o.position.copy(a)
      o.scale.set(b, c, r)
      o.material.uniforms.size.value = pointSize
      o.material.uniforms.alpha.value = alpha * fieldGain
    }
    occupied = []
    const glow = (o, x, r, gain) => {
      o.position.copy(x)
      o.quaternion.copy(camera.quaternion)
      o.scale.setScalar(r)
      o.material.uniforms.gain.value = gain
      o.material.uniforms.phase.value = 17 * t
    }
    for (const [i, group] of partners.entries()) {
      const { k, o, h, tracer } = sites[i]
      const kRadius = 0.375 - 0.1 * u
      shine(group.k, k, kRadius, matter ? 0.33 : 1, charge ? 0.48 : 0.21 * moving, burst)
      const un = group.k.material.uniforms
      un.tint.value.copy(silver).lerp(purple, u)
      un.metal.value = 1 - u
      shine(group.o, o, 0.248, charge ? 0.38 : 1, 0.048 * heat, burst)
      shine(group.h, h, 0.138, charge ? 0.39 : matter ? 0.63 : 0.94, 0, burst)
      shine(group.tracer, tracer, 0.143, charge ? 0.66 : 1, matter ? 0.67 : 0.22, burst)
      bond(group.oh, o, h, 0.059)
      bond(group.changing, o, tracer, 0.061 * (1 - s(u, 0.18, 0.8)))
      group.ring.position.copy(tracer)
      group.ring.quaternion.copy(camera.quaternion)
      group.ring.scale.setScalar(0.158 + 0.027 * (1 - u) + 0.019 * moving)
      group.ring.material.opacity = charge ? 0.34 : matter ? 1 : 0.81
      const layer = charge ? 1.44 : matter ? 0.19 : 0.86
      glow(group.kGlow, k, kRadius * 2.65, layer * (0.68 + 0.58 * moving + 0.35 * burst))
      glow(group.hGlow, tracer, 0.378, (charge ? 0.14 : matter ? 1.2 : 0.68) + 0.27 * u)
      use(
        group.coat,
        k,
        kRadius * 1.63,
        kRadius * 1.63,
        kRadius * 1.63,
        (0.18 + 0.35 * moving - 0.084 * u) * layer,
      )
      // Crossfade the whole envelope at the interface. No trail suggests
      // passage of a point electron from an individual K to an individual H.
      open.copy(k).lerp(o, 0.52)
      use(group.shift, open, 0.455, 0.607, 0.46, moving * 0.38 * layer)
      use(
        group.trace,
        tracer,
        0.274,
        0.274,
        0.274,
        (0.108 + 0.1 * moving + 0.16 * u) * (charge ? 0.7 : matter ? 1.55 : 1),
      )
    }
    bond(gasBond, sites[0].tracer, sites[1].tracer, 0.069 * s(u, 0.57, 1))
    pair.copy(sites[0].tracer).lerp(sites[1].tracer, 0.5)
    place(hydrogenTag, u === 1 ? 'H₂' : '', pair, 0, -(0.33 * scale + 12), w, h)
    if (hydrogenTag.hidden && u === 1 && w < 300 && !matter) {
      place(hydrogenTag, 'H₂', pair, -0.35 * scale - 13, -0.14 * scale, w, h)
    }
    for (const [i, group] of partners.entries()) {
      const { k, o, tracer, mark, side } = sites[i]
      place(group.kLabel, u === 1 ? 'K⁺' : 'K', k, 0, -(0.39 - 0.1 * u) * scale - 10, w, h)
      place(group.oLabel, u === 1 ? 'OH⁻' : u === 0 ? 'H₂O' : '', o, 0, 0.245 * scale + 13, w, h)
      place(
        group.mark,
        charge || (w < 246 && !matter) ? '' : mark,
        tracer,
        side * (0.174 * scale + 8),
        u > 0.45 ? 4 : -0.18 * scale,
        w,
        h,
      )
    }
    close.set(0, charge && u === 1 ? -0.42 : 1.08, 0.19)
    place(
      ledger,
      (charge || (focus === 'all' && moving > 0.36)) && u > 0
        ? u === 1
          ? tr('净转移 2e⁻', 'Net 2e⁻')
          : tr('每组 2e⁻', '2e⁻ per unit')
        : '',
      close,
      0,
      0,
      w,
      h,
      8,
    )
    renderer.render(scene, camera)
    dirty = false
  }
  return {
    draw,
    reset,
    dispose() {
      state.kEye = camera.position.toArray()
      canvas.removeEventListener('dblclick', reset)
      controls.dispose()
      const disposables = new Set()
      scene.traverse((o) => {
        if (o.geometry) disposables.add(o.geometry)
        if (o.material) disposables.add(o.material)
        if (o.isInstancedMesh) disposables.add(o)
      })
      for (const resource of disposables) resource.dispose()
      tags.forEach((el) => el.remove())
    },
  }
}
