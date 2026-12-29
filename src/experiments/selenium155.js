import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { seleniumSample } from '../micro/selenium155-model.js'
const add = (parent, item, x = 0, y = 0, z = 0) => {
  parent.add(item)
  item.position.set(x, y, z)
  return item
}
const group = (parent, ...xyz) => add(parent, new T.Group(), ...xyz)
const mesh = (parent, geo, m, ...xyz) => add(parent, new T.Mesh(geo, m), ...xyz)
const box = (g, m, w, h, d, ...xyz) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d, 0.19) * 0.16), m, ...xyz)
const cyl = (g, m, r, h, ...xyz) => mesh(g, new T.CylinderGeometry(r, r, h, r > 0.3 ? 112 : 48), m, ...xyz)
const ring = (g, m, r, t, ...xyz) => mesh(g, new T.TorusGeometry(r, t, 8, r > 0.3 ? 120 : 52), m, ...xyz)
const metal = (color, roughness, metalness = 0.93) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })

// Front-facing brushed metal nameplates, etched at high resolution. A headless
// catalog walk has no document or textures and can omit these markings.
function stamp(g, label, w, h, x, y, z, color = '#dce5e5') {
  if (typeof document === 'undefined') return
  const sheet = document.createElement('canvas')
  sheet.height = 108
  sheet.width = Math.round((108 * w) / h)
  const pen = sheet.getContext('2d')
  pen.fillStyle = color
  pen.textBaseline = 'middle'
  pen.textAlign = 'center'
  pen.font = '600 91px ui-monospace, Menlo, Consolas, monospace'
  pen.fillText(label, sheet.width / 2, 57, sheet.width)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.88, depthWrite: false })
  const plate = mesh(g, new T.PlaneGeometry(w, h), face, x, y, z)
  plate.renderOrder = 2
  return plate
}

function meterScale(parent, z) {
  const material = new T.MeshBasicMaterial({ color: 0xe4d6b9 })
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas')
    c.width = 1536
    c.height = 1536
    const ctx = c.getContext('2d')
    ctx.translate(768, 768)
    const radial = ctx.createRadialGradient(-121, -110, 114, 0, 0, 768)
    radial.addColorStop(0, '#fff8dc')
    radial.addColorStop(0.9, '#f7e6c0')
    radial.addColorStop(1, '#9b876a')
    ctx.fillStyle = radial
    ctx.fillRect(-768, -768, 1536, 1536)
    ctx.textAlign = 'center'
    ctx.translate(0, 240)
    const ink = '#1f2531'
    for (let j = -30; j <= 30; j++) {
      ctx.save()
      ctx.rotate(j * 0.032)
      ctx.fillStyle = Math.abs(j) > 25 ? '#9e3023' : ink
      ctx.fillRect(j % 5 ? -3 : -5, -859, j % 5 ? 6 : 10, j % 5 ? 48 : 89)
      if (j % 15 === 0) {
        ctx.font = '600 93px system-ui'
        const value = j === 0 ? '0' : (j < 0 ? '−' : '+') + (Math.abs(j) / 30).toFixed(1)
        ctx.fillText(value.replace('0.', '.').replace('1.0', '1'), 0, -688)
      }
      ctx.restore()
    }
    for (const r of [864, 901]) {
      ctx.strokeStyle = ink
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(0, 0, r, -Math.PI / 2 - 0.965, -Math.PI / 2 + 0.965)
      ctx.stroke()
    }
    ctx.font = 'italic 700 193px Georgia'
    ctx.fillStyle = ink
    ctx.fillText('I', 0, -310)
    ctx.font = 'bold 55px monospace'
    ctx.fillText('RELATIVE', 0, -219)
    ctx.font = '600 61px monospace'
    ctx.fillText('Se   /   034', 0, 325)
    material.map = new T.CanvasTexture(c)
    material.map.colorSpace = T.SRGBColorSpace
    material.map.anisotropy = 8
    material.color.set(0xffffff)
  }
  mesh(parent, new T.CircleGeometry(0.472, 128), material, 0, 0, z)
}
function optics(parent) {
  const slide = group(parent)
  const sheet = mesh(
    slide,
    new T.PlaneGeometry(0.95, 0.55),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float power;
   void main(){
    float x=(q.x-.5)*(1.+1.85*q.y);
    float d=abs(x);
    float cone=exp(-d*d*48.)*(.15+.47*q.y);
    float edge=exp(-abs(d-.17)*162.);
    float ray=(cone+.047*edge+.12*exp(-d*70.))*smoothstep(.16,.37,q.y)*smoothstep(.0,.06,1.-q.y);
    vec2 spot=(q-vec2(.5,.285))*vec2(1.,1.18);
    float hot=exp(-dot(spot,spot)*88.);
    float lens=exp(-98.*abs(q.y-.285)-abs(q.x-.5)*8.);
    float glow=exp(-12.*length(q-vec2(.5,.94)));
    vec3 beam=vec3(.063,.93,.82)*(ray+.88*hot+2.4*glow+.42*lens)+vec3(1.)*(hot*hot*.73+glow*glow);
    gl_FragColor=vec4(beam,power);
   }`,
    }),
    0,
    -0.283,
    0.034,
  )
  const spill = add(slide, new T.PointLight(0x48ffca, 0, 0.77), 0, -0.397, 0.132)
  return {
    slide,
    paint(f) {
      slide.position.x = 1.21 * (f.spot - 0.5)
      sheet.material.uniforms.power.value = f.light
      spill.intensity = 0.051 * f.light
    },
  }
}
export function seleniumInstrument() {
  const root = new T.Group()
  root.rotation.set(0.12, -0.148, 0)
  const graphite = metal(0x242e39, 0.32, 0.74),
    black = metal(0x090e17, 0.53, 0.25)
  const brass = metal(0xf3ba73, 0.19),
    steel = metal(0xd6e4e8, 0.24),
    alloy = metal(0x708093, 0.34)
  const ceramic = metal(0xb8a997, 0.48, 0.11)
  function socket(g, m, r, x, y, z) {
    const screw = group(g, x, y, z)
    ring(screw, black, r, 0.19 * r)
    cyl(screw, m, r, 0.44 * r).rotation.x = Math.PI / 2
    box(screw, black, r * 1.27, r * 0.146, 0.003, 0, 0, 0.221 * r).rotation.z = Math.sin(x * 14 + y * 7)
    return screw
  }
  const dial = group(root, 0, 0.594, -0.118)
  const face = (m, r, h, z) => {
    const obj = cyl(dial, m, r, h, 0, 0, z)
    obj.rotation.x = Math.PI / 2
    return obj
  }
  face(black, 0.611, 0.41, 0)
  face(graphite, 0.63, 0.292, 0.004)
  for (let j = 0; j < 3; j++) ring(dial, alloy, 0.62, 0.011, 0, 0, 0.12 - j * 0.101)
  face(brass, 0.604, 0.081, 0.191)
  face(graphite, 0.585, 0.073, 0.221)
  face(black, 0.503, 0.034, 0.257)
  ring(dial, steel, 0.565, 0.009, 0, 0, 0.259)
  ring(dial, brass, 0.489, 0.023, 0, 0, 0.272)
  ring(dial, alloy, 0.504, 0.006, 0, 0, 0.277)
  for (let j = 0; j < 8; j++) {
    const angle = ((j + 0.5) * Math.PI) / 4
    socket(dial, alloy, 0.021, Math.cos(angle) * 0.536, Math.sin(angle) * 0.536, 0.266)
  }
  meterScale(dial, 0.276)
  const pivot = group(dial, 0, -0.1475, 0.302)
  const red = new T.MeshBasicMaterial({ color: 0xb32d19 })
  const pointer = mesh(pivot, new T.CylinderGeometry(0.0032, 0.0107, 0.602, 9), red, 0, 0.247, 0)
  pointer.name = 'Signed photocurrent'
  const shade = mesh(
    pivot,
    pointer.geometry,
    new T.MeshBasicMaterial({ color: 0x2c160d, transparent: true, opacity: 0.32 }),
    0.009,
    0.239,
    -0.019,
  )
  shade.renderOrder = 1
  box(pivot, graphite, 0.039, 0.182, 0.019, 0, -0.022, 0)
  ring(pivot, brass, 0.062, 0.011)
  socket(pivot, graphite, 0.051, 0, 0, 0.013)
  socket(pivot, brass, 0.024, 0, 0, 0.026)
  // An oblique reflection across the protective window catches a softbox.
  mesh(
    dial,
    new T.CircleGeometry(0.468, 96),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;void main(){vec4 p=modelViewMatrix*vec4(position,1.);
    st=position.xy+.23*(normalMatrix*normal).xy;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 st;void main(){float q=st.x+.46*st.y;
    gl_FragColor=vec4(.65,.81,1.,.12*exp(-24.*abs(q+.31))+.076*smoothstep(.14,.19,q));}`,
    }),
    0,
    0,
    0.354,
  )
  box(root, graphite, 0.72, 0.32, 0.274, 0, 0.081, -0.174)
  box(root, alloy, 0.869, 0.061, 0.339, 0, -0.025, -0.156)
  const bed = group(root, 0, -0.594, 0)
  box(bed, black, 2.107, 1.138, 0.42, 0, 0, -0.181)
  box(bed, graphite, 2.158, 1.083, 0.387, 0, 0.019, -0.125)
  box(bed, alloy, 2.09, 1.036, 0.027, 0, 0.019, 0.061)
  box(bed, graphite, 2.07, 1.018, 0.024, 0, 0.019, 0.078)
  box(bed, black, 1.767, 0.508, 0.048, 0, -0.055, 0.09)
  box(bed, ceramic, 1.652, 0.451, 0.036, 0, -0.055, 0.118)
  const se = new T.MeshPhysicalMaterial({
    color: 0x462122,
    roughness: 0.29,
    metalness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
  })
  box(bed, se, 1.493, 0.401, 0.018, 0, -0.055, 0.144)
  for (let i = -1; i <= 1; i += 2) {
    const x = i * 0.754
    box(bed, brass, 0.102, 0.394, 0.029, x, -0.055, 0.15)
    box(bed, brass, 0.157, 0.076, 0.021, i * 0.84, -0.054, 0.143)
    for (const s of [-1, 1]) socket(bed, alloy, 0.032, i * 0.947, s * 0.418 + 0.023, 0.109)
    socket(bed, brass, 0.062, i * 0.91, -0.054, 0.15)
    socket(root, brass, 0.062, i * 0.612, 0.519, -0.126)
    const lead = new T.CatmullRomCurve3(
      [
        [0.612, 0.519, -0.132],
        [0.835, 0.525, -0.127],
        [1.216, 0.308, -0.148],
        [1.305, -0.288, 0.023],
        [1.206, -0.612, 0.15],
        [0.91, -0.648, 0.192],
      ].map(([x, y, z]) => new T.Vector3(i * x, y, z)),
    )
    mesh(root, new T.TubeGeometry(lead, 72, 0.029, 12), metal(i === 1 ? 0x223a53 : 0x9e3219, 0.39, 0.17))
    for (const u of [0.056, 0.951]) {
      const sleeve = cyl(root, brass, 0.042, 0.119)
      sleeve.position.copy(lead.getPointAt(u))
      sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), lead.getTangentAt(u))
    }
    box(bed, alloy, 0.077, 0.167, 0.161, i * 0.894, 0.342, 0.153)
  }
  for (const y of [0.301, 0.402]) {
    const rail = cyl(bed, steel, 0.024, 1.784, 0, y, 0.205)
    rail.rotation.z = Math.PI * 0.5
  }
  const source = optics(bed)
  source.slide.position.y = 0.351
  source.slide.position.z = 0.146
  const head = group(source.slide, 0, 0, 0.079)
  box(head, graphite, 0.31, 0.191, 0.146)
  box(head, alloy, 0.281, 0.141, 0.017, 0, 0, 0.074)
  box(head, black, 0.24, 0.105, 0.017, 0, 0, 0.085)
  stamp(head, 'hν', 0.107, 0.074, 0, 0, 0.099, '#bbffe6')
  for (const y of [-0.106, -0.146]) cyl(head, brass, 0.107, 0.03, 0, y, 0)
  cyl(head, black, 0.095, 0.058, 0, -0.151, 0)
  const lamp = metal(0x8ce8cd, 0.18, 0.22)
  cyl(head, lamp, 0.076, 0.022, 0, -0.186, 0)
  stamp(bed, 'a-Se', 0.208, 0.078, -0.617, -0.394, 0.094, '#f3d6a1')
  stamp(bed, 'PHOTO   /   034', 0.639, 0.069, 0.323, -0.395, 0.094)
  box(bed, brass, 0.012, 0.078, 0.005, -0.338, -0.395, 0.094)
  // A physical x graticule remains with the receiver when the view rotates.
  for (let i = -15; i <= 15; i++) {
    const len = i % 5 ? 0.018 : 0.034
    box(bed, alloy, 0.004, len, 0.003, i * 0.041, -0.307 - len * 0.5, 0.105)
  }
  const states = []
  for (const sign of [-1, 1]) {
    const plus = stamp(bed, '+', 0.084, 0.09, 0.919 * sign, 0.112, 0.121)
    const minus = stamp(bed, '−', 0.084, 0.09, 0.919 * sign, 0.112, 0.121)
    states.push({ sign, plus, minus })
  }
  let q = 0
  const defaults = { bias: 1, intensity: 1, spot: null, seed: 0, mode: 'all', selected: 0, speed: 1 }
  const settings = { ...defaults }
  function setCharge(s = {}) {
    for (const key of Object.keys(defaults)) settings[key] = s[key] ?? defaults[key]
  }
  function seek(t) {
    q = T.MathUtils.clamp(t, 0, 1)
    const f = seleniumSample({ ...settings, t: q })
    source.paint(f)
    lamp.emissive.setRGB(0.15 * f.light, f.light, 0.62 * f.light)
    pivot.rotation.z = -0.96 * f.current
    for (const { sign, plus, minus } of states) {
      if (plus) plus.visible = sign * f.field < 0
      if (minus) minus.visible = sign * f.field > 0
    }
  }
  setCharge()
  seek(0)
  return {
    root,
    seek,
    setCharge,
    handle: { object: head, reset: () => seek(0) },
    labOptions: () => ({ charge: { q, settings: { ...settings } } }),
    configureLab: ({ charge } = {}) => setCharge(charge?.settings),
    resetLab: () => setCharge(),
  }
}
