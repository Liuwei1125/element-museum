import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { seed, s } from '../experiments/energy.js'

// Each vignette illustrates one balanced net exchange. Size, lattice,
// hydration and duration are illustrative. No electron paths in water.
export const metals = {
  119: {
    donor: 'Fe',
    acceptor: 'Cu',
    n: 1,
    base: 0x73889b,
    coat: 0xeb8140,
    ion: 0x3189f3,
    out: 0x76d9b0,
    z: 29,
  },
  47: {
    donor: 'Cu',
    acceptor: 'Ag',
    n: 2,
    base: 0xca663d,
    coat: 0xe1ecff,
    ion: 0x94c9ff,
    out: 0x3297f9,
    z: 47,
  },
  50: {
    donor: 'Zn',
    acceptor: 'Sn',
    n: 1,
    base: 0x7388b1,
    coat: 0xe8e2d5,
    ion: 0x86e8d8,
    out: 0xb0bbef,
    z: 50,
  },
}
export function interfaceScene({ stage, renderer, canvas, tr }, id) {
  const { donor, acceptor, n, base, coat, ion, out } = metals[id]
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.1, 50)
  const controls = new OrbitControls(cam, canvas)
  controls.enablePan = false
  controls.minDistance = 3.25
  controls.maxDistance = 15
  controls.maxPolarAngle = Math.PI * 0.51
  controls.minPolarAngle = 0.44
  controls.minAzimuthAngle = -1.15
  controls.maxAzimuthAngle = 1.15
  const reset = () => {
    cam.position.set(0.36, 2.0, 6.4)
    controls.target.set(0, 0.17, 0)
    controls.update()
  }
  reset()
  canvas.ondblclick = reset
  const rnd = seed(451)
  const light = (x, y, z, color, intensity) => {
    const l = new T.DirectionalLight(color, intensity)
    l.position.set(x, y, z)
    scene.add(l)
  }
  light(-3, 6, 3, 0xf8fcff, 2.2)
  light(2, 2, -3, 0x5ee6ff, 4)
  light(4, 0.4, 1, 0xffc69f, 1.35)
  scene.add(new T.HemisphereLight(0xc9ecff, 0x152345, 0.76))
  scene.fog = new T.FogExp2(0x071327, 0.098)
  const world = new T.Group()
  scene.add(world)
  const sphere = new T.SphereGeometry(1, 30, 20)
  const ball = (parent, r, c, x, y, z, shininess = 70) => {
    const m = new T.Mesh(sphere, new T.MeshPhongMaterial({ color: c, specular: 0xeafaff, shininess }))
    m.scale.setScalar(r)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const tex = document.createElement('canvas')
  tex.width = tex.height = 128
  const cc = tex.getContext('2d'),
    fade = cc.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [u, a] of [
    [0, 1],
    [0.2, 0.71],
    [0.46, 0.31],
    [0.72, 0.06],
    [1, 0],
  ])
    fade.addColorStop(u, 'rgba(255,255,255,' + a + ')')
  cc.fillStyle = fade
  cc.fillRect(0, 0, 128, 128)
  const glow = new T.CanvasTexture(tex)
  function halo(parent, c, d, alpha) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: c,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: alpha,
      }),
    )
    m.scale.setScalar(d)
    parent.add(m)
    return m
  }
  // Three planes of substrate with one exposed donor at the top.
  const lattice = new T.InstancedMesh(
    sphere,
    new T.MeshPhongMaterial({ specular: 0xb5d4fc, shininess: 65 }),
    280,
  )
  const mat = new T.Matrix4(),
    shade = new T.Color()
  let total = 0
  for (let layer = 0; layer < 3; layer++)
    for (let j = -4; j <= 1; j++)
      for (let i = -7; i <= 7; i++) {
        if (layer === 0 && i === -2 && j === 0) continue
        const x = (i + 0.5 * ((Math.abs(j) + layer) % 2)) * 0.43,
          z = j * 0.38
        mat.makeScale(0.214, 0.214, 0.214).setPosition(x, -0.54 - layer * 0.357, z)
        lattice.setMatrixAt(total, mat)
        lattice.setColorAt(
          total++,
          shade.setHex(base).multiplyScalar((0.51 + rnd() * 0.48) / (1 + layer * 0.7)),
        )
      }
  lattice.count = total
  world.add(lattice)
  const jitter = new T.Object3D()
  const water = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshPhongMaterial({ transparent: true, opacity: 0.39, depthWrite: false, specular: 0x82bdff }),
    135,
  )
  const sites = []
  for (let i = 0; i < 45; i++)
    sites.push([rnd() * 6.6 - 3.3, rnd() * 3.3 - 0.14, -0.6 - rnd() * 3.7, rnd() * 6.28])
  world.add(water)
  for (let i = 0; i < 135; i++) water.setColorAt(i, shade.setHex(i % 3 ? 0xbedeed : 0xbe6777))
  const motes = new T.BufferGeometry(),
    dots = []
  for (let i = 0; i < 960; i++) dots.push(rnd() * 8 - 4, rnd() * 6 - 0.25, -4 + rnd() * 5)
  motes.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0x97dfff,
      size: 0.036,
      transparent: true,
      opacity: 0.58,
      map: glow,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  world.add(dust)
  function tag() {
    const item = document.createElement('span')
    item.className = 'rx-label'
    stage.append(item)
    return item
  }
  const v = new T.Vector3()
  function label(node, obj, str, offset = 0.33) {
    v.copy(obj.position)
    v.y += offset
    v.project(cam)
    node.style.left = (v.x * 0.5 + 0.5) * 100 + '%'
    node.style.top = (0.5 - 0.5 * v.y) * 100 + '%'
    if (node.textContent !== str) node.textContent = str
  }
  function actor(c) {
    const g = new T.Group()
    world.add(g)
    const body = ball(g, 0.22, c, 0, 0, 0)
    const shell = halo(g, c, 1.22, 0.55)
    const envelop = new T.Mesh(
      sphere,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { hue: { value: new T.Color(c) }, fade: { value: 1 } },
        vertexShader:
          'varying float edge;void main(){vec4 p=modelViewMatrix*vec4(position,1.);edge=pow(1.-max(0.,dot(normalize(-p.xyz),normalize(normalMatrix*normal))),2.7);gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'varying float edge;uniform vec3 hue;uniform float fade; void main(){gl_FragColor=vec4(.3+hue,fade*(.04+.84*edge));}',
      }),
    )
    envelop.scale.setScalar(0.314)
    g.add(envelop)
    return { g, body, shell, envelop, label: tag() }
  }
  const give = actor(out),
    get = Array.from({ length: n }, () => actor(ion))
  const chargeTag = tag()
  chargeTag.classList.add('rx-charge')
  // One charge-density cue inside the solid, no particles with orbit trails.
  const front = new T.PointLight(0x59ebff, 0, 1.9, 1.75)
  world.add(front)
  const current = new T.Group()
  world.add(current)
  for (let i = 0; i < 14; i++) {
    const a = halo(current, 0x66ffff, 0.32, 0.58)
    a.position.set(-0.88 + i * 0.127, -0.59 - 0.1 * Math.sin((i * Math.PI) / 13), 0.63)
  }
  const burst = halo(world, 0xc5fcff, 0.68, 1)
  function tint(a, from, to, factor, charged) {
    a.body.material.color.setHex(from).lerp(shade.setHex(to), factor)
    a.body.material.emissive.copy(a.body.material.color).multiplyScalar(0.06 + charged * 0.52)
    a.shell.material.opacity = charged * 0.64
    a.envelop.material.uniforms.fade.value = charged
  }
  let dirty = true,
    last = ''
  controls.addEventListener('change', () => {
    dirty = true
  })
  function draw(w, h, progress, immersed, waterVisible, clock) {
    const tag = [w, h, progress, immersed, waterVisible, clock].join('/')
    if (!dirty && tag === last) return
    last = tag
    dirty = false
    cam.aspect = w / h
    cam.fov = (2 * Math.atan((1.78 / 6.4) * Math.max(1, 1.04 / cam.aspect)) * 180) / Math.PI
    cam.updateProjectionMatrix()
    controls.update()
    cam.updateMatrixWorld()
    const f = s(progress, 0.04, 0.45),
      changed = progress >= 0.46,
      leave = s(progress, 0.46, 0.94)
    const gain = changed ? 1 : 0
    give.g.position.set(-0.86 - 0.12 * leave, -0.54 + 1.67 * leave, 0.055 * leave)
    tint(give, base, out, gain, gain)
    label(give.label, give.g, donor + (changed ? '²⁺' : ''))
    for (const [i, a] of get.entries()) {
      const x = n === 2 ? 0.56 + i * 0.48 : 0.77
      a.g.position.set(x + (1 - f) * (0.14 + i * 0.18), 1.23 + 0.18 * i - (1.34 + 0.18 * i) * f, 0.08)
      tint(a, ion, coat, gain, 1 - gain)
      // Ions belong to the liquid. A deposit stays when the strip is lifted.
      a.g.visible = immersed || changed
      a.label.hidden = !a.g.visible || i > 0
      label(a.label, a.g, (n === 2 ? '2 ' : '') + acceptor + (changed ? '' : n === 2 ? '⁺' : '²⁺'))
    }
    give.g.visible = !changed || immersed
    give.label.hidden = !give.g.visible
    const flow = s(progress, 0.29, 0.58)
    current.visible = burst.visible = immersed && progress > 0.29 && progress < 0.58
    burst.position.set(-0.88 + 1.65 * flow, -0.59 - 0.1 * Math.sin(flow * Math.PI), 0.57)
    front.intensity = current.visible ? 0.95 * Math.sin(flow * Math.PI) : 0
    front.position.copy(burst.position)
    front.position.z += 0.25
    give.body.material.emissiveIntensity = changed ? 1 : 3
    chargeTag.hidden = !current.visible
    label(chargeTag, current, '2 e⁻   →', -1.04)
    water.visible = immersed && waterVisible
    dust.visible = immersed
    dust.position.y = 0.07 * Math.sin(clock * 0.76)
    if (water.visible)
      for (const [i, [x, y, z, r]] of sites.entries()) {
        const d = r + 0.48 * Math.sin(r + clock * 0.63)
        for (let j = 0; j < 3; j++) {
          const a = d + (j === 1 ? -0.912 : 0.912)
          jitter.position.set(
            x + 0.086 * Math.cos(clock * 0.83 + r) + (j ? 0.104 * Math.sin(a) : 0),
            y + 0.11 * Math.sin(clock * 0.68 + r) + (j ? 0.104 * Math.cos(a) : 0),
            z,
          )
          jitter.scale.setScalar(j ? 0.047 : 0.075)
          jitter.updateMatrix()
          water.setMatrixAt(i * 3 + j, jitter.matrix)
        }
      }
    water.instanceMatrix.needsUpdate = water.visible
    renderer.render(scene, cam)
  }
  return {
    draw,
    reset,
    dispose() {
      canvas.ondblclick = null
      controls.dispose()
      const resources = new Set([glow])
      scene.traverse((o) => {
        if (o.isInstancedMesh) resources.add(o)
        if (o.geometry) resources.add(o.geometry)
        if (o.material) resources.add(o.material)
      })
      resources.forEach((r) => r.dispose())
    },
  }
}
