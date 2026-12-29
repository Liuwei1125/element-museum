import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { attach, mesh, metal, tube, tau } from './energy.js'
import { generatorSample, module156 } from '../micro/generator156-model.js'

const group = (g, ...a) => attach(g, new T.Group(), ...a)
const box = (g, m, w, h, d, r, ...a) => mesh(g, new RoundedBoxGeometry(w, h, d, 2, r), m, ...a)
const drum = (g, m, r, h, ...a) => mesh(g, new T.CylinderGeometry(r, r, h, 56), m, ...a)
const disc = (g, m, r, h, ...a) => {
  const o = drum(g, m, r, h, ...a)
  o.rotation.x = Math.PI / 2
  return o
}
const ring = (g, m, r, d, ...a) => mesh(g, new T.TorusGeometry(r, d, 10, 96), m, ...a)
function repeat(g, geometry, m, n, place) {
  const o = new T.InstancedMesh(geometry, m, n)
  const transform = new T.Object3D()
  for (let i = 0; i < n; i++) {
    place(transform, i)
    transform.updateMatrix()
    o.setMatrixAt(i, transform.matrix)
  }
  g.add(o)
  return o
}
function stamp(g, w, h, x, y, z, scale = 200) {
  if (typeof document === 'undefined') return () => {}
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * scale)
  canvas.height = Math.ceil(h * scale)
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
  const plane = mesh(g, new T.PlaneGeometry(w, h), m, x, y, z)
  plane.renderOrder = 4
  let imageKey
  return (key, paint) => {
    if (key === imageKey) return
    imageKey = key
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    paint(ctx, canvas.width, canvas.height)
    ctx.restore()
    map.needsUpdate = true
  }
}

// The moulded blades follow the three yellow vanes in Movie S1. The chord
// twists continuously, with a swept leading edge, a camber and a rounded tip.
function blade() {
  const vertices = [],
    uv = [],
    faces = []
  const rows = 48,
    sides = 20
  for (let i = 0; i <= rows; i++) {
    const u = i / rows
    const w = (0.047 + 0.127 * Math.pow(u, 0.72)) * Math.sqrt(1 - 0.998 * Math.pow(u, 4.9))
    const pitch = 0.69 - 0.46 * u
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides
      const p = Math.cos(a)
      const thick = (0.014 - 0.007 * u) * Math.sin(a) + w * (1 - p * p) * 0.143
      const x = 0.069 + 0.602 * u
      const y = 0.118 * u * u - 0.03 * u + Math.cos(pitch) * w * p - Math.sin(pitch) * thick
      const z = 0.055 * u * u + Math.sin(pitch) * w * p + Math.cos(pitch) * thick
      vertices.push(x, y, z)
      uv.push(u, 0.5 + 0.5 * p)
      if (i === rows) continue
      const k = i * sides + j,
        l = i * sides + ((j + 1) % sides)
      faces.push(k, l, k + sides, l, l + sides, k + sides)
    }
  }
  const end = rows * sides
  for (let j = 1; j < sides - 1; j++) faces.push(end, end + j, end + j + 1, 0, j + 1, j)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

function indicator(g, m) {
  const { graphite, alloy, copper, black, brass } = m
  // A rigid bearing and rear support. All rotating solids have one shaft.
  drum(g, graphite, 0.331, 0.074, 0, -0.86, -0.19)
  drum(g, alloy, 0.286, 0.031, 0, -0.813, -0.19)
  drum(g, black, 0.165, 0.12, 0, -0.75, -0.19)
  drum(g, alloy, 0.086, 0.617, 0, -0.458, -0.19)
  drum(g, brass, 0.113, 0.053, 0, -0.246, -0.19)
  disc(g, graphite, 0.219, 0.454, 0, 0, -0.195)
  disc(g, copper, 0.223, 0.167, 0, 0, -0.196)
  disc(g, brass, 0.189, 0.063, 0, 0, 0.052)
  disc(g, black, 0.143, 0.065, 0, 0, 0.095)
  disc(g, alloy, 0.041, 0.224, 0, 0, 0.177)
  for (const z of [-0.392, -0.298, -0.101, -0.027]) ring(g, alloy, 0.216, 0.012, 0, 0, z)
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3
    const spoke = group(g, 0, 0, -0.06)
    spoke.rotation.z = a
    box(spoke, graphite, 0.044, 0.562, 0.05, 0.016, 0, -0.468)
    box(spoke, alloy, 0.016, 0.505, 0.04, 0.007, 0, -0.465, 0.012)
    disc(spoke, graphite, 0.042, 0.238, 0, -0.742, 0.106)
    disc(spoke, brass, 0.028, 0.024, 0, -0.742, 0.22)
  }
  ring(g, graphite, 0.74, 0.033, 0, 0, -0.056)
  ring(g, alloy, 0.739, 0.019, 0, 0, 0.144)
  ring(g, brass, 0.738, 0.006, 0, 0, 0.166)
  const wheel = group(g, 0, 0, 0.231)
  wheel.name = 'Te · rotor'
  const amber = new T.MeshPhysicalMaterial({
    color: 0xffb109,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.19,
  })
  const geometry = blade()
  const paintBlades = (parent, coat) =>
    repeat(parent, geometry, coat, 3, (o, i) => {
      o.rotation.z = (i * tau) / 3
    })
  paintBlades(wheel, amber)
  // A short, phase-local exposure. Only the swept vanes are blurred.
  const trails = []
  for (let i = 1; i <= 5; i++) {
    const coat = new T.MeshBasicMaterial({ color: 0xffb62c, transparent: true, depthWrite: false })
    const o = paintBlades(wheel, coat)
    trails.push({ i, o })
  }
  disc(wheel, amber, 0.153, 0.076)
  disc(wheel, graphite, 0.131, 0.04, 0, 0, 0.055)
  disc(wheel, brass, 0.094, 0.031, 0, 0, 0.085)
  ring(wheel, alloy, 0.102, 0.009, 0, 0, 0.076)
  disc(wheel, black, 0.044, 0.022, 0, 0, 0.104)
  disc(wheel, alloy, 0.024, 0.015, 0, 0, 0.116)
  const slot = box(wheel, black, 0.033, 0.006, 0.006, 0.002, 0, 0, 0.124)
  slot.rotation.z = 0.614
  // An asymmetric enamel dot makes direction apparent at low frame rates.
  disc(wheel, new T.MeshBasicMaterial({ color: 0xfff8e1 }), 0.021, 0.012, 0.108, 0, 0.078)
  return (f) => {
    wheel.rotation.z = f.angle
    const v = Math.abs(f.spin)
    for (const { i, o } of trails) {
      o.visible = v > 0.025
      o.rotation.z = -f.spin * i * 0.062
      o.material.opacity = v * 0.166 * (1 - i / 6)
    }
  }
}

// A leg array between insulating ceramic sheets. Alternate the Cu bridges:
// each n/p pair shares A, adjacent couples link in series on B. The two
// free ends are both on B. The number of visible legs is schematic.
function stack(g, m) {
  const { alloy, graphite, porcelain, copper, black, brass } = m
  const n = metal(0x475260, 0.26, 0.61),
    p = metal(0x605247, 0.27, 0.58)
  // The four columns snake back and forth through five rows. Every
  // alternate row flips the legs, so neither end of the chain floats.
  for (const k of [-1, 1]) {
    repeat(g, new T.BoxGeometry(0.094, 0.24, 0.102), k < 0 ? n : p, 20, (o, i) => {
      const row = Math.floor(i / 4)
      o.position.set(((i % 4) - 1.5) * 0.232 + 0.058 * k * (row % 2 ? -1 : 1), 0, (row - 2) * 0.132)
    }).name = k < 0 ? 'Te · n' : 'Te · p'
    box(g, porcelain, 1.058, 0.064, 0.812, 0.014, 0, k * 0.175)
  }
  repeat(g, new T.BoxGeometry(0.218, 0.024, 0.109), copper, 20, (o, i) => {
    o.position.set(((i % 4) - 1.5) * 0.232, 0.132, (Math.floor(i / 4) - 2) * 0.132)
  }).name = 'Te · bridge A'
  repeat(g, new T.BoxGeometry(0.1, 0.024, 0.24), copper, 16, (o, i) => {
    const col = i % 4,
      gap = Math.floor(i / 4)
    o.position.set((col - 1.5) * 0.232 + 0.058 * ((col + gap) % 2 ? 1 : -1), -0.132, (gap - 1.5) * 0.132)
  }).name = 'Te · bridge B'
  repeat(g, new T.BoxGeometry(0.218, 0.024, 0.109), copper, 3, (o, i) => {
    o.position.set((i - 1) * 0.232, -0.132, i === 1 ? 0.264 : -0.264)
  }).name = 'Te · bridge turn'
  for (const side of [-1, 1]) {
    box(g, copper, 0.107, 0.024, 0.272, 0.007, side * 0.406, -0.132, 0.345)
    box(g, copper, 0.11, 0.067, 0.104, 0.015, side * 0.406, -0.105, 0.423)
    disc(g, brass, 0.043, 0.057, side * 0.406, -0.105, 0.476)
    disc(g, black, 0.034, 0.044, side * 0.406, -0.105, 0.505)
    // Insulated flanking posts support a controlled-temperature sandwich.
    drum(g, black, 0.046, 1.36, side * 0.544, 0, -0.313)
    for (const sign of [-1, 1]) {
      drum(g, alloy, 0.063, 0.055, side * 0.544, sign * 0.652, -0.313)
      drum(g, graphite, 0.063, 0.056, side * 0.544, sign * 0.346, -0.313)
    }
  }
  // Separate the modelled circuit from the driven fan indicator.
  const faces = [-1, 1].map((k) => {
    const face = group(g, 0, k * 0.306)
    const label = k === 1 ? 'A' : 'B'
    const emitter = metal(0x27313a, 0.26, 0.26, { emissive: 0x8a9eb9 })
    const spreader = metal(0xe8a06b, 0.217, 0.84)
    const sink = metal(0xa1afc1, 0.252, 0.87)
    face.name = 'Te · ' + label
    box(face, spreader, 1.154, 0.196, 0.865, 0.026).name = 'Te · spreader ' + label
    box(face, copper, 1.124, 0.022, 0.852, 0.006, 0, -k * 0.087)
    box(face, graphite, 1.168, 0.046, 0.843, 0.008, 0, k * 0.119)
    box(face, emitter, 1.139, 0.024, 0.867, 0.006, 0, k * 0.1)
    repeat(face, new RoundedBoxGeometry(0.043, 0.278, 0.808, 1, 0.006), sink, 13, (o, i) => {
      o.position.set((i - 6) * 0.09, k * 0.276, 0)
    })
    // Shadow on the slotted heat sink falls into its root.
    sink.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 vTeFin;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTeFin=position;')
      shader.fragmentShader =
        'varying vec3 vTeFin;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight *= .46+.54*smoothstep(-.155,.15,vTeFin.y * ' +
            k.toFixed(1) +
            ');\n#include <opaque_fragment>',
        )
    }
    sink.customProgramCacheKey = () => 'Te-fin-' + k
    box(face, black, 0.83, 0.159, 0.028, 0.015, 0, 0, 0.435)
    const display = stamp(face, 0.81, 0.149, 0, 0, 0.45, 400)
    for (const j of [-1, 1]) {
      disc(face, graphite, 0.04, 0.021, 0.496 * j, 0, 0.442)
      disc(face, alloy, 0.027, 0.015, 0.496 * j, 0, 0.457)
      box(face, black, 0.042, 0.009, 0.006, 0.002, 0.496 * j, 0, 0.466).rotation.z = 0.81 * k * j
    }
    const warm = new T.Color(0xff420c),
      cool = new T.Color(0x098bff),
      passive = new T.Color(0x87a2b5)
    const light = attach(face, new T.PointLight(0xffffff, 0, 1.35), 0, k * 0.12, 0.561)
    return (f) => {
      const a = Math.min(1, Math.abs(f.delta) / 95)
      const hot = f.delta * k > 0
      const hue = hot ? warm : cool
      const tone = hot ? '#ffaf6b' : '#74dbff'
      emitter.emissive.copy(passive).lerp(hue, a)
      emitter.emissiveIntensity = 0.16 + 3.12 * a
      spreader.emissive.copy(hue)
      spreader.emissiveIntensity = 0.122 * a
      sink.emissive.copy(hue)
      sink.emissiveIntensity = 0.152 * a
      light.color.copy(hue)
      light.intensity = 0.115 * a
      const temp = (k > 0 ? f.ta : f.tb).toFixed(0)
      display(temp + ':' + (a > 0.005 ? hot : 'off'), (ctx, w, h) => {
        ctx.font = 'bold ' + h * 0.86 + 'px monospace'
        ctx.fillStyle = '#eff6fe'
        ctx.fillText(label, w * 0.101, h * 0.55)
        ctx.fillStyle = a > 0.005 ? tone : '#dce5ef'
        ctx.fillText(temp + '°C', w * 0.587, h * 0.55, w * 0.687)
      })
    }
  })
  return (f) => faces.forEach((update) => update(f))
}

function base(g, m) {
  const { alloy, brass, black, graphite } = m
  box(g, black, 2.98, 0.387, 1.249, 0.066, 0, -0.975)
  const panel = graphite.clone()
  panel.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vTeBase;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTeBase=position;')
    shader.fragmentShader =
      'varying vec3 vTeBase;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  vec2 p=vTeBase.xz;
  float shade=.64*exp(-8.*max(length(p-vec2(.705,-.19))-.29,0.));
  shade+=.68*exp(-11.*length(max(abs(p-vec2(-.793,-.025))-vec2(.51,.407),0.)));
  outgoingLight*=1.-smoothstep(.081,.114,vTeBase.y)*min(.96,shade);
  #include <opaque_fragment>`,
      )
  }
  box(g, panel, 3.012, 0.258, 1.259, 0.054, 0, -0.828)
  box(g, brass, 2.995, 0.02, 1.25, 0.01, 0, -0.957)
  for (const k of [-1, 1]) {
    for (const z of [-0.472, 0.472]) {
      drum(g, black, 0.092, 0.057, 1.243 * k, -1.175, z)
      drum(g, alloy, 0.042, 0.009, 1.39 * k, -0.696, z)
      mesh(g, new T.CylinderGeometry(0.019, 0.019, 0.012, 6), black, 1.39 * k, -0.693, z)
    }
  }
  // Recessed display reads actual terminal voltage and delivered power,
  // unaffected by the animated fan exposure or the tilt of the instrument.
  box(g, graphite, 2.358, 0.321, 0.081, 0.031, -0.207, -0.944, 0.623)
  box(g, black, 2.314, 0.278, 0.059, 0.024, -0.207, -0.944, 0.648)
  const screen = stamp(g, 2.275, 0.236, -0.211, -0.943, 0.679, 310)
  const dial = group(g, 1.226, -0.943, 0.63)
  dial.name = 'Te · control'
  disc(dial, black, 0.197, 0.071)
  disc(dial, alloy, 0.169, 0.121, 0, 0, 0.044)
  disc(dial, graphite, 0.144, 0.044, 0, 0, 0.102)
  ring(dial, brass, 0.126, 0.007, 0, 0, 0.122)
  repeat(dial, new T.BoxGeometry(0.009, 0.021, 0.071), graphite, 42, (o, i) => {
    const a = (tau * i) / 42
    o.rotation.z = -a
    o.position.set(0.166 * Math.sin(a), 0.166 * Math.cos(a), 0.054)
  })
  box(dial, new T.MeshBasicMaterial({ color: 0xfdebd9 }), 0.024, 0.076, 0.004, 0.002, 0, 0.077, 0.126)
  function paint(u) {
    dial.rotation.z = 1.91 - u * 3.82
  }
  return {
    handle: { object: dial, paint, reset: () => paint(0) },
    update(f) {
      paint(Math.abs(f.delta) / module156.maxDelta)
      const volts =
        (Math.abs(f.voltage) < 0.005 ? '0.00' : (f.voltage > 0 ? '+' : '') + f.voltage.toFixed(2)) + ' V'
      const power = f.power.toFixed(2) + ' W'
      const direction = f.spin > 0 ? '↺' : f.spin < 0 ? '↻' : '•'
      screen(volts + power + direction, (ctx, w, h) => {
        ctx.fillStyle = '#08121e'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#596778'
        ctx.fillRect(w * 0.49, 5, 2, h - 10)
        ctx.font = 'bold ' + 0.84 * h + 'px ui-monospace,monospace'
        ctx.fillStyle = '#94f9e8'
        ctx.fillText(volts, w * 0.247, h * 0.56, w * 0.46)
        ctx.fillStyle = '#ffdb8f'
        ctx.fillText(power, w * 0.693, h * 0.56, w * 0.334)
        ctx.font = 'bold ' + h * 0.93 + 'px system-ui'
        ctx.fillStyle = '#c1d4e7'
        ctx.fillText(direction, w * 0.924, h * 0.527)
      })
    },
  }
}

export function generatorInstrument() {
  const root = new T.Group()
  const m = {
    alloy: metal(0xc3cfe0, 0.19, 0.86),
    graphite: metal(0x304054, 0.266, 0.68),
    brass: metal(0xe4ae65, 0.24, 0.86),
    copper: metal(0xe19767, 0.18, 0.88),
    black: metal(0x111722, 0.357, 0.28),
    porcelain: metal(0xf7f4df, 0.251, 0.08),
  }
  const panel = base(root, m)
  const cx = -0.789,
    cy = 0.145
  const module = stack(group(root, cx, cy, -0.025), m)
  const wheel = indicator(group(root, 0.706, 0.197, 0), m)
  for (const k of [-1, 1]) {
    // The electrodes connect to the load beneath the instrument panel.
    const terminal = cx + k * 0.406
    const post = terminal + 0.24
    const cable = metal(k > 0 ? 0xcd3020 : 0x243962, 0.361, 0.06)
    tube(
      root,
      cable,
      [
        [terminal, 0.04, 0.461],
        [terminal, 0.038, 0.551],
        [terminal + 0.009, -0.087, 0.588],
        [terminal + 0.048, -0.357, 0.59],
        [terminal + 0.129, -0.48, 0.585],
        [post - 0.013, -0.512, 0.517],
        [post, -0.617, 0.431],
      ],
      0.027,
      61,
    )
    drum(root, m.black, 0.078, 0.071, post, -0.671, 0.431)
    drum(root, m.brass, 0.058, 0.063, post, -0.614, 0.431)
    drum(root, cable, 0.041, 0.036, post, -0.574, 0.431)
    box(root, m.graphite, 0.115, 0.171, 0.776, 0.016, cx + 0.451 * k, -0.624, -0.025)
    tube(
      root,
      cable,
      [
        [0.704 + k * 0.11, 0.2, -0.409],
        [0.704 + k * 0.189, 0.164, -0.509],
        [0.704 + k * 0.245, -0.04, -0.57],
        [0.704 + k * 0.239, -0.488, -0.523],
        [0.704 + k * 0.17, -0.696, -0.412],
      ],
      0.018,
    )
  }
  root.rotation.set(0.134, -0.102, 0)
  root.position.y = 0.105
  const defaults = { a: 130, b: 30, load: 1, mode: 'all', selected: 0, speed: 1, seed: 0 }
  const settings = { ...defaults }
  function setThermal(input = {}) {
    for (const k in defaults) settings[k] = input[k] ?? defaults[k]
  }
  let q = 0
  function seek(t) {
    const f = generatorSample({ ...settings, t })
    q = f.t
    module(f)
    wheel(f)
    panel.update(f)
  }
  seek(0)
  return {
    root,
    handle: panel.handle,
    seek,
    setThermal,
    labOptions: () => ({ thermal: { q, settings: { ...settings } } }),
    configureLab: ({ thermal } = {}) => setThermal(thermal?.settings),
    resetLab: () => setThermal(),
  }
}
