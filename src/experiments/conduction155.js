import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { conductionSample } from '../micro/conduction155-model.js'
import { opticalGlass } from './conduction155-glass.js'

function sheet(label, w, h) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.height = 96
  c.width = Math.round((96 * w) / h)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#e6f4ff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 80px ui-monospace, Menlo, monospace'
  ctx.fillText(label, c.width * 0.5, 50, c.width)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function conductionInstrument() {
  const root = new T.Group()
  function add(parent, item, x = 0, y = 0, z = 0) {
    parent.add(item)
    item.position.set(x, y, z)
    return item
  }
  const mesh = (g, geometry, mat, ...pos) => add(g, new T.Mesh(geometry, mat), ...pos)
  const box = (g, mat, w, h, d, ...pos) =>
    mesh(g, new RoundedBoxGeometry(w, h, d, 2, 0.15 * Math.min(0.27, w, h, d)), mat, ...pos)
  const disk = (g, mat, r, d, ...pos) => {
    const o = mesh(g, new T.CylinderGeometry(r, r, d, 48), mat, ...pos)
    o.rotation.x = Math.PI * 0.5
    return o
  }
  const metal = (color, roughness = 0.22, metalness = 0.91) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const lamp = (color) => new T.MeshBasicMaterial({ color })
  const alloy = metal(0xa1b3c9),
    steel = metal(0x4b596f, 0.24),
    black = metal(0x111827, 0.39, 0.44)
  const copper = metal(0xe3a170, 0.21),
    rubber = metal(0x070812, 0.79, 0.08),
    ice = metal(0x8dd9e7, 0.14, 0.57)
  const screw = (x, y, z) => {
    disk(root, steel, 0.039, 0.012, x, y, z)
    disk(root, alloy, 0.029, 0.017, x, y, z + 0.002)
    const hex = mesh(root, new T.CylinderGeometry(0.014, 0.014, 0.006, 6), rubber, x, y, z + 0.011)
    hex.rotation.x = Math.PI / 2
  }
  function mark(str, w, h, x, y, z) {
    const map = sheet(str, w, h)
    if (!map) return
    const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    mesh(root, new T.PlaneGeometry(w, h), m, x, y, z)
  }
  // Optical comparator in an anodised desktop instrument, positive terminal
  // on the left under a rightward field. Contacts span the entire short edge.
  const y = 0.124
  box(root, black, 2.96, 1.83, 0.212, 0, y, -0.082)
  box(root, steel, 2.92, 1.796, 0.041, 0, y, 0.038)
  box(root, rubber, 2.84, 1.728, 0.026, 0, y, 0.064)
  box(root, ice, 2.747, 1.691, 0.036, 0, y, 0.091)
  const glass = opticalGlass()
  mesh(root, new T.PlaneGeometry(2.682, 1.638), glass, 0, y, 0.11).name = 'ITO · optical target'
  const signs = []
  for (const s of [-1, 1]) {
    box(root, copper, 0.084, 1.68, 0.052, 1.37 * s, y, 0.116)
    box(root, alloy, 0.017, 1.66, 0.027, 1.339 * s, y, 0.133)
    box(root, steel, 0.069, 1.768, 0.17, 1.453 * s, y, 0.001)
    box(root, black, 0.025, 1.689, 0.067, 1.459 * s, y, 0.062)
    box(root, alloy, 2.79, 0.027, 0.061, 0, y + s * 0.858, 0.083)
    for (const k of [-1, 1]) {
      const yy = y + 0.717 * k
      box(root, steel, 0.118, 0.178, 0.047, 1.377 * s, yy, 0.142)
      screw(1.377 * s, yy, 0.168)
    }
    const indicator = add(root, new T.Group(), s * 1.367, y, 0.169)
    indicator.name = s < 0 ? 'ITO · left contact' : 'ITO · right contact'
    disk(indicator, alloy, 0.116, 0.045)
    disk(indicator, rubber, 0.099, 0.035, 0, 0, 0.018)
    const led = lamp(0x626a79)
    const minus = box(indicator, led, 0.109, 0.023, 0.011, 0, 0, 0.037)
    const plus = box(indicator, led, 0.023, 0.109, 0.011, 0, 0, 0.037)
    plus.name = 'polarity'
    signs.push({ s, plus, minus, led })
    box(root, black, 0.271, 0.091, 0.557, 1.17 * s, -1.084, 0.013)
    box(root, steel, 0.235, 0.023, 0.516, 1.17 * s, -1.05, 0.013)
    for (let i = 0; i < 14; i++)
      box(root, rubber, 0.021, 0.145, 0.018, s * (1.005 + 0.026 * i), y - 0.32, -0.195)
  }
  // Back plate and segmented power indicator are separate from the
  // physically transparent conductor. The colour target does not emit heat.
  box(root, black, 3.02, 0.304, 0.676, 0, -0.907, 0.006)
  box(root, steel, 2.98, 0.261, 0.042, 0, -0.91, 0.35)
  box(root, black, 2.939, 0.231, 0.038, 0, -0.91, 0.365)
  box(root, copper, 2.943, 0.012, 0.042, 0, -0.788, 0.349)
  for (const s of [-1, 1]) screw(1.39 * s, -0.91, 0.385)
  mark('ITO', 0.25, 0.127, -1.113, -0.91, 0.387)
  mark('In₂O₃:Sn', 0.494, 0.102, -0.63, -0.91, 0.387)
  box(root, rubber, 1.047, 0.152, 0.019, 0.266, -0.91, 0.388)
  const levels = Array.from({ length: 19 }, (_, i) => {
    const m = lamp(0x182030)
    box(root, m, 0.037, 0.096, 0.012, -0.187 + i * 0.05, -0.91, 0.401)
    return m
  })
  const rocker = add(root, new T.Group(), 1.086, -0.91, 0.4)
  box(rocker, alloy, 0.333, 0.184, 0.067)
  box(rocker, rubber, 0.302, 0.162, 0.069, 0, 0, 0.022)
  const key = box(rocker, steel, 0.271, 0.133, 0.076, 0, 0, 0.048)
  const stripe = lamp(0x798092)
  box(key, stripe, 0.022, 0.076, 0.008, 0.085, 0, 0.038)
  const handle = { object: rocker }
  const defaults = { bias: 1, scatter: 1, seed: 0, mode: 'all', selected: 0, speed: 1 }
  const settings = { ...defaults }
  let q = 0
  function setCharge(value = {}) {
    for (const k in defaults) settings[k] = value[k] ?? defaults[k]
  }
  function seek(t) {
    const f = conductionSample({ ...settings, t })
    q = f.t
    glass.uniforms.cleared.value = f.clear
    key.rotation.y = (f.field === 0 ? 1 : -1) * 0.183
    stripe.color.setHex(f.field === 0 ? 0x8796a5 : 0x62ffe6)
    for (const { s, plus, minus, led } of signs) {
      const voltage = -s * f.field
      minus.visible = voltage !== 0
      plus.visible = voltage > 0
      led.color.setHex(voltage > 0 ? 0xff8357 : voltage < 0 ? 0x65deff : 0x484d57)
    }
    levels.forEach((m, i) =>
      m.color.setHex(
        i < Math.round(f.power * levels.length) ? (i < 7 ? 0x55edf8 : i < 14 ? 0xffc04e : 0xff7e4e) : 0x1a2532,
      ),
    )
  }
  seek(0)
  return {
    root,
    handle,
    seek,
    setCharge,
    labOptions: () => ({ charge: { q, settings: { ...settings } } }),
    configureLab: ({ charge } = {}) => setCharge(charge?.settings),
    resetLab: () => setCharge(),
  }
}
