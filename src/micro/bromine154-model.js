// Dilute Br₂ tracers in a quiescent carrier. Units of length = full cell length.
// A coarse increment represents many collisions. No drift toward dilute regions.
// Model, analytic solution and sampling limitations in docs/atomic-world/bromine154.md.
export const brCount = 400
export const brSteps = 480
export const brCell = [1, 0.57, 0.4]
const n = brCount
const stride = 3 * n
const maxSteps = brSteps * 2
const spread = 0.36
const sigma = Math.sqrt((2 * spread) / brSteps)
const { floor, min, max, sin, PI, exp, round } = Math
const clamp = (x, lo, hi) => max(lo, min(hi, x))
const uniform = (seed) => {
  let state = (seed + 154035) | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let v = Math.imul(state ^ (state >>> 15), 1 | state)
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}

// Even extension through each reflecting boundary. Unfolded positions permit
// interpolation up to the wall and back, and a different initial partition
// without drawing new, incomparable random kicks for the same tracer.
const fold = (u, d = 1) => d - Math.abs(u - 2 * d * floor(u / (2 * d)) - d)
function walk(seed) {
  const rand = uniform(seed)
  const p = new Float32Array((maxSteps + 1) * stride)
  for (let j = 0; j < stride; j += 3) {
    p[j] = rand() * 0.5
    p[j + 1] = rand() * brCell[1]
    p[j + 2] = rand() * brCell[2]
  }
  const lr = new Uint32Array(maxSteps + 1)
  const rl = new Uint32Array(maxSteps + 1)
  let filled = 0,
    counted = 0,
    cut = -1
  function ensure(step, initialLeft) {
    // Pairs of independent normal variates via the polar method.
    for (let j = filled * stride; j < step * stride; j += 2) {
      let u, v, r
      do {
        u = 2 * rand() - 1
        v = 2 * rand() - 1
        r = u * u + v * v
      } while (r >= 1 || !r)
      const s = sigma * Math.sqrt((-2 * Math.log(r)) / r)
      p[j + stride] = p[j] + u * s
      p[j + stride + 1] = p[j + 1] + v * s
    }
    filled = max(filled, step)
    if (cut !== initialLeft) {
      cut = initialLeft
      counted = 0
    }
    for (let k = counted; k < step; k++) {
      let a = lr[k],
        b = rl[k]
      for (let i = 0, j = k * stride; i < n; i++, j += 3) {
        const shift = i < cut ? 0 : 0.5
        const l = fold(p[j] + shift) < 0.5
        const r = fold(p[j + stride] + shift) < 0.5
        if (l !== r) l ? a++ : b++
      }
      lr[k + 1] = a
      rl[k + 1] = b
    }
    counted = max(counted, step)
  }
  function read(u, points = null) {
    const k = floor(u)
    const f = u - k
    let a = lr[k],
      b = rl[k]
    for (let i = 0, j = k * stride; i < n; i++, j += 3) {
      const x0 = p[j] + (i < cut ? 0 : 0.5)
      const x = fold(f ? x0 + f * (p[j + stride] - p[j]) : x0)
      const wasLeft = fold(x0) < 0.5
      if (wasLeft && x >= 0.5) a++
      if (!wasLeft && x < 0.5) b++
      if (points) {
        points[3 * i] = x
        for (let axis = 1; axis <= 2; axis++) {
          const z = j + axis
          points[3 * i + axis] = fold(f ? p[z] + f * (p[z + stride] - p[z]) : p[z], brCell[axis])
        }
      }
    }
    return [a, b]
  }
  function trail(i, u) {
    const path = []
    for (let j = i * 3; j <= floor(u) * stride + i * 3; j += stride)
      path.push([fold(p[j] + (i < cut ? 0 : 0.5)), fold(p[j + 1], brCell[1]), fold(p[j + 2], brCell[2])])
    return path
  }
  function crossings(u) {
    const hits = []
    // Up to four sampling intervals. Interpolate the position and time at
    // the plane, discarding any future hit within the current partial step.
    for (let k = max(0, floor(u) - 4); k < Math.ceil(u); k++) {
      for (let i = 0, j = k * stride; i < n; i++, j += 3) {
        const shift = i < cut ? 0 : 0.5
        const a = fold(p[j] + shift)
        const b = fold(p[j + stride] + shift)
        if (Math.min(a, b) >= 0.5 || Math.max(a, b) < 0.5) continue
        const f = (0.5 - a) / (b - a)
        const age = u - k - f
        if (age < 0 || age >= 4) continue
        const at = (d) => fold(p[j + d] + f * (p[j + d + stride] - p[j + d]), brCell[d])
        hits.push({ i, age, y: at(1), z: at(2), dir: a < b ? 1 : -1 })
      }
    }
    return hits
  }
  return { seed, ensure, read, trail, crossings }
}

// Integrate the no-flux cosine expansion *over each bin*. This conserves mass
// and stays meaningful even when the initial step is sharper than one bin.
export function bromineExpected(t, left = 1, rate = 1, bins = 20) {
  const a = 2 * left - 1
  const tau = spread * t * rate
  const values = Array(bins).fill(n / bins)
  if (a === 0) return values
  if (tau === 0) return values.map((v, i) => v * (1 + a * clamp(bins - 2 * i - 1, -1, 1)))
  const last = min(4095, Math.ceil(Math.sqrt(32 / (PI * PI * tau))))
  for (let k = 1; k <= last; k += 2) {
    const f = k * PI
    const coeff = (n * 4 * a * (k % 4 === 1 ? 1 : -1) * exp(-f * f * tau)) / (f * f)
    let previous = 0
    for (let i = 0; i < bins; i++) {
      const next = i + 1 === bins ? 0 : sin((f * (i + 1)) / bins)
      values[i] += coeff * (next - previous)
      previous = next
    }
  }
  return values.map((v) => max(0, v))
}

let lastWalk
export function bromineFrame(s = {}) {
  const t = clamp(s.t ?? 0, 0, 1)
  const rate = clamp(s.rate ?? 1, 0.25, 2)
  const seed = clamp(s.seed | 0, 0, 99)
  const selected = clamp(s.selected | 0, 0, n - 1)
  const initialLeft = round(n * clamp(s.left ?? 1, 0, 1))
  const u = brSteps * t * rate
  const recentStart = max(0, t - 0.05)
  if (lastWalk?.seed !== seed) lastWalk = walk(seed)
  lastWalk.ensure(Math.ceil(u), initialLeft)
  const points = new Float64Array(stride)
  const [lr, rl] = lastWalk.read(u, points)
  const [startLR, startRL] = lastWalk.read(brSteps * recentStart * rate)
  const recentLR = lr - startLR,
    recentRL = rl - startRL
  const profile = Array(20).fill(0)
  for (let i = 0; i < points.length; i += 3)
    profile[min(profile.length - 1, floor(points[i] * profile.length))]++
  const expected = bromineExpected(t, initialLeft / n, rate)
  const left = profile.slice(0, 10).reduce((a, b) => a + b, 0)
  const expectedLeft = expected.slice(0, 10).reduce((a, b) => a + b, 0)
  const mode = s.mode ?? 'all'
  const trail = mode === 'trace' ? lastWalk.trail(selected, u) : []
  if (mode === 'trace' && u !== floor(u)) trail.push(Array.from(points.slice(3 * selected, 3 * selected + 3)))
  return {
    t,
    q: t,
    rate,
    seed,
    mode,
    selected,
    selectedX: points[selected * 3],
    initialLeft,
    total: n,
    left,
    right: n - left,
    profile,
    expected,
    expectedLeft,
    expectedNet: initialLeft - expectedLeft,
    lr,
    rl,
    net: lr - rl,
    recentStart,
    recentLR,
    recentRL,
    recentNet: recentLR - recentRL,
    tau: spread * rate * t,
    step: u,
    points,
    trail,
    hits: lastWalk.crossings(u),
  }
}

// Keep one realisation available for fast backward scrubbing while mounted.
export function clearBromine() {
  lastWalk = undefined
}
let historyKey, history
export function bromineHistory(s = {}) {
  const rate = clamp(s.rate ?? 1, 0.25, 2)
  const seed = clamp(s.seed | 0, 0, 99)
  const initialLeft = round(n * clamp(s.left ?? 1, 0, 1))
  const key = [rate, seed, initialLeft].join('/')
  if (key === historyKey) return history
  if (lastWalk?.seed !== seed) lastWalk = walk(seed)
  lastWalk.ensure(Math.ceil(brSteps * rate), initialLeft)
  history = Array.from({ length: 121 }, (_, i) => {
    const t = i / 120
    const [lr, rl] = lastWalk.read(brSteps * t * rate)
    const expectedNet = initialLeft - bromineExpected(t, initialLeft / n, rate, 2)[0]
    return { t, net: lr - rl, expectedNet }
  })
  historyKey = key
  return history
}
