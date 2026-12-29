import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { attach, mesh, metal, tube, hoop, lathe, glare, glass, s, tau } from './energy.js'
import { capacitorSample } from '../micro/capacitor155-model.js'

const block = (g, m, w, h, d, r, ...pos) => mesh(g, new RoundedBoxGeometry(w, h, d, 3, r), m, ...pos)
const cyl = (g, m, r, h, ...pos) => mesh(g, new T.CylinderGeometry(r, r, h, 52), m, ...pos)
const group = (g, ...pos) => attach(g, new T.Group(), ...pos)
function ink(g, text, w, h, x, y, z, color = '#e8dec8') {
  if (typeof document === 'undefined') return
  const c = document.createElement('canvas')
  c.width = Math.round((w / h) * 144)
  c.height = 144
  const ctx = c.getContext('2d')
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.font = 'bold 136px monospace'
  if (typeof text === 'function') text(ctx, c.width)
  else ctx.fillText(text, c.width / 2, 78, c.width)
  const map = new T.CanvasTexture(c)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const letter = mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    x,
    y,
    z,
  )
  letter.renderOrder = 5
}

// Pressed glass envelope, re-entrant stem, two feedthroughs and a single
// continuous coiled filament. A low-contrast Fresnel skin outlines the glass
// without the sorting artefacts of refractive passes through the entire case.
function lamp(g, { nickel, brass, black, porcelain }) {
  cyl(g, black, 0.345, 0.065, 0, -0.597)
  lathe(g, porcelain, [
    [0.34, -0.58],
    [0.34, -0.536],
    [0.33, -0.51],
    [0.29, -0.498],
    [0.272, -0.46],
    [0.263, -0.404],
    [0.25, -0.394],
    [0.045, -0.394],
  ])
  cyl(g, nickel, 0.219, 0.256, 0, -0.3)
  const turns = Array.from({ length: 260 }, (_, i) => [
    0.222 * Math.cos(i * 0.12),
    -0.395 + i * 0.00077,
    0.222 * Math.sin(i * 0.12),
  ])
  tube(g, brass, turns, 0.016, 290)
  hoop(g, black, 0.224, 0.015, -0.169)
  const glow = { value: 0 }
  const shell = glass(0xe4f5ff, 0.1)
  shell.side = T.FrontSide
  shell.onBeforeCompile = (shader) => {
    shader.uniforms.lampGlow = glow
    shader.fragmentShader =
      'uniform float lampGlow;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eye=normalize(vViewPosition);
      vec3 reflection=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec2 p=vec2(atan(reflection.x,reflection.z),asin(clamp(reflection.y,-1.,1.)));
      vec2 t=p-vec2(-1.18,.51);
      float card=(1.-smoothstep(.114,.14,abs(t.x+.21*t.y)))*(1.-smoothstep(.45,.48,abs(t.y)));
      card+=.43*(1.-smoothstep(.018,.033,abs(t.x-.224+.21*t.y)))*(1.-smoothstep(.4,.45,abs(t.y)));
      t=p-vec2(1.73,.41);
      card+=.7*(1.-smoothstep(.047,.066,abs(t.x-.23*t.y)))*(1.-smoothstep(.518,.54,abs(t.y)));
      card+=.41*(1.-smoothstep(.015,.03,abs(t.x-.12-.23*t.y)))*(1.-smoothstep(.48,.5,abs(t.y)));
      float highlight=pow(max(.0,dot(reflection,normalize(vec3(.05,.86,-.57)))),38.);
      float bounce=lampGlow*pow(max(.0,dot(reflection,normalize(vec3(.0,-.92,-.42)))),27.);
      float fres=pow(1.-max(.0,dot(normal,normalize(vViewPosition))),3.);
      diffuseColor.a=.049+fres*.53+card*.44+highlight*.26+bounce*.34;
      outgoingLight+=vec3(.86,.922,1.)*(card*1.72+highlight)+vec3(1.,.35,.074)*bounce*2.;
      outgoingLight+=vec3(.43,.62,.84)*fres;
      #include <opaque_fragment>`,
      )
  }
  const profile = new T.SplineCurve(
    [
      [0.219, -0.181],
      [0.218, -0.115],
      [0.225, -0.068],
      [0.251, 0.015],
      [0.334, 0.15],
      [0.441, 0.301],
      [0.498, 0.448],
      [0.507, 0.548],
      [0.479, 0.704],
      [0.395, 0.839],
      [0.278, 0.927],
      [0.142, 0.974],
      [0.001, 0.989],
    ].map((a) => new T.Vector2(...a)),
  )
  lathe(
    g,
    shell,
    profile.getPoints(76).map((p) => p.toArray()),
  ).renderOrder = 7
  lathe(g, glass(0xedf6ff, 0.32), [
    [0.2, -0.173],
    [0.1, -0.13],
    [0.078, -0.09],
    [0.078, 0.11],
    [0.09, 0.143],
    [0.076, 0.162],
    [0.006, 0.162],
  ])
  const tungsten = metal(0x57412d, 0.27, 0.77, { emissive: 0xffa01b })
  const wire = Array.from({ length: 531 }, (_, i) => {
    const f = i / 530,
      a = f * 16 * tau
    return [(f - 0.5) * 0.536, 0.531 - 0.075 * Math.sin(f * Math.PI) + 0.027 * Math.sin(a), 0.027 * Math.cos(a)]
  })
  const coil = tube(g, tungsten, wire, 0.0082, 648)
  coil.name = 'Ta · filament'
  for (const k of [-1, 1]) {
    tube(
      g,
      nickel,
      [
        [0.042 * k, -0.17, 0],
        [0.042 * k, 0.125, 0],
        [0.145 * k, 0.239, 0.018],
        [0.261 * k, 0.481, 0.027],
        [0.268 * k, 0.531, 0.027],
      ],
      0.012,
      54,
    )
    cyl(g, brass, 0.019, 0.045, 0.264 * k, 0.516, 0.027)
  }
  const light = attach(g, new T.PointLight(0xffb36b, 0, 2.3), 0, 0.488, 0.09)
  const halo = glare(g, 0xff8a35, 3.4, 0.09, 0, 0.485, 0.018)
  const glints = Array.from({ length: 7 }, (_, i) =>
    glare(g, 0xffb962, 0.72, 0.0, ...wire[Math.round((530 * (i + 0.5)) / 7)]),
  )
  return (f) => {
    const a = 1 - Math.exp(-4.2 * f.light)
    glow.value = a
    tungsten.emissive.setRGB(1, 0.047 + 0.51 * a, 0.005 + 0.17 * a * a)
    tungsten.emissiveIntensity = 16 * a
    light.color.copy(tungsten.emissive)
    light.intensity = 0.99 * a
    halo(0.74 * a)
    glints.forEach((update, i) => update(0.28 * a * (1 - 0.036 * (i - 3) ** 2)))
  }
}

// The visible device is a magnified, moulded surface-mount component in a
// demonstration fixture. The dark stripe marks its *positive* termination.
function caseTa(g, { nickel, brass, black }) {
  const mould = new T.MeshPhysicalMaterial({
    color: 0xf5a221,
    roughness: 0.47,
    clearcoat: 0.15,
    clearcoatRoughness: 0.29,
  })
  mould.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 casing;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncasing=position;')
    shader.fragmentShader =
      'varying vec3 casing;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 grain=fract(floor(casing*586.)*vec3(.1031,.1311,.1769));
    grain+=dot(grain,grain.yzx+24.17);
    float speckle=fract((grain.x+grain.y)*grain.z);
    float dust=1.-smoothstep(.001,.013,length(fwidth(casing)));
    outgoingLight*=1.+dust*.095*(speckle-.5);
    outgoingLight*=.71+.25*smoothstep(-.39,.49,casing.y);
    outgoingLight*=1.-.18*exp(-8.*abs(casing.x+.299));
    #include <opaque_fragment>`,
      )
  }
  const stripe = metal(0x352413, 0.43, 0.14)
  block(g, mould, 0.946, 0.998, 0.675, 0.085, 0, 0.116, 0)
  block(g, stripe, 0.131, 1.001, 0.68, 0.004, -0.298, 0.116, 0)
  ink(g, '+', 0.12, 0.17, -0.298, 0.423, 0.344, '#ffc773')
  ink(g, 'Ta', 0.41, 0.28, 0.094, 0.24, 0.341, '#2e1a0c')
  ink(
    g,
    (ctx, w) => {
      ctx.fillRect(52, 65, w / 2 - 83, 14)
      ctx.fillRect(w / 2 + 31, 65, w / 2 - 83, 14)
      ctx.fillRect(w / 2 - 39, 8, 15, 128)
      ctx.fillRect(w / 2 + 24, 8, 15, 128)
      ctx.fillRect(w / 2 - 113, 29, 49, 9)
      ctx.fillRect(w / 2 - 93, 9, 9, 49)
    },
    0.536,
    0.127,
    0.089,
    -0.026,
    0.342,
    '#40210a',
  )
  ink(g, '73', 0.18, 0.105, 0.098, -0.17, 0.342, '#482911')
  for (const side of [-1, 1]) {
    const x = side * 0.288
    block(g, nickel, 0.244, 0.138, 0.5, 0.018, x, -0.391, 0)
    block(g, nickel, 0.244, 0.113, 0.071, 0.012, x, -0.344, 0.268)
    cyl(g, black, 0.16, 0.056, x, -0.597)
    cyl(g, brass, 0.128, 0.155, x, -0.513)
    hoop(g, nickel, 0.126, 0.013, -0.523).position.x = x
  }
}

function selector(g, m) {
  const { black, brass, nickel, graphite } = m
  block(g, graphite, 0.59, 0.588, 0.141, 0.038, 0, 0.267, -0.129)
  block(g, black, 0.528, 0.524, 0.031, 0.022, 0, 0.267, -0.049)
  const arm = group(g, 0, 0.102, 0)
  const reach = 0.307,
    angle = 0.687
  for (const sign of [-1, 1]) {
    const x = Math.sin(angle) * reach * sign,
      y = 0.102 + Math.cos(angle) * reach
    cyl(g, brass, 0.046, 0.095, x, y, 0.004).rotation.x = Math.PI / 2
    cyl(g, nickel, 0.029, 0.018, x, y, 0.056).rotation.x = Math.PI / 2
    ink(g, sign === 1 ? 'R' : 'DC', 0.105, 0.08, x, 0.465, -0.028)
  }
  ink(g, '0', 0.054, 0.08, 0, 0.465, -0.028)
  block(arm, brass, 0.066, 0.375, 0.029, 0.014, 0, 0.155, 0.072)
  cyl(arm, nickel, 0.061, 0.144, 0, 0, 0.02).rotation.x = Math.PI / 2
  cyl(arm, black, 0.02, 0.016, 0, 0, 0.096).rotation.x = Math.PI / 2
  const pin = cyl(arm, black, 0.061, 0.166, 0, reach, 0.155)
  pin.rotation.x = Math.PI / 2
  cyl(arm, nickel, 0.042, 0.02, 0, reach, 0.237).rotation.x = Math.PI / 2
  return {
    pin,
    paint(t) {
      arm.rotation.z = angle * (s(t, 0.052, 0.08) - s(t, 0.4, 0.432) - s(t, 0.522, 0.55))
    },
  }
}

// An illuminated scale indicates charge without implying an electrical path
// between the terminals during the open-circuit interval.
export function capacitorInstrument() {
  const root = new T.Group()
  const m = {
    nickel: metal(0xb4c2d3, 0.216),
    brass: metal(0xeabb78, 0.252),
    black: metal(0x0d111c, 0.34, 0.33),
    porcelain: metal(0xebe5d6, 0.19, 0.12),
    graphite: metal(0x2c394a, 0.34, 0.67),
  }
  const { black, nickel, brass, graphite } = m
  const red = metal(0x9f291d, 0.34, 0.13),
    blue = metal(0x153358, 0.29, 0.15)
  block(root, black, 2.822, 0.22, 1.127, 0.05, 0, -0.804, 0)
  const deck = graphite.clone()
  const warmth = { value: 0 }
  deck.onBeforeCompile = (shader) => {
    shader.uniforms.warmth = warmth
    shader.vertexShader =
      'varying vec3 surface;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsurface=position;')
    shader.fragmentShader =
      'varying vec3 surface; uniform float warmth;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 p=surface.xz;
      float h=smoothstep(.075,.114,surface.y);
      float shade=.49*exp(-7.*max(.0,length(p-vec2(.795,-.084))-.282));
      shade+=.48*exp(-7.*max(.0,length(p-vec2(-1.102,-.084))-.112));
      shade+=.48*exp(-7.*max(.0,length(p-vec2(-.526,-.084))-.112));
      shade+=.46*exp(-17.*length(max(vec2(0.),abs(p-vec2(-.078,.137))-vec2(.281,.074))));
      shade+=.45*exp(-6.*length(max(vec2(0.),abs(p-vec2(-.814,-.085))-vec2(.435,.281))));
      shade+=.23*exp(-15.*length(max(vec2(.0),abs(p-vec2(-.65,.438))-vec2(.334,.021))));
      outgoingLight+=vec3(.35,.13,.042)*exp(-10.*abs(p.x-.762))*h*warmth;
      outgoingLight*=1.-h*min(.93,shade);
      #include <opaque_fragment>`,
      )
  }
  block(root, deck, 2.87, 0.228, 1.178, 0.049, 0, -0.737, 0)
  block(root, brass, 2.842, 0.021, 1.158, 0.008, 0, -0.852, 0)
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) cyl(root, black, 0.111, 0.075, 1.17 * k, -0.925, 0.434 * j)
    for (const j of [-1, 1]) {
      const x = k * 1.319
      cyl(root, nickel, 0.032, 0.012, x, -0.617, 0.49 * j)
      mesh(root, new T.CylinderGeometry(0.016, 0.016, 0.014, 6), black, x, -0.616, 0.49 * j)
    }
    cyl(root, nickel, 0.03, 0.019, k * 1.314, -0.738, 0.59).rotation.x = Math.PI / 2
  }
  caseTa(group(root, -0.814, 0, -0.084), m)
  const glow = lamp(group(root, 0.795, 0, -0.084), m)
  const { pin, paint } = selector(group(root, -0.078, -0.623, 0.26), m)
  // Common negative return behind the selector. Source and series charging
  // resistor live in the base. Front red lead goes to the common switch pin.
  tube(
    root,
    red,
    [
      [-1.102, -0.519, 0.019],
      [-1.089, -0.514, 0.283],
      [-0.88, -0.53, 0.44],
      [-0.45, -0.545, 0.461],
      [-0.167, -0.534, 0.405],
      [-0.078, -0.526, 0.309],
    ],
    0.024,
  )
  tube(
    root,
    blue,
    [
      [-0.526, -0.512, -0.18],
      [-0.399, -0.498, -0.424],
      [0.32, -0.471, -0.409],
      [0.66, -0.547, -0.322],
      [0.902, -0.54, -0.211],
    ],
    0.026,
  )
  tube(
    root,
    red,
    [
      [-0.265, -0.284, 0.251],
      [-0.331, -0.369, 0.311],
      [-0.407, -0.461, 0.29],
      [-0.423, -0.623, 0.261],
    ],
    0.018,
  )
  tube(
    root,
    m.brass,
    [
      [0.11, -0.286, 0.255],
      [0.246, -0.328, 0.318],
      [0.293, -0.507, 0.351],
      [0.491, -0.521, 0.299],
      [0.692, -0.536, 0.159],
    ],
    0.02,
  )
  cyl(root, black, 0.053, 0.044, -0.423, -0.609, 0.261)
  ink(root, 'DC', 0.16, 0.107, -1.103, -0.728, 0.592)
  ink(root, '+ Q', 0.211, 0.108, -0.747, -0.728, 0.592)
  ink(root, 'R', 0.123, 0.107, 1.113, -0.728, 0.592)
  block(root, black, 1.467, 0.126, 0.034, 0.012, 0.177, -0.733, 0.587)
  const meter = Array.from({ length: 24 }, (_, i) => {
    const plate = metal(0x28465b, 0.289, 0.42, { emissive: 0x44d8ff })
    block(root, plate, 0.045, 0.066, 0.01, 0.003, -0.486 + i * 0.0576, -0.733, 0.607)
    return plate
  })
  root.rotation.set(0.167, -0.155, 0)
  let q = 0
  const defaults = { bias: 1, resistance: 1, seed: 0, mode: 'all', selected: 0, speed: 1 }
  const settings = { ...defaults }
  const setCharge = (a = {}) => {
    for (const key of Object.keys(defaults)) settings[key] = a[key] ?? defaults[key]
  }
  const seek = (t) => {
    const f = capacitorSample({ ...settings, t })
    q = f.t
    paint(f.t)
    warmth.value = 1 - Math.exp(-4.2 * f.light)
    glow(f)
    meter.forEach(
      (m, i) => (m.emissiveIntensity = 0.015 + 1.47 * T.MathUtils.clamp(f.charge * meter.length - i, 0, 1)),
    )
  }
  seek(0)
  return {
    root,
    handle: { object: pin },
    seek,
    setCharge,
    labOptions: () => ({ charge: { q, settings: { ...settings } } }),
    configureLab: ({ charge } = {}) => setCharge(charge?.settings),
    resetLab: () => setCharge(),
  }
}
