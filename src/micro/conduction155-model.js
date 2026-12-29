// A dimensionless, low-field Drude response and an ensemble of persistent
// random flights. The animation exaggerates drift and stretches relaxation.
// Each random flight has an antithetic partner. This variance reduction
// removes finite-sample dc current in the absence of a field.
export const conductionCount = 252
export const conductionSteps = 360
export const conductor = [1, 0.348, 0.236]
const N = conductionCount,
  steps = conductionSteps,
  pitch = 3 * N
const { exp, min, max, floor, cos, sin, sqrt, PI } = Math
const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x))
const turnOn = 0.12
const driftScale = 0.56
const wrapped = (x) => x - floor(x + 0.5)
function response(t, bias, scatter) {
  const u = max(0, t - turnOn),
    tau = 0.015 / scatter,
    field = t >= turnOn ? bias : 0
  const relax = -Math.expm1(-u / tau)
  const current = (field / scatter) * relax
  const drift = -driftScale * (field / scatter) * (u - tau * relax)
  // J.E includes the kinetic energy of drift during turn-on. J²/σ goes
  // into the lattice. Convolve the latter with a one-pole thermal response.
  const T = 0.29,
    a = exp(-u / T)
  const kernel = (r) => (r * (a - exp(-u / r))) / (T - r)
  const power = field * current,
    heat = current * current * scatter
  const temperature = clamp(((bias * bias) / scatter) * (1 - a - 2 * kernel(tau) + kernel(0.5 * tau)))
  const c = clamp((temperature - 0.075) / 0.865)
  return { field, current, drift, power, heat, temperature, clear: c * c * (3 - 2 * c) }
}
export function conductionSample(s = {}) {
  const t = clamp(s.t ?? 0),
    bias = clamp(s.bias ?? 1, -1, 1),
    scatter = clamp(s.scatter ?? 1, 1, 3)
  const seed = clamp(Math.round(s.seed ?? 0), 0, 99)
  const stage = t < turnOn ? 'off' : t < 0.245 ? 'drift' : t < 0.6 ? 'heat' : 'clear'
  return { t, bias, scatter, seed, stage, ...response(t, bias, scatter) }
}
function random(seed) {
  let x = (32237693 + seed * 10567) >>> 0
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 4294967296
  }
}
function reflect(x, width) {
  return Math.abs(((((x + 1.5 * width) % (2 * width)) + 2 * width) % (2 * width)) - width) - 0.5 * width
}
let previous
function flights(seed, scatter) {
  if (previous?.seed === seed && previous.scatter === scatter) return previous
  const rand = random(seed),
    p = 1 - exp(-scatter / (steps * 0.015))
  const paths = new Float32Array((steps + 1) * pitch)
  const last = new Uint16Array((steps + 1) * N)

  const speed = 4.65 / steps
  for (let i = 0; i < N; i += 2) {
    const x0 = rand() - 0.5
    let x = x0,
      y = (rand() - 0.5) * conductor[1],
      z = (rand() - 0.5) * conductor[2]
    const dy = (rand() - 0.5) * conductor[1],
      dz = (rand() - 0.5) * conductor[2]
    let dx,
      vy,
      vz,
      hit = 0
    for (let j = 0; j <= steps; j++) {
      if (j === 0 || rand() < p) {
        const phi = 2 * PI * rand(),
          c = 2 * rand() - 1,
          r = sqrt(1 - c * c) * speed
        dx = c * speed
        vy = r * sin(phi)
        vz = r * cos(phi)
        hit = j
      }
      if (j) {
        x += dx
        y += vy
        z += vz
      }
      const k = j * pitch + i * 3
      paths[k] = x
      paths[k + 1] = reflect(y, conductor[1])
      paths[k + 2] = reflect(z, conductor[2])
      paths[k + 3] = -x
      paths[k + 4] = reflect(dy - y, conductor[1])
      paths[k + 5] = reflect(dz - z, conductor[2])
      last[j * N + i] = last[j * N + i + 1] = hit
    }
  }
  previous = { seed, scatter, paths, last }
  return previous
}
function crossings(run, bias) {
  if (run.bias === bias) return
  const { paths, scatter } = run
  const lr = new Uint32Array(steps + 1),
    rl = new Uint32Array(steps + 1),
    offset = new Float64Array(steps + 1)
  for (let j = 1; j <= steps; j++) {
    const delta = (offset[j] = response(j / steps, bias, scatter).drift)
    let right = lr[j - 1],
      left = rl[j - 1]
    for (let i = j * pitch; i < (j + 1) * pitch; i += 3) {
      const n = floor(paths[i] + delta) - floor(paths[i - pitch] + offset[j - 1])
      if (n === 1) right++
      if (n === -1) left++
    }
    lr[j] = right
    rl[j] = left
  }
  Object.assign(run, { bias, lr, rl, offset })
}
export function conductionFrame(s = {}) {
  const sample = conductionSample(s)
  const { t, seed, bias, scatter, drift } = sample
  const run = flights(seed, scatter)
  crossings(run, bias)
  const { paths, offset, last } = run
  const selected = clamp(Math.round(s.selected ?? 0), 0, N - 1)
  const mode = ['all', 'trace', 'drift'].includes(s.mode) ? s.mode : 'all'
  const f = t * steps,
    step = floor(f),
    fract = f - step,
    k0 = step * pitch,
    k1 = min(steps, step + 1) * pitch
  const points = new Float32Array(pitch),
    age = new Float32Array(N),
    bins = new Uint16Array(41)
  let lr = run.lr[step],
    rl = run.rl[step],
    rms = 0,
    mean = 0,
    selectedX
  for (let i = 0; i < N; i++) {
    const k = i * 3,
      j = k0 + k
    const x = paths[j] * (1 - fract) + paths[k1 + k] * fract + drift
    const displacement = x - paths[k]
    if (i === selected) selectedX = displacement
    bins[clamp(20 + Math.round(displacement * 20), 0, 40)]++
    mean += displacement / N
    rms += (displacement - drift) ** 2 / N
    const n = floor(x) - floor(paths[j] + offset[step])
    if (n === 1) lr++
    if (n === -1) rl++
    points[k] = wrapped(x)
    points[k + 1] = paths[j + 1] * (1 - fract) + paths[k1 + k + 1] * fract
    points[k + 2] = paths[j + 2] * (1 - fract) + paths[k1 + k + 2] * fract
    const hit = last[step * N + i]
    age[i] = hit ? (f - hit) / steps : 1
  }
  // A copy, not a view into the replay cache. Keep earlier positions for
  // the selected trace. Reject segments crossing the periodic seam in the trace renderer.
  const history = Math.min(step, mode === 'trace' ? 80 : 8)
  const trail = new Float32Array((history + 1) * pitch)
  for (let a = 0; a < history; a++) {
    const j = step - a
    for (let i = 0; i < pitch; i += 3) {
      const src = j * pitch + i,
        dst = (a + 1) * pitch + i
      trail[dst] = wrapped(paths[src] + offset[j])
      trail[dst + 1] = paths[src + 1]
      trail[dst + 2] = paths[src + 2]
    }
  }
  trail.set(points)
  return {
    ...sample,
    mode,
    selected,
    selectedX,
    mean,
    rms: sqrt(rms),
    lr,
    rl,
    total: N,
    step,
    points,
    age,
    trail,
    history,
    bins,
  }
}
export function clearConduction() {
  previous = undefined
}
