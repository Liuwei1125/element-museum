import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { s, pulse, tau, seed } from '../experiments/energy.js'
import {
  vertexShader,
  fragmentShader,
  skyVertex,
  skyFragment,
  scatterVertex,
  scatterFragment,
  exchangeVertex,
  exchangeFragment,
} from './burn-mg-field.js'

// Same event timing as ignition.js. The selected reaction unit lies halfway
// along the ribbon. The count is formal stoichiometry, independent of brightness.
export function mgEvents(t) {
  const u = T.MathUtils.clamp((t - 0.065) / 0.74, 0, 1)
  const front =
    -0.089 * (1 - s(t, 0.012, 0.069)) + 0.993 * (0.67 * u + 0.33 * s(u)) + 0.103 * s(t, 0.797, 0.887)
  return { front, light: pulse(t, 0.06104, 0.06397, 0.762, 0.865), electrons: t >= 0.435 ? 4 : 0 }
}

const { sin, cos, PI } = Math
const V = (...a) => new T.Vector3(...a)
const steel = V(0.67, 0.82, 0.97),
  aqua = V(0.18, 0.82, 1),
  coral = V(1, 0.325, 0.19)
const ions = [aqua, coral]
const node = V(0, 1, 0)
const at = (x, y, z) => V((x - 1.5) * 0.756, (y - 1.5) * 0.756, (z - 1.5) * 0.756)

export function magnesium({ renderer, canvas, tr, tag }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 42)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 4
  controls.maxDistance = 14
  let dirty = true,
    previous = ''
  controls.addEventListener('change', () => (dirty = true))
  function reset() {
    camera.position.set(0.53, 0.99, 8.25)
    controls.target.set(0, 0, 0)
    controls.update()
    dirty = true
  }
  reset()
  canvas.addEventListener('dblclick', reset)
  const uniforms = Object.fromEntries(
    Object.entries({ span: new T.Vector2(), front: 0, fire: 0, heat: 0, clock: 0, fusion: 0 }).map(
      ([k, value]) => [k, { value }],
    ),
  )
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      depthWrite: false,
      depthTest: false,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -50
  scene.add(sky)
  const surface = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader })
  const matrix = new T.Object3D(),
    color = new T.Color(),
    meshes = []
  function instances(g, n) {
    const m = new T.InstancedMesh(g, surface, n)
    meshes.push(m)
    m.setColorAt(0, color)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    scene.add(m)
    return m
  }
  const scatter = instances(new T.PlaneGeometry(1, 1), 4)
  scatter.material = new T.ShaderMaterial({
    vertexShader: scatterVertex,
    fragmentShader: scatterFragment,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const ash = V(2.4, 2.6, 2.8)
  const core = instances(new T.SphereGeometry(1, 50, 32), 4)
  const lattice = instances(new T.SphereGeometry(1, 24, 18), 64)
  const sheet = instances(new T.SphereGeometry(1, 18, 13), 320)
  const oxygen = instances(new T.SphereGeometry(1, 14, 9), 72)
  const grains = instances(new T.BoxGeometry(1, 1, 1), 245)
  const links = instances(new T.CylinderGeometry(1, 1, 1, 9), 162)
  function place(object, loc, r, tint, gain = 1, q) {
    if (r < 0.0015) return
    matrix.position.copy(loc)
    if (q) matrix.quaternion.copy(q)
    else matrix.quaternion.identity()
    matrix.scale.setScalar(r)
    insert(object, tint, gain)
  }
  function insert(m, tint, gain) {
    matrix.updateMatrix()
    m.setMatrixAt(m.count, matrix.matrix)
    m.setColorAt(m.count++, color.setRGB(tint.x, tint.y, tint.z).multiplyScalar(gain))
  }
  const axis = V()
  function rod(a, b, w, tint, gain) {
    if (w < 0.0008) return
    axis.subVectors(b, a)
    matrix.scale.set(w, axis.length(), w)
    matrix.quaternion.setFromUnitVectors(node, axis.normalize())
    matrix.position.lerpVectors(a, b, 0.5)
    insert(links, tint, gain)
  }
  // Two magnesium and two oxygen sites on one external {001} plane.
  const sites = [],
    featured = [],
    allLinks = []
  const key = (x, y, z) => x + 4 * y + 16 * z
  for (let z = 0; z < 4; z++)
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const mag = (x + y + z) % 2 === 1
        const hero = (x === 1 || x === 2) && (y === 1 || y === 2) && z === 3
        const local = at(x, y, z)
        const site = { local, p: V(), mag, hero, ratio: 0 }
        const i = sites.push(site) - 1
        if (hero) featured.push(site)
        if (x) allLinks.push([i, key(x - 1, y, z)])
        if (y) allLinks.push([i, key(x, y - 1, z)])
        if (z) allLinks.push([i, key(x, y, z - 1)])
      }
  // Stable order: lower left Mg, lower right O, upper left O, upper right Mg.
  const rnd = seed(121216)
  const aerosol = Array.from({ length: 230 }, () => ({
    x: rnd() * 2 - 1,
    z: -1.2 - rnd() * 2.5,
    base: rnd() * 0.74 + 0.075,
    side: 0.019 + 0.108 * rnd() ** 4,
    turn: tau * rnd(),
    rate: 0.5 + rnd(),
    lift: 1.7 + 3 * rnd(),
    depth: rnd(),
  }))
  const air = Array.from({ length: 28 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (0.83 + 1.92 * rnd()),
    y: 0.28 + rnd() * 3.2,
    z: -0.55 - rnd() * 1.3,
    phase: tau * rnd(),
  }))
  // A sparse field of highlights on particles of fume, not charge carriers.
  const sprinkle = new T.BufferGeometry()
  const seeds = Array.from({ length: 2900 * 3 }, () => rnd())
  sprinkle.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const dust = new T.Points(
    sprinkle,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms,
      vertexShader: `
    uniform float clock,fire,fusion;
    varying float alpha;
    void main(){
      float age=fract(position.y+clock*.051);
      vec3 p=vec3((position.x-.5)*6.1+.41*sin(age*6.+position.z*12.),age*4.45-.68,-2.4+2.3*position.z);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=(2.+7.*pow(position.x*position.y,3.))*8./(-eye.z);
      alpha=(.12+.56*position.z)*sin(age*3.14159)*(.18+.83*fire+.44*fusion);
    }`,
      fragmentShader: `
     varying float alpha;
     void main(){ float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.71,.88,1.,alpha*(1.-smoothstep(.01,.5,d))); }`,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  const spots = new T.BufferGeometry()
  const clouds = [],
    sitesIndex = [],
    sample = seed(121504)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5500; j++) {
      const az = sample() * tau,
        y = sample() * 2 - 1,
        r = 0.76 + 0.24 * sample(),
        h = Math.sqrt(1 - y * y)
      clouds.push(r * h * cos(az), r * y, r * h * sin(az))
      sitesIndex.push(i)
    }
  spots.setAttribute('position', new T.Float32BufferAttribute(clouds, 3))
  spots.setAttribute('which', new T.Float32BufferAttribute(sitesIndex, 1))
  const U = {
    amount: { value: 0 },
    strength: { value: 0 },
    pixels: { value: 0 },
    sites: { value: featured.map(() => new T.Vector4()) },
  }
  const stipple = new T.Points(
    spots,
    new T.ShaderMaterial({
      vertexShader: exchangeVertex,
      fragmentShader: exchangeFragment,
      uniforms: U,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  )
  stipple.frustumCulled = false
  scene.add(stipple)
  const pos = V(),
    other = V(),
    q = new T.Quaternion(),
    rot = new T.Euler()
  const cards = Array.from({ length: 3 }, (_, i) => {
    const card = tag('mg-species')
    Object.assign(card.style, {
      font: '600 clamp(10px,1.5vw,13px) var(--mono)',
      whiteSpace: 'nowrap',
      color: ['#8cecff', '#ffbf9c', '#f5fdff'][i],
      background: '#051322df',
      border: '1px solid #b8e8ff48',
      padding: '3px 6px',
      borderRadius: '5px',
    })
    return card
  })
  // A projected ionic label disappears when its site lies behind another ion.
  const ray = new T.Ray(),
    scratch = V()
  function visible(site) {
    const distance = site.p.distanceTo(camera.position)
    ray.set(camera.position, scratch.subVectors(site.p, camera.position).normalize())
    return !sites.some(
      (o) =>
        o !== site &&
        o.radius > 0 &&
        o.p.distanceTo(camera.position) < distance - 0.045 &&
        ray.distanceSqToPoint(o.p) < o.radius * o.radius,
    )
  }
  function label(index, point, text, w, h, dy, visible, previous) {
    const card = cards[index]
    if (!visible) {
      card.hidden = true
      return
    }
    if (card.textContent !== text) card.textContent = text
    scratch.copy(point).project(camera)
    const x = (scratch.x * 0.5 + 0.5) * w,
      y = (0.5 - 0.5 * scratch.y) * h + dy
    const pad = text.length * 3.55 + 9
    card.hidden =
      x < pad ||
      x > w - pad ||
      y > h - 37 ||
      y < (x < 110 || x > w - 49 ? 57 : 15) ||
      previous.some(([cx, cy]) => Math.abs(cx - x) < pad + 43 && Math.abs(cy - y) < 29)
    if (!card.hidden) {
      card.style.left = x + 'px'
      card.style.top = y + 'px'
      previous.push([x, y])
    }
  }
  function draw(t, w, h, { low = true, focus = 'all' } = {}) {
    const stamp = [t, w, h, low, focus].join(':')
    if (!dirty && previous === stamp) return
    dirty = false
    previous = stamp
    controls.update()
    camera.aspect = w / h
    const span = 2.25 * Math.max(1, 0.935 / camera.aspect)
    camera.fov = (360 * Math.atan(span / 8.325)) / PI
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    uniforms.span.value.set(span * camera.aspect, span)
    for (const m of meshes) m.count = 0
    const { front, light, electrons } = mgEvents(t)
    const wave = 0.94 + 0.04 * sin(41 * t) + 0.02 * cos(113 * t)
    const charge = focus === 'charge',
      matter = focus === 'matter'
    const strength = charge ? 0.32 : matter ? 0.46 : 1
    const temp = light * wave * (low ? 0.47 : 0.86)
    const approach = s(t, 0.028, 0.384),
      diffusion = s(t, 0.19, 0.47),
      exchange = s(t, 0.365, 0.507),
      fusion = s(t, 0.47, 0.75)
    const alpha = 1 - s(t, 0.43, 0.725)
    uniforms.fire.value = temp * (charge ? 0.56 : 1)
    uniforms.front.value = (front - 0.5) * 3.74
    uniforms.heat.value = light
    uniforms.fusion.value = fusion * strength
    uniforms.clock.value = t * 11
    // Metal surface, then a change of scale to the oxide motif. The layer
    // recedes into the background instead of mutating every atom into MgO.
    for (let z = 0; z < 4; z++)
      for (let y = 0; y < 5; y++)
        for (let x = -7; x <= 7; x++) {
          const edge = (x + 0.5 + 0.5 * ((z + y) % 2)) * 0.425
          const drop = 0.58 * diffusion + 0.52 * s(t, 0.4, 0.71)
          const a = 1 - s(t, 0.28 + 0.043 * (edge + 3), 0.57 + 0.043 * (edge + 3))
          const yy = -1.21 - y * 0.342 - 0.025 * edge - drop
          const zPos = 0.86 - z * 0.368 - (y % 2) * 0.124
          const wobble = 0.017 * temp * sin(220 * t + x * 12 + y * 9 + z * 5)
          pos.set(edge + wobble, yy + wobble, zPos)
          place(sheet, pos, 0.208 * a, steel, (0.12 + 0.52 * (1 - y / 4)) * strength)
        }
    // Surrounding oxygen is contextual. Only the quartet enters the ledger.
    for (const o of air) {
      const u = o.phase + 6 * t,
        angle = 1.6 * o.phase + 3 * t
      const x = o.x + 0.22 * cos(u),
        y = o.y + 0.31 * sin(1.5 * u) - 0.41 * approach,
        z = o.z + 0.23 * sin(angle)
      const r = (0.068 + 0.024 * sin(o.phase)) * alpha
      pos.set(x, y, z)
      other.set(cos(angle), sin(angle) * cos(u), sin(angle) * sin(u)).multiplyScalar(0.83 * r)
      place(oxygen, pos.add(other), r, coral, matter ? 0.93 : 0.7 * strength)
      place(oxygen, pos.addScaledVector(other, -2), r, coral, matter ? 0.93 : 0.7 * strength)
    }
    // A morphological cue drawn on a separate scale: smoke crystallites.
    for (const m of aerosol) {
      const age = (t - m.base) * m.rate
      if (age < 0) continue
      const grow = s(age, 0, 0.084),
        flow = s(age, 0, 0.71)
      const y = 0.2 + flow * m.lift + 0.17 * sin(m.turn + 12 * age)
      const x = m.x * (0.98 + 1.42 * flow) + 0.48 * sin(m.turn + 6 * age)
      pos.set(x, y, m.z + flow * m.depth)
      q.setFromEuler(rot.set(m.turn + 5 * age, m.x + 6 * age, m.turn * 4 + 2 * age))
      place(grains, pos, m.side * grow * (1 - s(y, 2.9, 4.5)), ash, (0.74 + 0.26 * m.depth) * strength, q)
    }
    const crystal = q.setFromEuler(rot.set(0.22 * fusion, -0.405 * fusion, 0.125 * fusion))
    for (const site of sites) {
      const { local, p, hero } = site
      p.copy(local)
        .multiplyScalar(1 - 0.12 * fusion)
        .applyQuaternion(crystal)
      p.y -= 0.075 * fusion
      const delay = 0.47 + 0.09 * Math.abs(local.x) + 0.045 * Math.abs(local.y) - 0.082 * local.z
      site.ratio = hero ? 1 : s(t, delay, delay + 0.155)
      if (hero) {
        const side = Math.sign(local.x)
        if (site.mag) {
          pos.set(side * (0.61 - 0.078 * approach), -0.78 + 0.29 * approach, 0.36 + 0.1 * approach)
        } else {
          const axis = 0.41 - 0.47 * approach
          pos.set(side * 0.29 * cos(axis), 1.06 + 0.29 * side * sin(axis) - 0.54 * approach, 0.26)
        }
        p.lerpVectors(pos, p, exchange)
        if (side > 0) p.z += sin(exchange * PI) * (site.mag ? 0.47 : -0.42)
      }
      if (!hero) {
        const ratio = site.ratio * (charge ? 0.63 : 1) * (1 - 0.12 * fusion)
        site.radius = (site.mag ? 0.225 : 0.326) * ratio
        place(lattice, p, site.radius, ions[site.mag ? 0 : 1], matter && !site.mag ? 0.99 : strength)
      }
    }
    for (const [i, j] of allLinks) {
      const a = sites[i],
        b = sites[j],
        v = Math.min(a.ratio, b.ratio) * s(t, 0.465, 0.531)
      rod(a.p, b.p, v * 0.022, steel, 0.54 * strength)
    }
    const base = V().lerpVectors(steel, aqua, exchange)
    for (const atom of featured) {
      const { p, mag } = atom
      const scale = (mag ? 0.321 - 0.086 * exchange : 0.263 + 0.064 * exchange) * (1 - 0.12 * fusion)
      atom.radius = scale
      place(core, p, scale, mag ? base : coral, charge ? 1.18 : matter && mag ? 0.31 : 1)
      place(
        scatter,
        p,
        scale,
        mag ? aqua : coral,
        (matter ? (mag ? 0.06 : 1.4) : charge ? 1.07 : 0.36) +
          0.36 * temp +
          0.65 * pulse(t, 0.345, 0.41, 0.456, 0.53),
      )
    }
    stipple.visible = charge
    if (charge) {
      U.pixels.value = Math.min(w, h) * renderer.getPixelRatio()
      U.strength.value = 0.74 * Math.min(1, U.pixels.value / 460)
      U.amount.value = exchange
      featured.forEach(({ p, radius }, i) => U.sites.value[i].set(p.x, p.y, p.z, radius))
    }
    const [mg1, o1, o2] = featured
    rod(o1.p, o2.p, 0.076 * (1 - s(t, 0.37, 0.438)), coral, 1)
    for (const m of meshes) {
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }
    const taken = []
    const offset = Math.min(73, Math.max(23, Math.min(w, h) * 0.128))
    const detailed = charge && w > 285
    const changes = Boolean(electrons)
    const showPair = !matter
    const moving = exchange > 0.04 && exchange < 0.96
    const showLabels = !moving || charge
    label(
      0,
      mg1.p,
      changes ? 'Mg²⁺' : detailed ? tr('Mg 失 2e⁻', 'Mg − 2e⁻') : 'Mg',
      w,
      h,
      changes ? 0 : offset,
      showLabels && showPair && visible(mg1),
      taken,
    )
    label(
      1,
      changes ? o2.p : pos.lerpVectors(o1.p, o2.p, 0.5),
      changes ? 'O²⁻' : detailed ? tr('O₂ 得 4e⁻', 'O₂ + 4e⁻') : 'O₂',
      w,
      h,
      changes ? 0 : -offset,
      showLabels && (!changes || visible(o2)),
      taken,
    )
    label(
      2,
      matter ? o1.p : V(0, 0.04, 0),
      matter ? 'O²⁻' : changes ? '4 e⁻' : '2 × 2 e⁻',
      w,
      h,
      0,
      (charge && !moving) || (matter && changes && !moving && visible(o1)),
      taken,
    )
    renderer.render(scene, camera)
  }
  return {
    draw,
    reset,
    dispose() {
      controls.dispose()
      canvas.removeEventListener('dblclick', reset)
      for (const card of cards) card.remove()
      for (const m of meshes) {
        m.geometry.dispose()
        m.dispose()
      }
      scatter.material.dispose()
      surface.dispose()
      sky.geometry.dispose()
      sky.material.dispose()
      spots.dispose()
      stipple.material.dispose()
      dust.geometry.dispose()
      dust.material.dispose()
    },
  }
}
