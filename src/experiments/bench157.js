import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { attach, metal, mesh, tube, tau, lathe, hoop, glass } from './energy.js'
import { inductionFrame, defaults157 } from '../micro/induction157-model.js'

const group = (g, ...a) => attach(g, new T.Group(), ...a)
const box = (g, m, w, h, d, r, ...a) => mesh(g, new RoundedBoxGeometry(w, h, d, 2, r), m, ...a)
const drum = (g, m, r, h, ...a) => mesh(g, new T.CylinderGeometry(r, r, h, 64), m, ...a)
const disc = (g, m, r, h, ...a) => {
  const o = drum(g, m, r, h, ...a)
  o.rotation.x = Math.PI / 2
  return o
}
function instances(g, geo, m, n, fill) {
  const obj = new T.InstancedMesh(geo, m, n),
    tmp = new T.Object3D()
  for (let i = 0; i < n; i++) {
    fill(tmp, i)
    tmp.updateMatrix()
    obj.setMatrixAt(i, tmp.matrix)
  }
  g.add(obj)
  return obj
}

// A lathe with optional through-cut and real flat end faces. No bridging
// triangle, engraved line or rounded lip spans the electrical interruption.
function profile(g, m, points, cut = 0, angle = 0, y = 0) {
  const start = angle + cut / 2
  const curve = points.map(([x, y]) => new T.Vector2(x, y))
  const body = mesh(g, new T.LatheGeometry([...curve, curve[0]], 96, start, tau - cut), m, 0, y)
  if (cut) {
    const ends = new T.ShapeGeometry(new T.Shape(curve))
    ends.rotateY(-Math.PI / 2)
    for (const sign of [-1, 1]) {
      const face = mesh(body, ends, m)
      face.rotation.y = angle + (sign * cut) / 2
    }
  }
  return body
}

function coating(m, fragment, uniforms = {}) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.vertexShader =
      'varying vec3 localBench;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localBench=position;')
    sh.fragmentShader =
      'varying vec3 localBench;\n' +
      Object.keys(uniforms)
        .map((k) => 'uniform float ' + k + ';\n')
        .join('') +
      sh.fragmentShader.replace('#include <opaque_fragment>', fragment + '\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => fragment
  return m
}

function materials() {
  return {
    steel: metal(0xbdcedb, 0.178, 0.87),
    brass: metal(0xedb764, 0.22, 0.83),
    enamel: metal(0x263852, 0.28, 0.55),
    graphite: metal(0x0b1422, 0.39, 0.29),
    polymer: metal(0x080910, 0.48, 0.08),
    ivory: metal(0xf0eddb, 0.282, 0.19),
  }
}

function print(g, w, h, x, y, z, density = 300) {
  if (typeof document === 'undefined') return () => {}
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * density)
  canvas.height = Math.ceil(h * density)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const paint = canvas.getContext('2d')
  const surface = mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
    x,
    y,
    z,
  )
  surface.renderOrder = 6
  let old
  return (key, draw) => {
    if (key === old) return
    old = key
    paint.save()
    paint.clearRect(0, 0, canvas.width, canvas.height)
    paint.textBaseline = 'middle'
    paint.textAlign = 'center'
    draw(paint, canvas.width, canvas.height)
    paint.restore()
    texture.needsUpdate = true
  }
}

// The instrument has a recessed dark display, two channels and, on the
// jumping ring, the same spring-loaded switch used by the full-screen lab.
function base(g, m, nd) {
  const w = nd ? 2.57 : 2.44
  const { steel, brass, enamel, polymer, graphite } = m
  const shell = coating(
    enamel.clone(),
    nd
      ? `vec2 a=vec2(abs(localBench.x)-.657,localBench.z);
 outgoingLight*=1.-.86*smoothstep(.05,.12,localBench.y)*exp(-16.*max(0.,length(a)-.4));`
      : `vec2 a=localBench.xz-vec2(-.195,0.);
 outgoingLight*=1.-.9*smoothstep(.05,.12,localBench.y)*exp(-17.*max(0.,length(a)-.551));`,
  )
  box(g, polymer, w - 0.08, 0.295, 1.15, 0.051, 0, -1.079)
  box(g, brass, w - 0.037, 0.021, 1.17, 0.009, 0, -1.088)
  box(g, shell, w, 0.316, 1.19, 0.058, 0, -0.929)
  for (const k of [-1, 1])
    for (const l of [-1, 1]) {
      drum(g, graphite, 0.104, 0.07, k * (w / 2 - 0.211), -1.24, l * 0.424)
      drum(g, steel, 0.044, 0.011, k * (w / 2 - 0.104), -0.772, l * 0.49)
      mesh(g, new T.CylinderGeometry(0.023, 0.023, 0.012, 6), graphite, k * (w / 2 - 0.104), -0.768, l * 0.49)
    }
  const x = nd ? 0 : -0.24,
    span = nd ? 2.367 : 1.79
  box(g, graphite, span, 0.344, 0.053, 0.024, x, -0.998, 0.6)
  box(g, polymer, span - 0.055, 0.296, 0.042, 0.018, x, -0.998, 0.621)
  const screen = print(g, span - 0.09, 0.25, x, -0.998, 0.644)
  const read = (first, second) => {
    screen(first + '/' + second, (ctx, w, h) => {
      ctx.fillStyle = '#07121f'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#496278'
      ctx.fillRect(w * 0.5, h * 0.08, 2, h * 0.84)
      for (const [i, number] of [first, second].entries()) {
        const x = w * (0.25 + 0.5 * i)
        ctx.fillStyle = i ? '#ffb573' : '#92f1fa'
        ctx.shadowColor = ctx.fillStyle
        ctx.shadowBlur = 4
        ctx.font = 'bold ' + 0.68 * h + 'px ui-monospace,monospace'
        ctx.fillText(number, x, h * 0.53, w * 0.455)
      }
    })
  }
  if (nd) return { read }
  const b = group(g, 0.894, -0.985, 0.609)
  disc(b, polymer, 0.201, 0.068)
  disc(b, steel, 0.175, 0.109, 0, 0, 0.01)
  disc(b, graphite, 0.156, 0.109, 0, 0, 0.03)
  const light = metal(0x4f7e92, 0.2, 0.28, { emissive: 0x56eaff })
  mesh(b, new T.TorusGeometry(0.141, 0.009, 10, 64), light, 0, 0, 0.086)
  const object = group(b, 0, 0, 0.097)
  object.name = 'Al · switch'
  disc(object, enamel, 0.125, 0.083)
  const drop = mesh(object, new T.TorusGeometry(0.06, 0.01, 8, 56, 5.19), light, 0, 0, 0.043)
  drop.rotation.z = 2.12
  box(object, light, 0.019, 0.077, 0.018, 0.008, 0, 0.049, 0.043)
  const paint = (u) => {
    object.position.z = 0.097 - 0.038 * u
    light.emissiveIntensity = 0.28 + u * 2.4
  }
  return { read, handle: { object, paint, reset: () => paint(0) } }
}

// A physical scale plus a travelling index. The displayed z is the centre
// coordinate, so zero aligns with the lower edge of the copper tube.
function rule(g, m, x, base, step, marks, nd) {
  const h = step * marks,
    mid = base + h / 2
  const stick = group(g, x, mid, nd ? 0.069 : -0.064)
  box(stick, m.graphite, 0.239, h + 0.118, 0.111, 0.021)
  box(stick, m.enamel, 0.203, h + 0.098, 0.125, 0.018)
  const text = print(stick, 0.188, h + 0.092, 0, 0, 0.063, 450)
  text(0, (ctx, w, H) => {
    ctx.fillStyle = '#101b2d'
    ctx.fillRect(0, 0, w, H)
    const top = (0.046 / (h + 0.092)) * H,
      div = (H - 2 * top) / marks
    ctx.font = 'bold ' + 0.3 * w + 'px ui-monospace,monospace'
    for (let i = 0; i <= marks; i++) {
      const y = H - top - div * i
      const major = i % 5 === 0
      ctx.fillStyle = major ? '#efe8ca' : '#8fa7c1'
      const len = major ? 0.178 : 0.105
      for (const dir of [0, 1]) ctx.fillRect(dir * w * (1 - len), y - 1, w * len, major ? 3 : 2)
      if (major) ctx.fillText(i * 10, w / 2, y + 1, w * 0.61)
    }
  })
  const leg = base + (nd ? 0 : -0.008)
  box(g, m.enamel, 0.182, leg + 0.8, 0.083, 0.012, x, (leg - 0.8) / 2, nd ? 0.069 : -0.064)
  const marker = (sign, color) => {
    const shape = new T.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(0.102 * sign, 0.043)
    shape.lineTo(0.102 * sign, -0.043)
    shape.closePath()
    const pin = mesh(
      g,
      new T.ShapeGeometry(shape),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
      x + sign * 0.091,
      0,
      nd ? 0.143 : 0.01,
    )
    return (y) => (pin.position.y = y)
  }
  return { left: marker(-1, 0x86f6ff), right: nd ? marker(1, 0xffbe77) : null }
}

function stage(root, id, handle, draw) {
  root.scale.setScalar(0.86)
  let settings,
    q = 0
  function setInduction(input = {}) {
    const { t, pin, ...rest } = input
    settings = { ...defaults157(id), ...rest }
    delete settings.t
    delete settings.pin
  }
  function seek(t) {
    const f = inductionFrame(id, { ...settings, t }, false)
    q = f.t
    draw(f)
  }
  setInduction()
  seek(0)
  return {
    root,
    handle,
    seek,
    setInduction,
    labOptions: () => ({ induction: { q, settings: { ...settings } } }),
    configureLab: ({ induction } = {}) => setInduction(induction?.settings),
    resetLab: () => setInduction(),
  }
}

const ndScale = 4.89,
  origin = -0.586 + ndScale * 0.023,
  ndY = (z) => origin + ndScale * z
function magnet(g, m, tag) {
  const bob = group(g)
  bob.name = 'Nd · ' + tag
  const finish = coating(
    m.steel.clone(),
    `
 float band=smoothstep(0.,.3,abs(localBench.y)*4.);
 outgoingLight*=.74+.3*band;`,
  )
  lathe(bob, finish, [
    [0, -0.094],
    [0.192, -0.094],
    [0.206, -0.09],
    [0.21, -0.083],
    [0.21, 0.083],
    [0.206, 0.09],
    [0.192, 0.094],
    [0, 0.094],
  ])
  for (const sign of [-1, 1]) {
    const ink = metal(sign > 0 ? 0xee3f24 : 0x1772ea, 0.24, 0.3, {
      emissive: sign > 0 ? 0xff2503 : 0x0b65ff,
      emissiveIntensity: 0.27,
    })
    drum(bob, ink, 0.2108, 0.034, 0, 0.061 * sign)
    drum(bob, ink, 0.174, 0.003, 0, 0.094 * sign)
    hoop(bob, m.steel, 0.196, 0.002, sign * 0.094)
    const pole = group(bob, 0, sign * 0.096)
    pole.rotation.x = (-sign * Math.PI) / 2
    print(
      pole,
      0.173,
      0.14,
      0,
      0,
      0,
      640,
    )(0, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold ' + h + 'px sans-serif'
      ctx.fillText(sign > 0 ? 'N' : 'S', w / 2, h * 0.542)
    })
  }
  return bob
}
function pipePair(g, m, cu) {
  const h = 0.3 * ndScale
  const tube = group(g, 0, origin + h / 2)
  const clear = glass(0x9acafa, 0.113)
  coating(
    clear,
    `
  float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.61);
  diffuseColor.a=clamp(.054+edge*.73,.05,.82);
  outgoingLight+=vec3(.34,.64,.94)*edge;`,
  )
  const half = h / 2,
    r = 0.313
  const path = [
    [0.246, -half],
    [r - 0.009, -half],
    [r, -half + 0.011],
    [r, half - 0.011],
    [r - 0.009, half],
    [0.246, half],
    [0.238, half - 0.009],
    [0.238, -half + 0.009],
  ]
  const shadow = { value: 0 }
  const inner = coating(
    metal(0xe58048, 0.147, 0.805, { side: T.DoubleSide }),
    `
   float inside=1.-smoothstep(.239,.249,length(localBench.xz));
   float occlusion=exp(-18.*max(abs(localBench.y-magnetHeight)-.08,0.));
   float lip=smoothstep(.611,.728,abs(localBench.y));
   outgoingLight*=mix(1.,(.38+.45*lip)*(1.-.63*occlusion),inside);
   outgoingLight+=vec3(.29,.081,.017)*inside*(.13+.25*lip);
   float rim=exp(-26.*abs(abs(localBench.y-magnetHeight)-.115));
   outgoingLight+=rim*inside*vec3(.165,.081,.04);
  `,
    { magnetHeight: shadow },
  )
  const window = 0.672
  if (cu) {
    // Visual section through the front wall only. The narrow electrical slit
    // on the front is switched by the electrical control.
    const slot = 0.095,
      width = 0.344
    const span = (a, b, material) => {
      const o = profile(tube, material, path, tau - (b - a), (a + b) / 2 - Math.PI)
      return o
    }
    const bridge = span(window, tau - window, inner)
    const split = span(slot + width / 2, tau + slot - width / 2, inner)
    split.name = 'Nd · slit'
    const xray = group(tube)
    xray.name = 'Nd · X-ray'
    bridge.name = 'Nd · closure'
    const pane = glass(0xee9959, 0.163)
    pane.side = T.FrontSide
    const face = mesh(xray, new T.CylinderGeometry(r, r, h, 52, 1, true, -window, window * 2), pane)
    face.name = 'Nd · observation'
    for (const end of [-1, 1]) {
      const rim = mesh(
        xray,
        new T.TorusGeometry(0.277, 0.008, 8, 48, window * 2),
        glass(0xffc2a4, 0.59),
        0,
        end * half,
      )
      rim.rotation.set(Math.PI / 2, 0, Math.PI / 2 - window)
      const section = mesh(
        xray,
        new T.RingGeometry(0.246, 0.303, 36, 1, Math.PI / 2 - window, window * 2),
        glass(0xff9555, 0.46),
        0,
        end * half,
      )
      section.rotation.x = Math.PI / 2
      mesh(
        xray,
        new T.CylinderGeometry(r, r, 0.042, 48, 1, true, -window, window * 2),
        glass(0xfc8640, 0.38),
        0,
        end * (half - 0.026),
      )
    }
  } else {
    lathe(tube, clear, [...path, path[0]])
    for (const sign of [-1, 1]) {
      const edge = glass(0xc6f1ff, 0.59)
      hoop(tube, edge, 0.304, 0.01, sign * (half - 0.01))
      hoop(tube, edge, 0.25, 0.005, sign * (half - 0.009))
    }
  }
  // The front ends of the dielectric holders do not complete a conducting loop.
  const clampM = metal(0x243753, 0.287, 0.131, { side: T.DoubleSide })
  for (const sign of [-1, 1]) {
    const y = sign * (half - 0.108)
    profile(
      tube,
      clampM,
      [
        [0.313, -0.052],
        [0.335, -0.052],
        [0.343, -0.045],
        [0.343, 0.045],
        [0.335, 0.052],
        [0.313, 0.052],
      ],
      2.65,
      0,
      y,
    )
    box(tube, m.graphite, 0.175, 0.096, 0.17, 0.016, 0, y, -0.385)
    for (const side of [-1, 1]) {
      disc(tube, m.steel, 0.022, 0.019, side * 0.321, y, 0.064)
      disc(tube, m.graphite, 0.009, 0.014, side * 0.321, y, 0.073)
    }
  }
  // Nonmagnetic release gate driven by both arms at the same instant.
  const at = ndY(0.323)
  const rod = at + 0.77
  const rail = group(g, 0, at, -0.43)
  box(rail, m.enamel, 0.735, 0.105, 0.108, 0.018)
  box(rail, m.graphite, 0.666, 0.062, 0.031, 0.011, 0, 0, 0.057)
  const jaws = [-1, 1].map((dir) => {
    const jaw = group(rail)
    jaw.name = 'Nd · jaw'
    box(jaw, m.steel, 0.055, 0.055, 0.397, 0.012, 0, 0, 0.254)
    box(jaw, m.graphite, 0.075, 0.091, 0.133, 0.016, 0, 0, 0.411)
    box(jaw, m.ivory, 0.017, 0.051, 0.089, 0.006, -0.044 * dir, 0, 0.43)
    disc(jaw, m.brass, 0.024, 0.013, 0, 0, 0.478)
    return jaw
  })
  const pulley = group(rail, 0, 0.158, 0.185)
  box(pulley, m.enamel, 0.051, 0.058, 0.5, 0.012)
  drum(pulley, m.enamel, 0.025, 0.115, 0, -0.093, -0.185)
  disc(pulley, m.brass, 0.047, 0.043, 0, 0, 0.265)
  const fibre = drum(g, m.ivory, 0.005, 1)
  fibre.name = 'Nd · tether'
  const rig = (f, y) => {
    const guided = f.motion !== 'drop'
    const u = guided ? 1 : T.MathUtils.smoothstep(f.t, 0.05, 0.063)
    pulley.visible = fibre.visible = guided
    const begin = y + 0.095,
      end = at + 0.158
    fibre.position.y = (begin + end) / 2
    fibre.scale.y = Math.max(0.001, end - begin)
    fibre.visible = guided && end > begin
    for (const [j, side] of jaws.entries()) side.position.x = (j ? 1 : -1) * (0.2625 + 0.055 * u)
  }

  drum(g, m.graphite, 0.048, rod, 0, -0.77 + rod / 2, -0.433)
  drum(g, m.steel, 0.027, rod + 0.028, 0, -0.77 + rod / 2, -0.432)
  drum(g, m.enamel, 0.091, 0.041, 0, -0.755, -0.433)
  drum(g, m.enamel, 0.409, 0.056, 0, -0.744)
  drum(g, m.brass, 0.39, 0.01, 0, -0.714)
  drum(g, m.polymer, 0.351, 0.026, 0, -0.695)
  const label = magnet(g, m, cu ? 'copper' : 'reference')
  const wake = metal(0x10131b, 0.55, 0.16)
  drum(g, wake, 0.24, 0.002, 0, -0.681)
  const band = cu ? tube.getObjectByName('Nd · closure') : null
  return {
    label,
    draw(f) {
      const z = cu ? f.z : f.freeZ
      label.position.y = ndY(z)
      rig(f, label.position.y)
      label.rotation.x = f.polarity > 0 ? 0 : Math.PI
      shadow.value = label.position.y - tube.position.y
      if (cu) {
        band.visible = !f.split
        tube.getObjectByName('Nd · slit').visible = f.split
        tube.getObjectByName('Nd · X-ray').visible = !f.split
      }
      wake.color.set(0x10131b).multiplyScalar(Math.min(1, Math.max(0.06, (z + 0.023) * 28)))
    },
  }
}

export function pipes157() {
  const root = new T.Group(),
    m = materials()
  const control = base(root, m, true)
  const left = pipePair(group(root, -0.657, 0), m, false)
  const right = pipePair(group(root, 0.657, 0), m, true)
  const scale = rule(root, m, 0, origin, ndScale * 0.01, 30, true)
  const probe = group(root, 0.657)
  probe.name = 'Nd · probe'
  // Dashed reticle remains separated from the conductor, even when split.
  const ticks = instances(
    probe,
    new T.BoxGeometry(0.027, 0.011, 0.009),
    new T.MeshBasicMaterial({ color: 0xffd082, toneMapped: false }),
    37,
    (o, i) => {
      const a = (tau * i) / 37
      o.position.set(0.358 * Math.sin(a), 0, 0.358 * Math.cos(a))
      o.rotation.y = a
    },
  )
  ticks.name = 'Nd · probe graduations'
  root.rotation.set(0.106, -0.077, 0)
  const mm = (z) => Math.round(1000 * z) + ' mm'
  return stage(root, 60, { object: right.label }, (f) => {
    left.draw(f)
    right.draw(f)
    probe.position.y = ndY((f.probe + 0.5) * 0.006)
    scale.left(ndY(f.freeZ))
    scale.right(ndY(f.z))
    control.read(mm(f.freeZ), mm(f.z))
  })
}

// One continuous enamelled helix. Lead ends run behind the bobbin and
// through its nonconducting flanges to the two insulated binding posts.
function winding(g, m) {
  const enamel = new T.MeshPhysicalMaterial({
    color: 0xde5921,
    metalness: 0.68,
    roughness: 0.177,
    clearcoat: 1,
    clearcoatRoughness: 0.17,
  })
  const radius = 0.523,
    turns = 15,
    rad = 0.0163
  const path = [],
    n = turns * 52
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (tau * turns * i) / n
    path.push([radius * Math.sin(a), -0.723 + (0.49 * i) / n, radius * Math.cos(a)])
  }
  const wire = tube(g, enamel, path, rad, n)
  wire.name = 'Al · winding'
  drum(g, m.graphite, 0.504, 0.53, 0, -0.478)
  for (const sign of [-1, 1]) {
    const y = -0.478 + 0.273 * sign
    drum(g, m.graphite, 0.592, 0.047, 0, y)
    hoop(g, m.enamel, 0.575, 0.012, y)
    hoop(g, m.polymer, 0.519, 0.009, y - sign * 0.022)
    const x = sign * (sign > 0 ? 1.074 : 0.828)
    const coat = metal(sign > 0 ? 0xf1401a : 0x2448be, 0.314, 0.073)
    drum(g, m.enamel, 0.1, 0.061, x, -0.75, 0.113)
    drum(g, m.brass, 0.074, 0.089, x, -0.707, 0.113)
    drum(g, coat, 0.064, 0.093, x, -0.67, 0.113)
    hoop(g, m.graphite, 0.066, 0.009, -0.686).position.set(x, -0.686, 0.113)
    const h = -0.478 + 0.245 * sign
    tube(
      g,
      coat,
      [
        [0, h, -0.523],
        [sign * 0.111, h, -0.578],
        [sign * 0.49, h + 0.011, -0.554],
        [x * 0.81, h + 0.064, -0.392],
        [x * 1.018, -0.416, -0.198],
        [x * 1.043, -0.441, 0.012],
        [x * 1.01, -0.523, 0.113],
        [x, -0.655, 0.113],
      ],
      0.027,
      62,
    )
  }
  // Only the illuminated switch and the instrument are emissive. The
  // copper stays red-orange under the reflected studio lights.
}

function jumper(g, m) {
  const ring = group(g)
  ring.name = 'Al · ring'
  const height = { value: 0 }
  const alloy = coating(
    metal(0xe9ebee, 0.154, 0.892, { side: T.DoubleSide }),
    `
   float strip=abs(localBench.y);
   float line=smoothstep(.034,.036,strip)*(1.-smoothstep(.038,.041,strip));
   float seat=mix(.4,1.,smoothstep(0.,.114,flying+localBench.y+.084));
   outgoingLight*=seat*(1.-.47*line);
   outgoingLight+=vec3(.053,.07,.082)*seat;`,
    { flying: height },
  )
  const path = [
    [0.237, -0.084],
    [0.398, -0.084],
    [0.408, -0.081],
    [0.415, -0.073],
    [0.415, 0.073],
    [0.407, 0.081],
    [0.398, 0.084],
    [0.237, 0.084],
    [0.226, 0.076],
    [0.226, -0.076],
  ]
  const closed = profile(ring, alloy, path)
  closed.name = 'Al · closed'
  const split = profile(ring, alloy, path, 0.195, 0.43)
  split.name = 'Al · gap'
  const pad = coating(
    m.ivory.clone(),
    `
   float radial=length(localBench.xz);
   float shadow=smoothstep(.18,.24,radial)*(1.-smoothstep(.39,.45,radial));
   outgoingLight*=1.-.74*shadow*exp(-9.*flying);`,
    { flying: height },
  )
  profile(g, pad, [
    [0.202, -0.181],
    [0.457, -0.181],
    [0.457, -0.168],
    [0.445, -0.161],
    [0.202, -0.161],
  ])
  return (f) => {
    height.value = f.z * 3.41
    ring.position.y = height.value - 0.077
    split.visible = f.split
    closed.visible = !f.split
  }
}

export function jump157() {
  const root = new T.Group(),
    m = materials()
  const { read, handle } = base(root, m, false)
  const g = group(root, -0.195)
  winding(g, m)
  // Laminated pole piece. Thin insulating seams are part of the steel
  // shader, so they line up across the cylindrical side and the top face.
  const steel = coating(
    metal(0x627387, 0.224, 0.761),
    `
  float p=localBench.x*49.;
  float ridge=smoothstep(.33,.48,abs(fract(p)-.5));
  float detail=1.-smoothstep(.23,.49,fwidth(p));
  outgoingLight*=1.-.67*ridge*detail;
  outgoingLight*=.55+.45*smoothstep(-.58,-.33,localBench.y);`,
  )
  const iron = drum(g, steel, 0.185, 1.45, 0, -0.043)
  iron.name = 'Al · core'
  hoop(g, m.steel, 0.181, 0.004, 0.679)
  const scale = rule(root, m, 0.629, -0.077, 0.0341, 40, false)
  const animate = jumper(g, m)
  root.rotation.set(0.126, -0.095, 0)
  return stage(root, 13, handle, (f) => {
    animate(f)
    handle.paint(f.on ? 1 : 0)
    scale.left(-0.077 + f.z * 3.41)
    const current = Math.round(f.primary * 10) / 10
    read(Math.round(1000 * f.z) + ' mm', (current > 0 ? '+' : '') + current.toFixed(1) + ' A')
  })
}
