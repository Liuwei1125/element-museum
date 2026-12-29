// A representative sample in each semiconductor, not a census of microscopic
// states. The vertical coordinate is periodic across the visible bulk window.
// Distinguish a trajectory's continuous displacement from its displayed image.
const { max, min, floor, abs, sqrt, cos, sin, PI } = Math
export const legCount = 160
export const arm = 0.644,
  length = 1.596,
  span = 0.704,
  depth = 0.51
export const flightSteps = 264
const stride = legCount * 3
export const driftScale = 4.7
const wrap = (x) => x - floor(x + 0.5)
const fold = (x, width) => width * (0.5 - 2 * abs(wrap((x / width) * 0.5 - 0.25)))
let saved

// Persistent random flights plus antithetic partners with the opposite
// longitudinal fluctuation, separately within each leg. Independently
// reorient the transverse velocities at each collision.
function flights(seed) {
  if (saved && saved.seed === seed) return saved
  const a = new Float32Array((flightSteps + 1) * stride)
  let x = (seed | 0) ^ 0x3a8b091a
  function random() {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 4294967296
  }
  for (let i = 0; i < legCount; i += 2) {
    let y = 0
    const first = [random() - 0.5, random() - 0.5]
    const px = [(random() - 0.5) * span, (random() - 0.5) * span]
    const pz = [(random() - 0.5) * depth, (random() - 0.5) * depth]
    let vx, vz, vy
    for (let j = 0; j <= flightSteps; j++) {
      if (!j || random() < 0.31) {
        const v = 10.2 / flightSteps
        const c = 2 * random() - 1,
          r = v * sqrt(1 - c * c)
        const theta = [2 * PI * random(), 2 * PI * random()]
        vx = theta.map((u) => r * cos(u))
        vz = theta.map((u) => r * sin(u))
        vy = (c * v) / length
      }
      if (j) y += vy
      for (let p = 0; p < 2; p++) {
        const k = j * stride + 3 * (i + p)
        if (j) {
          px[p] += vx[p]
          pz[p] += vz[p]
        }
        a[k] = fold(px[p], span) + (i < legCount / 2 ? -arm : arm)
        a[k + 1] = first[p] + (p === 0 ? y : -y)
        a[k + 2] = fold(pz[p], depth)
      }
    }
  }
  saved = { seed, a }
  return saved
}
export function clearLegs() {
  saved = null
}

// World y points UP. A positive flux is downward from A to B in BOTH legs.
// integral is the shared clock's integral of normalized carrier flux.
export function legPositions(f, pts = new Float32Array(stride), shift = new Float32Array(legCount)) {
  const { a } = flights(f.seed | 0)
  const u = min(flightSteps, max(0, f.t * flightSteps)),
    i = floor(u),
    frac = u - i
  const k0 = i * stride,
    k1 = min(i + 1, flightSteps) * stride
  const drift = driftScale * f.integral
  for (let j = 0; j < legCount; j++) {
    const k = j * 3,
      p = k0 + k,
      q = k1 + k
    const y = a[p + 1] * (1 - frac) + a[q + 1] * frac - drift
    pts[k] = a[p] * (1 - frac) + a[q] * frac
    pts[k + 1] = length * wrap(y)
    pts[k + 2] = a[p + 2] * (1 - frac) + a[q + 2] * frac
    shift[j] = a[k + 1] - y
  }
  return { pts, shift, drift }
}
export function legDirections(f) {
  return {
    n: f.net,
    p: f.net,
    nCurrent: -f.net,
    pCurrent: f.net,
    loadToLeft: f.net,
    thermal: f.drive,
    electric: f.counter,
    pPolarity: Math.sign(f.voltage),
  }
}
