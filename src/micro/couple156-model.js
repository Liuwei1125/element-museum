// Type C (W–5% Re versus W–26% Re), 0 °C reference.
// Millivolts at 100 °C intervals adapted from OMEGA's Type C reference
// tables, pp. 1–2. Source and interpolation checks in couple156.md.
const knots = [
  0, 1.451, 3.09, 4.865, 6.732, 8.657, 10.609, 12.559, 14.494, 16.398, 18.26, 20.071, 21.825, 23.52, 25.155,
  26.729, 28.243,
]
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ease = (x) => x * x * (3 - 2 * x)
const last = knots.length - 1
// Estimate slopes from the centred five-point stencil where available.
// Near either endpoint, differentiate the nearest four-point cubic.
const slope = knots.map((x, i) => {
  if (i >= 2 && i <= last - 2) return (knots[i - 2] - 8 * knots[i - 1] + 8 * knots[i + 1] - knots[i + 2]) / 12
  const sign = i < 2 ? 1 : -1
  const [a, b, c, d] = sign === 1 ? knots : knots.slice(-4).reverse()
  const edge = i === 0 || i === last
  return (sign * (edge ? -11 * a + 18 * b - 9 * c + 2 * d : -2 * a - 3 * b + 6 * c - d)) / 6
})

// Cubic Hermite: exact at knots and continuous first derivative.
export function typeC(celsius) {
  const q = clamp(celsius / 100, 0, last)
  const k = Math.min(Math.floor(q), last - 1),
    u = q - k
  return knots[k] + (knots[k + 1] - knots[k]) * ease(u) + u * (1 - u) * ((1 - u) * slope[k] - u * slope[k + 1])
}
export function coupleSample(s = {}) {
  const t = clamp(s.t ?? 0)
  const ramp = ease(clamp((t - 0.1) / 0.5))
  const temp = (target) => 20 + (clamp(target, 0, 1600) - 20) * ramp
  const ta = temp(s.a ?? 1400),
    tb = temp(s.b ?? 100),
    same = !!s.same
  const emfA = same ? 0 : typeC(ta),
    emfB = same ? 0 : typeC(tb)
  return {
    t,
    q: t,
    ta,
    tb,
    delta: ta - tb,
    emfA,
    emfB,
    voltage: emfA - emfB,
    same,
    current: 0,
    power: 0,
    stage: t < 0.1 ? 'equal' : t < 0.6 ? 'ramp' : 'hold',
    total: 144,
    selected: clamp(s.selected | 0, 0, 143),
    seed: s.seed | 0,
    mode: s.mode || 'all',
  }
}
// Voltage between two hypothetical isothermal taps at a common fraction x.
// The profile assumes a uniform axial temperature gradient in each arm.
export function tapVoltage(f, x) {
  if (f.same || x <= 0) return 0
  if (x >= 1) return f.voltage
  return f.emfA - typeC(f.ta - x * f.delta)
}
function noise(v) {
  v = Math.imul(v ^ (v >>> 16), 0x21f0aaad)
  v = Math.imul(v ^ (v >>> 15), 0x735a2d97)
  return ((v ^ (v >>> 15)) >>> 0) / 2147483648 - 1
}
// A few persistent flights from the equilibrium electron population.
// Paired fluctuations in each wire enforce zero ensemble drift at open circuit.
// Reflections mark the ends of the sampled segment, not literal tunnel walls.
const steps = 256
function flights(seed) {
  const paths = new Float32Array((steps + 1) * 72 * 3)
  for (let i = 0; i < 72; i++) {
    const h = 997 * seed + 1231 * i
    let x = noise(h),
      y = noise(h + 1),
      z = noise(h + 2)
    for (let j = 0; j <= steps; j++) {
      const k = ((steps + 1) * i + j) * 3,
        b = h + 3 * j + 3
      if (j) {
        x += noise(b) * 0.07
        y += noise(b + 1) * 0.55
        z += noise(b + 2) * 0.55
      }
      const fold = (a) => 1 - Math.abs(((((a + 1) % 4) + 4) % 4) - 2)
      paths[k] = fold(x)
      paths[k + 1] = fold(y)
      paths[k + 2] = fold(z)
    }
  }
  return { paths, seed }
}
let cache
export function couplePoint(f, id, time = f.t) {
  if (cache?.seed !== f.seed) cache = flights(f.seed)
  const v = clamp(time) * steps,
    k = Math.min(Math.floor(v), steps - 1)
  const idx = ((steps + 1) * (id >> 1) + k) * 3
  const paths = cache.paths
  const at = (d) => paths[idx + d] + (v - k) * (paths[idx + d + 3] - paths[idx + d])
  const sign = id % 2 ? 1 : -1,
    leg = id < 72 ? 1 : -1
  return [sign * at(0), leg + sign * at(1) * 0.22, sign * at(2) * 0.22]
}
export function coupleFrame(s = {}) {
  const f = coupleSample(s)
  const points = Array.from({ length: f.total }, (_, i) => couplePoint(f, i))
  return { ...f, points }
}
