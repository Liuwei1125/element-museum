import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { coupleSample } from '../micro/couple156-model.js'
const { sin, cos, PI } = Math
function place(g, obj, x = 0, y = 0, z = 0) {
  g.add(obj)
  obj.position.set(x, y, z)
  return obj
}
const group = (g, ...p) => place(g, new T.Group(), ...p)
const mesh = (g, geo, m, ...p) => place(g, new T.Mesh(geo, m), ...p)
const box = (g, m, w, h, d, ...p) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 3, Math.min(0.086, Math.min(w, h, d) * 0.23)), m, ...p)
function cap(g, m, r, l, ...p) {
  const part = mesh(g, new T.CylinderGeometry(r, r, l, r > 0.2 ? 96 : 32), m, ...p)
  part.rotation.x = PI * 0.5
  return part
}
const ring = (g, m, r, t, ...p) => mesh(g, new T.TorusGeometry(r, t, 10, 92), m, ...p)
const mat = (color, roughness = 0.35, metalness = 0.83) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
const bulb = (g, m, r, ...p) => mesh(g, new T.SphereGeometry(r, 24, 16), m, ...p)
const tube = (g, m, r, points) =>
  mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 48, r, 12), m)
function label(g, w, h, paint, ...p) {
  if (typeof document === 'undefined') return
  const c = document.createElement('canvas')
  c.width = w < 0.2 ? 96 : w < 1 ? 384 : 1200
  c.height = Math.round((c.width * h) / w)
  const ctx = c.getContext('2d')
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.scale(c.width / 1200, c.width / 1200)
  paint(ctx, (c.height * 1200) / c.width)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const plane = mesh(g, new T.PlaneGeometry(w, h), m, ...p)
  plane.renderOrder = 2
  return plane
}
function plate(g, text, w, h, ...p) {
  return label(
    g,
    w,
    h,
    (ctx, height) => {
      ctx.fillStyle = '#f4deb5'
      ctx.font = '600 ' + Math.round(height * 0.74) + 'px Menlo, monospace'
      ctx.fillText(text, 600, height * 0.53, 1190)
    },
    ...p,
  )
}
function scale(ctx, h) {
  const paper = ctx.createRadialGradient(604, 210, 110, 604, 210, 624)
  paper.addColorStop(0, '#f8e8be')
  paper.addColorStop(0.88, '#eee1be')
  paper.addColorStop(1, '#b49e76')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1200, h)
  ctx.translate(600, h - 59)
  const ink = '#1b1c22'
  for (let i = -30; i <= 30; i++) {
    ctx.save()
    ctx.rotate(i * 0.032)
    ctx.fillStyle = ink
    ctx.fillRect(i % 5 ? -2 : -4.5, -641, i % 5 ? 4 : 9, i % 5 ? 23 : 46)
    if (i % 10 === 0) {
      ctx.font = 'bold 60px Menlo,monospace'
      ctx.fillText(i === 0 ? '0' : (i > 0 ? '+' : '−') + Math.abs(i), 0, -542)
    }
    ctx.restore()
  }
  for (const r of [646, 661]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, -PI * 0.5 - 0.96, -PI * 0.5 + 0.96)
    ctx.strokeStyle = ink
    ctx.lineWidth = 3
    ctx.stroke()
  }
  ctx.font = 'bold 78px Georgia,serif'
  ctx.fillStyle = ink
  ctx.fillText('mV', 0, -204)
  ctx.font = '500 28px Menlo,monospace'
  ctx.fillText('W-Re    /    075', 0, -132)
}
function viewport(g, w, h, z) {
  const obj = mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 q;varying float dist;
   void main(){
    q=uv-.5; vec4 p=modelViewMatrix*vec4(position,1.);
    vec3 n=normalMatrix*normal; dist=dot(n,normalize(p.xyz));
    q+=.21*n.xy;gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: `varying vec2 q;varying float dist;
   void main(){ float x=q.x-.42*q.y;
    float band=.18*smoothstep(.19,.23,x)*(1.-smoothstep(.25,.46,x));
    band+=.063*exp(-62.*abs(x-.139))+.18*exp(-16.*abs(x+.44));
    gl_FragColor=vec4(.49,.78,1.,band*.7+.32*pow(1.-abs(dist),3.));
   }`,
    }),
    0,
    0,
    z,
  )
  obj.renderOrder = 4
}
function scaleHead(root, { steel, brass, black, graphite }) {
  const g = group(root, 0, 0.756, -0.171)
  box(g, black, 1.854, 0.939, 0.524)
  box(g, steel, 1.824, 0.908, 0.182, 0, 0, 0.233)
  box(g, graphite, 1.791, 0.882, 0.168, 0, 0, 0.258)
  box(g, black, 1.406, 0.856, 0.127, 0, 0, 0.313)
  // The meter artwork and pointer share the same radial scale in mV.
  const w = 1.32,
    h = 0.819
  label(g, w, h, scale, 0, 0, 0.38)
  const pivot = group(g, 0, -h * 0.5 + (59 * w) / 1200, 0.409)
  pivot.name = 'Open circuit mV'
  mesh(
    pivot,
    new T.CylinderGeometry(0.0028, 0.007, 0.676, 10),
    new T.MeshBasicMaterial({ color: 0xaf270f }),
    0,
    0.338,
    0,
  )
  box(pivot, black, 0.021, 0.134, 0.013, 0, 0.056, 0.002)
  cap(pivot, brass, 0.044, 0.02, 0, 0, 0.014)
  cap(pivot, black, 0.032, 0.02, 0, 0, 0.025)
  for (const side of [-1, 1]) {
    for (const y of [-0.359, 0.358]) cap(g, brass, 0.021, 0.015, 0.806 * side, y, 0.342)
    for (let i = -4; i <= 4; i++) box(g, black, 0.097, 0.021, 0.02, 0.802 * side, 0.06 * i, 0.344)
  }
  viewport(g, w, h, 0.433)
  return pivot
}
function thermalCell(g, sign, mats) {
  const { graphite, black, brass, steel } = mats
  const head = group(g, 0.687 * sign, 0, 0.09)
  const fire = mat(0x372920, 0.69, 0.09)
  const winding = mat(0x817366, 0.52, 0.34)
  const hot = mat(0xf2d388, 0.4, 0.55)
  const surround = mat(0x6e6252, 0.86, 0.045)
  cap(head, graphite, 0.494, 0.352, 0, 0, -0.042)
  cap(head, steel, 0.483, 0.061, 0, 0, 0.13)
  ring(head, graphite, 0.449, 0.037, 0, 0, 0.171)
  ring(head, brass, 0.413, 0.012, 0, 0, 0.184)
  cap(head, surround, 0.39, 0.045, 0, 0, 0.146)
  cap(head, fire, 0.317, 0.026, 0, 0, 0.17)
  // A concentric furnace viewed through an inspection port.
  for (let i = 0; i < 4; i++) ring(head, winding, 0.211 + i * 0.029, 0.008, 0, 0, 0.187)
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) * PI * 0.2,
      x = 0.448 * sin(a),
      y = 0.448 * cos(a)
    cap(head, steel, 0.0155, 0.015, x, y, 0.211)
    box(head, black, 0.021, 0.004, 0.004, x, y, 0.219).rotation.z = 2.3 * i
  }
  const pin = group(head, 0, 0, 0.238)
  if (sign < 0) {
    bulb(pin, hot, 0.048, -0.038, 0, 0.003)
  } else {
    for (const y of [-0.109, 0.109]) {
      cap(pin, surround, 0.07, 0.053, 0, y, -0.017)
      ring(pin, hot, 0.049, 0.01, 0, y, 0.014)
      cap(pin, hot, 0.029, 0.028, 0, y, 0.013)
    }
  }
  const light = place(head, new T.PointLight(0xff832d, 0, 0.78), 0, 0, 0.313)
  const spread = mesh(
    head,
    new T.PlaneGeometry(1.3, 1.3),
    new T.ShaderMaterial({
      uniforms: { strength: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float strength;
    void main(){
      float r=length(q);
      float haze=exp(-r*r*11.)+.72*exp(-abs(r-.262)*28.);
      float star=exp(-r*9.-43.*abs(q.y));
      gl_FragColor=vec4(vec3(1.,.177,.037)*haze+vec3(1.,.63,.31)*star,.41*strength);
    }`,
    }),
    0,
    0,
    0.291,
  )
  spread.renderOrder = 3
  return {
    pin,
    paint(temp) {
      const a = Math.max(0, (temp - 445) / 1155),
        s = Math.pow(a, 1.47)
      fire.emissive.setRGB(1.5 * s, 0.19 * s * s, 0.008 * s)
      winding.emissive.setRGB(11 * s, 3.3 * s * s, 0.49 * s * s * s)
      hot.emissive.setRGB(4 * s, 1.23 * s * s, 0.25 * s * s * s)
      surround.emissive.setRGB(1.17 * s, 0.235 * s * s, 0.041 * s * s)
      spread.material.uniforms.strength.value = s
      light.intensity = 0.064 * s
    },
  }
}
export function coupleInstrument() {
  const root = new T.Group()
  root.rotation.set(0.119, -0.124, 0)
  const graphite = mat(0x283643),
    black = mat(0x0c1319, 0.48, 0.33),
    steel = mat(0xb8c2c7, 0.257),
    brass = mat(0xf2b978, 0.239)
  const materials = { graphite, black, steel, brass }
  const pivot = scaleHead(root, materials)
  const body = group(root, 0, -0.422, 0)
  box(body, black, 2.54, 1.214, 0.52, 0, 0, -0.186)
  box(body, graphite, 2.508, 1.202, 0.218, 0, 0, 0.012)
  box(body, steel, 2.46, 0.037, 0.397, 0, 0.62, -0.118)
  box(body, graphite, 1.322, 0.073, 0.299, 0, 0.666, -0.155)
  box(body, brass, 1.124, 0.015, 0.21, 0, 0.709, -0.18)
  for (const x of [-1, 1]) {
    box(body, black, 0.443, 0.097, 0.419, x * 0.876, -0.729, -0.044)
    box(body, steel, 0.48, 0.019, 0.424, x * 0.876, -0.682, -0.044)
    for (const y of [-1, 1]) cap(body, brass, 0.016, 0.013, x * 1.167, 0.523 * y, 0.127)
  }
  box(body, black, 2.502, 0.117, 0.522, 0, -0.63, -0.035)
  box(body, steel, 2.504, 0.024, 0.528, 0, -0.597, -0.035)
  plate(body, 'A', 0.078, 0.121, -0.496, -0.485, 0.15)
  plate(body, 'B', 0.078, 0.121, 0.496, -0.485, 0.15)
  const badge = plate(body, 'W5  /  W26', 0.614, 0.111, 0, -0.485, 0.147)
  const tied = plate(body, 'W5  /  W5', 0.603, 0.111, 0, -0.485, 0.147)
  const a = thermalCell(body, -1, materials),
    b = thermalCell(body, 1, materials)
  // The two takeoffs at B are insulated from each other. Return leads are
  // routed behind the panel and meet the meter through identical conductors.
  const strand = mat(0xb1c2d1, 0.36, 0.64)
  const lower = mat(0xb5aba7, 0.52, 0.64)
  for (const side of [-1, 1]) {
    const y = side * 0.109
    tube(body, side > 0 ? strand : lower, 0.019, [
      [-0.725, 0, 0.332],
      [-0.565, y * 0.963, 0.34],
      [-0.1, y, 0.353],
      [0.344, y, 0.344],
      [0.686, y, 0.345],
    ])
    const clip = group(body, 0, y, 0.299)
    box(clip, black, 0.172, 0.123, 0.075)
    box(clip, steel, 0.106, 0.099, 0.094, 0, 0, 0.021)
  }
  const defaults = { a: 1400, b: 100, same: false, seed: 0, selected: 0, mode: 'all', speed: 1 }
  const settings = { ...defaults }
  let q = 0
  function setThermal(s = {}) {
    for (const k of Object.keys(defaults)) settings[k] = s[k] ?? defaults[k]
  }
  function seek(t) {
    const f = coupleSample({ ...settings, t })
    q = f.t
    pivot.rotation.z = -f.voltage * 0.032
    a.paint(f.ta)
    b.paint(f.tb)
    if (badge) badge.visible = !f.same
    if (tied) tied.visible = f.same
    if (f.same) lower.color.copy(strand.color)
    else lower.color.setHex(0xb5aba7)
    lower.roughness = f.same ? strand.roughness : 0.52
  }
  seek(0)
  return {
    root,
    handle: { object: a.pin },
    seek,
    setThermal,
    labOptions: () => ({ thermal: { q, settings: { ...settings } } }),
    configureLab: ({ thermal } = {}) => setThermal(thermal?.settings),
    resetLab: () => setThermal(),
  }
}
