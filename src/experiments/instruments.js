import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { operationsByZ } from './operations.js'
import { igniter } from './ignition.js'
import { s, mesh, v, attach, metal, glass, tube, lathe, emit, tau, glare, pulse } from './energy.js'

// The plunger or dial has its own bearing. Register the moving part, not the
// support, so the same local coordinate stays attached after camera rotation.
function consolePart(group, op, color) {
  const dial = op.method === 'dial',
    reverse = op.guide.includes('向左')
  const shell = attach(group, new T.Group(), 1.075, -0.743, 0.225)
  shell.rotation.set(0.216, -0.217, -0.023)
  const ink = metal(0x18232f, 0.33, 0.51),
    al = metal(0xbec6cc, 0.247, 0.85),
    grip = metal(0x344251, 0.42, 0.42)
  const cyl = (g, m, r, h, z) => {
    const n = mesh(g, new T.CylinderGeometry(r, r, h, 60), m, 0, 0, z)
    n.rotation.x = Math.PI / 2
    return n
  }
  mesh(shell, new RoundedBoxGeometry(0.61, 0.6, 0.185, 4, 0.073), ink)
  mesh(shell, new RoundedBoxGeometry(0.572, 0.556, 0.071, 5, 0.061), grip, 0, 0, 0.079)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const screw = cyl(shell, al, 0.018, 0.009, 0.118)
      screw.position.set(i * 0.226, j * 0.211, 0.119)
      mesh(shell, new T.BoxGeometry(0.025, 0.004, 0.003), ink, i * 0.226, j * 0.211, 0.124).rotation.z =
        j * 0.94
    }
  cyl(shell, ink, 0.219, 0.02, 0.119)
  const object = attach(shell, new T.Group(), 0, 0, 0.135)
  const enamel = metal(color, 0.26, 0.46, { emissive: color, emissiveIntensity: 0.056 })
  const led = mesh(shell, new T.TorusGeometry(0.176, 0.009, 7, 80), enamel, 0, 0, 0.154)
  const halo = glare(shell, color, 0.84, 0.18, 0, 0, 0.213)
  if (dial) {
    for (let i = -12; i <= 12; i++) {
      const a = i * 0.193,
        r = 0.206
      const mark = mesh(
        shell,
        new T.BoxGeometry(i % 3 === 0 ? 0.009 : 0.004, i % 3 === 0 ? 0.041 : 0.023, 0.008),
        al,
        r * Math.sin(a),
        r * Math.cos(a),
        0.136,
      )
      mark.rotation.z = -a
    }
    cyl(object, ink, 0.156, 0.173, 0.055)
    cyl(object, al, 0.149, 0.027, 0.133)
    cyl(object, grip, 0.125, 0.014, 0.155)
    const rib = new T.InstancedMesh(new T.BoxGeometry(0.009, 0.018, 0.121), grip, 56)
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * tau
      rib.setMatrixAt(
        i,
        new T.Matrix4().makeRotationZ(-a).setPosition(0.158 * Math.sin(a), 0.158 * Math.cos(a), 0.062),
      )
    }
    object.add(rib)
    mesh(object, new T.BoxGeometry(0.019, 0.117, 0.009), enamel, 0, 0.088, 0.168)
  } else {
    cyl(object, al, 0.157, 0.068, 0.028)
    cyl(object, ink, 0.137, 0.074, 0.058)
    cyl(object, enamel, 0.13, 0.024, 0.087)
    const face = metal(0x141a27, 0.4, 0.25)
    mesh(object, new T.TorusGeometry(0.062, 0.009, 6, 44, 5.117), face, 0, 0, 0.104).rotation.z = 2.154
    mesh(object, new RoundedBoxGeometry(0.019, 0.089, 0.007, 2, 0.003), face, 0, 0.045, 0.105)
  }
  const paint = (n) => {
    if (dial) object.rotation.z = (reverse ? -1 : 1) * (2.27 - 4.54 * n)
    else object.position.z = 0.135 - 0.042 * n
    enamel.emissiveIntensity = 0.19 + 0.53 * n
    halo(n * 0.19)
  }
  const reset = () => {
    shell.visible = true
    paint(0)
    shell.scale.setScalar(1)
  }
  reset()
  return {
    object,
    reset,
    paint,
    reverse,
    seek(p) {
      if (p === 0) return reset()
      paint(dial ? 1 : 1 - s(p, 0.028, 0.075))
      shell.scale.setScalar(Math.max(0.001, 1 - s(p, 0.078, 0.142)))
      shell.visible = p < 0.142
    },
  }
}

function pipette(group, op, color) {
  const tool = attach(group, new T.Group()),
    object = attach(tool, new T.Group()),
    barrel = attach(object, new T.Group())
  const start = v(-1.06, 0.257, 0.15),
    target = v(op.x, op.y, 0)
  barrel.rotation.z = 0.63
  const tip = lathe(barrel, glass(0xdef2ff, 0.36), [
    [0.019, 0],
    [0.028, 0.041],
    [0.054, 0.23],
    [0.055, 0.615],
    [0.07, 0.646],
    [0.066, 0.661],
    [0.05, 0.684],
  ])
  const liquid = metal(color, 0.14, 0.045, { emissive: color, emissiveIntensity: 0.14 })
  const fluid = lathe(barrel, liquid, [
    [0, 0],
    [0.013, 0],
    [0.047, 0.234],
    [0.046, 0.36],
    [0, 0.365],
  ])
  const top = metal(0x202b3c, 0.41, 0.23)
  lathe(barrel, top, [
    [0.049, 0.622],
    [0.092, 0.649],
    [0.098, 0.669],
    [0.091, 0.711],
    [0.108, 0.813],
    [0.085, 0.879],
    [0.048, 0.91],
    [0, 0.917],
  ])
  for (const y of [0.626, 0.653])
    mesh(barrel, new T.TorusGeometry(0.071, 0.008, 8, 42), metal(0xb0bdce), 0, y).rotation.x = Math.PI / 2
  for (let j = 0; j < 9; j++)
    mesh(barrel, new T.BoxGeometry(j % 4 ? 0.052 : 0.088, 0.006, 0.006), top, 0, 0.29 + 0.035 * j, 0.055)
  const drop = mesh(tool, new T.SphereGeometry(0.041, 26, 16), liquid)
  let from = start.clone()
  function move(point) {
    object.position.copy(point)
    drop.position.copy(object.position)
    drop.position.y -= 0.037
  }
  function reset() {
    from.copy(start)
    object.visible = drop.visible = true
    barrel.rotation.z = 0.63
    fluid.scale.y = 1
    drop.scale.set(1, 1.1, 1)
    move(start)
  }
  reset()
  return {
    object,
    target,
    radius: op.r,
    move,
    reset,
    drop(point) {
      from.copy(point)
    },
    seek(p) {
      if (p === 0) {
        object.visible = drop.visible = true
        barrel.rotation.z = 0.63
        fluid.scale.y = 1
        drop.scale.set(1, 1.1, 1)
        move(from)
        return
      }
      const k = s(p, 0, 0.043),
        w = s(p, 0.116, 0.196),
        fall = s(p, 0.04, 0.098)
      object.visible = w < 0.999
      object.position.copy(from).lerp(target, k)
      object.position.x -= 1.85 * w
      object.position.y += 0.64 * w
      barrel.rotation.z = 0.63 - 0.28 * k + 0.44 * w
      drop.visible = p < (op === operationsByZ[51] ? 0.063 : 0.1)
      drop.position.copy(object.position)
      drop.position.y -= 0.036 + fall * 0.91
      drop.scale.set(0.92, 1.33 + Math.sin(fall * Math.PI) * 0.83, 0.92)
      fluid.scale.y = 1 - 0.39 * fall
    },
  }
}

function cursor(g, op, color) {
  const sweep = op.method === 'sweep'
  const marker = attach(g, new T.Group(), op.x, op.y, 0.12)
  if (!sweep) return { object: marker }
  const lens = metal(0xbcc8d7, 0.218, 0.81)
  const slider = attach(g, new T.Group(), op.x, op.y, 0.9)
  mesh(slider, new RoundedBoxGeometry(0.254, 0.084, 0.092, 4, 0.028), lens, 0, -0.384, 0.024)
  const beam = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tone: { value: new T.Color(color) }, guidance: { value: 0.31 } },
    vertexShader:
      'varying vec2 f; void main(){f=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform vec3 tone;uniform float guidance;varying vec2 f;void main(){float r=abs(f.x-.5);gl_FragColor=vec4(tone,guidance*(exp(-r*19.)+exp(-r*126.))*smoothstep(.0,.09,f.y)*(1.-smoothstep(.6,1.,f.y)));}',
  })
  mesh(slider, new T.PlaneGeometry(0.884, 1.09), beam, 0, 0.084, 0)
  const reset = () => {
    beam.uniforms.guidance.value = 0.31
    slider.visible = true
    slider.position.set(op.x, op.y, 0.9)
  }
  return {
    object: slider,
    reset,
    paint(u) {
      slider.position.x = op.x * (1 - 2 * u)
    },
    seek(p) {
      if (p === 0) return reset()
      if (p > 0) {
        beam.uniforms.guidance.value = 0.24 * (1 - s(p, 0.043, 0.159))
        slider.visible = p < 0.193
        slider.position.x = op.x * (1 - 2 * s(p, 0, 0.51))
        slider.position.y = op.y - 2.33 * s(p, 0.119, 0.193)
      }
    },
  }
}

export function outfit(m, z, color) {
  const op = operationsByZ[z]
  const rig = new T.Group()
  const group = m.root
  rig.add(group)
  m.root = rig
  const native = m.handle
  const h =
    native ||
    (op.method === 'fire'
      ? igniter(rig, [op.x, op.y, 0.037], op.r)
      : op.method === 'dial' || op.method === 'switch'
        ? consolePart(rig, op, color)
        : op.method === 'pipette'
          ? pipette(rig, op, color)
          : cursor(rig, op, color))
  const show = m.seek.bind(m)
  m.seek = (p) => {
    m.phase = p
    show(p)
    if (!native) h.seek?.(p)
  }
  m.hand = { spec: op, part: h, space: native ? group : rig, object: h.object, z }
  return m
}
