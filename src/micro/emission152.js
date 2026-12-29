import { atlas, sources } from './atlas152.js'
import { bands } from './bands152.js'
import observer from './observer152.json' with { type: 'json' }
import { titles } from './moments.js'

export const hc = 1239.841984332
export const clamp = (x) => Math.max(0, Math.min(1, x))
export const THz = (e) => e * 241.798924208
export const eV = (cm) => cm * hc * 1e-7
export const keys = ['h', 'he', 'ne', 'mix', 'rb', 'cs', 'li', 'na', 'k', 'b', 'ca', 'cu']
const channels = {
  h: [1, 656.285, 0.64, 'tube', 0.98],
  he: [2, 587.56, 0.73, 'tube', 1.02],
  ne: [10, 640.22, 0.63, 'tube', 1.045],
  mix: [10, 585.249, 0.59, 'globe', 1.16],
  rb: [37, 420.18, 0.68, 'flame', 1.2],
  cs: [55, 455.53, 0.66, 'flame', 1.2],
  li: [3, 670.7775, 0.445, 'flame', 1.34],
  na: [11, 588.995, 0.61, 'flame', 1.18],
  k: [19, 404.414, 0.456, 'flame', 1.12],
  b: [5, 546.5, 0.46, 'flame', 1.34],
  ca: [20, 616.2172, 0.53, 'flame', 1.34],
  cu: [29, 521.82, 0.468, 'flame', 1.34],
}
const observerRows = observer.xyz
export function xyz(nm) {
  const i = Math.floor(nm) - observer.first,
    f = nm - Math.floor(nm)
  if (i < 0 || nm > 830) return [0, 0, 0]
  return observerRows[i].map((x, k) => x + (observerRows[i + 1]?.[k] - x || 0) * f)
}
export function display([x, y, z]) {
  const rgb = [
    3.2404542 * x - 1.5371385 * y - 0.4985314 * z,
    -0.969266 * x + 1.8760108 * y + 0.041556 * z,
    0.0556434 * x - 0.2040259 * y + 1.0572252 * z,
  ]
  // Relative chromaticity after summation. Clip negative linear channels,
  // then scale as a group before applying the sRGB transfer curve.
  const scale = Math.max(...rgb, 1e-12)
  return (
    '#' +
    rgb
      .map((c) => {
        let a = clamp(c / scale)
        return Math.round(255 * (a < 0.0031308 ? 12.92 * a : 1.055 * a ** (1 / 2.4) - 0.055))
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  )
}
// A relative radiant-power experiment with two ideal monochromatic inputs.
// Keep XYZ values unnormalized until after addition. No source brightness is inferred.
export function mixLight(a, b, u) {
  const x = xyz(a),
    y = xyz(b)
  return display(x.map((v, i) => v * (1 - u) + u * y[i]))
}
export const tint = (nm) => (nm >= 780 ? '#b8c6df' : display(xyz(nm)))
export const nearest = (arr, nm) =>
  arr.reduce((k, v, i) => (Math.abs(v.nm - nm) < Math.abs(arr[k].nm - nm) ? i : k), 0)
const symbols = {
  h: 'H',
  he: 'He',
  ne: 'Ne',
  mix: 'Ne',
  rb: 'Rb',
  cs: 'Cs',
  li: 'Li',
  na: 'Na',
  k: 'K',
  b: 'B',
  ca: 'Ca',
  cu: 'Cu',
}
export const catalog = Object.fromEntries(
  keys.map((key) => {
    const [z, main, peak, kind, zoom] = channels[key],
      species = key === 'mix' ? 'ne' : key
    const data = [
      ...(atlas[species] || []),
      ...(bands[key] || []).map((d) => ({ ...d, band: true, energy: hc / d.nm })),
    ].sort((a, b) => a.nm - b.nm)
    const title =
      key === 'h'
        ? ['氢气光谱管', 'Hydrogen discharge']
        : key === 'ne'
          ? ['纯氖灯管', 'Neon discharge']
          : key === 'k'
            ? ['钾的紫焰', 'Potassium flare']
            : titles[z]
    const sample = key === 'h' || key === 'ne'
    return [
      key,
      {
        key,
        z,
        data,
        title,
        kind,
        zoom,
        peak,
        sample,
        main: nearest(data, main),
        symbol: symbols[species],
        url: sources[species],
      },
    ]
  }),
)
// Museum phase and micro time are separate clocks joined by a reversible landmark.
// The visible peak is held around the emission then the instrument runs to the end.
const times = [0, 0.24, 0.55, 0.68, 0.84, 1]
function interpolate(x, a, b) {
  const i = a.findIndex((p, j) => j > 0 && p >= x)
  if (i < 0) return 1
  return b[i - 1] + ((b[i] - b[i - 1]) * (x - a[i - 1])) / (a[i] - a[i - 1])
}
export function phaseAt(q, key, inverse = false) {
  const { peak } = catalog[key]
  const anchors = [0, peak * 0.47, peak * 0.91, peak, peak + (1 - peak) * 0.36, 1]
  return interpolate(clamp(q), inverse ? anchors : times, inverse ? times : anchors)
}
export const precision = (line, zoom = false) =>
  line.band ? (Number.isInteger(line.nm) ? 0 : 1) : zoom ? 4 : 2
export const format = (line, zoom = false) => line.nm.toFixed(precision(line, zoom))
// Incident energy in the centre-of-mass frame, with the emitter prepared
// in the selected lower state. One channel only, ignoring recoil and line width.
export function collision(line, input) {
  const allowed = input >= line.energy
  return {
    allowed,
    delta: allowed ? line.energy : 0,
    remaining: allowed ? input - line.energy : input,
    missing: allowed ? 0 : line.energy - input,
  }
}
export const stageAt = (t) => (t < 0.24 ? 0 : t < 0.55 ? 1 : t < 0.84 ? 2 : 3)

export function pairOf(data, i) {
  const q = data[i]
  let k = -1
  for (let j = 0; j < data.length; j++) {
    if (j === i || !!data[j].band !== !!q.band) continue
    if (k === -1 || Math.abs(data[j].nm - q.nm) < Math.abs(data[k].nm - q.nm)) k = j
  }
  return k < 0 ? i : k
}
export function windowFor(data, i, zoom) {
  const a = data[i].nm,
    b = data[pairOf(data, i)].nm
  if (!zoom) return [380, data.at(-1).nm > 780 ? 900 : 780]
  const r = Math.max(0.02, Math.abs(a - b) * 1.15)
  return [Math.max(380, (a + b) / 2 - r), Math.min(900, (a + b) / 2 + r)]
}
export const widthAt = (r) => 0.002 * 10 ** (3.75 * clamp(r))
export const response = (nm, centre, fwhm) => Math.exp(-4 * Math.LN2 * ((nm - centre) / fwhm) ** 2)
export function curveAt(data, nm, fwhm) {
  let y = 0
  for (const line of data) {
    const width = line.band ? Math.hypot(11, fwhm) : fwhm
    if (Math.abs(nm - line.nm) < width * 3) y += response(nm, line.nm, width)
  }
  return y
}
export const why = {
  h: [
    '从 n = 2 出发，用 2.20 eV 分别试试红线和蓝绿线。哪一次碰撞有足够的能量？',
    'Start at n = 2 and try 2.20 eV. Which line can this collision excite, red or blue-green?',
  ],
  he: [
    '氦有两个电子。自旋耦合和电子间作用让能级结构明显不同于氢。',
    'Helium has two electrons. Their interaction and spin coupling change the level pattern.',
  ],
  ne: [
    '许多氖线集中在橙红区。发光后，原子仍可处在激发态。',
    'Many neon lines lie in the orange and red. The atom can remain excited after emission.',
  ],
  mix: [
    '点击或拖动玻璃球聚拢放电。光丝来自许多次碰撞，这里只分析其中的中性氖。',
    'Touch the glass to concentrate the discharge. Each filament involves many collisions. Only neutral neon is shown here.',
  ],
  rb: [
    '放大 420 nm 附近的紫色双线。切到 795 nm 时，探测器仍可见信号。',
    'Resolve the violet pair near 420 nm. A detector can also register the line near 795 nm.',
  ],
  cs: [
    '铯的两条蓝线来自精细结构分裂的上能级。下能级相同，能差略有区别。',
    'Two blue lines start in different fine-structure states and end at a common lower level.',
  ],
  li: [
    '肉眼看到的绯红色里，670.8 nm 附近藏着两条很近的锂线。试试放大。',
    'The crimson flame hides two closely spaced lithium lines near 670.8 nm. Zoom in to separate them.',
  ],
  na: [
    '水面上的黄焰中，钠的两条 D 线仅相隔约 0.60 nm。把仪器带宽调小。',
    'The two sodium D lines are about 0.60 nm apart. Narrow the instrument width to separate them.',
  ],
  k: [
    '钾的近紫线与深红边缘线相距很远。眼睛对这两个区域都不太敏感。',
    'Potassium has lines in the violet and at the deep red edge. Human vision is less sensitive at both extremes.',
  ],
  b: [
    'BO₂ 的电子态中还有振动和转动能级。许多相邻跃迁聚成可见光带。',
    'BO₂ has vibrational and rotational structure. Many closely spaced transitions form a band.',
  ],
  ca: [
    '比较 610、612、616 nm 三条共用上能级的钙线。含钙分子带也可能参与焰色。',
    'The 610, 612 and 616 nm lines share an upper level. Molecular bands may also contribute to this flame.',
  ],
  cu: [
    '蓝绿焰受火焰条件和化合物影响。比较中性铜原子线和含铜分子带。',
    'Flame conditions and compounds affect the blue-green colour. Compare atomic Cu with molecular bands.',
  ],
}
