// Non-relativistic, fixed nucleus, Z=1. Distances in a₀. The polar axis
// is the physical z axis (Three.js Y). Condon–Shortley real 2p_z.
const tau = 2 * Math.PI
const p = 1 / Math.sqrt(32)
export const beatAttoseconds = (tau / (3 / 8)) * 24.188843265864
export const orbitals = ['1s', '2s', '2p', 'mix']

// Integrated over z>0 for (1s + e^(-i phase) 2p_z) / sqrt(2).
export function upperProbability(phase) {
  return 0.5 + ((6 * p) / 1.5 ** 4) * Math.cos(phase)
}
export function density(orbital, r, z, phase = 0) {
  const a = Math.exp(-r),
    b = p * (orbital === '2s' ? 2 - r : z) * Math.exp(-r / 2)
  const d =
    orbital === '1s' ? a * a : orbital === 'mix' ? 0.5 * (a * a + b * b) + a * b * Math.cos(phase) : b * b
  return Math.max(d, 0) / Math.PI
}

// Angle-integrated shell probability density; the interference term is odd in z.
export function radial(orbital, r) {
  const e = Math.exp(-r),
    d = r * r * e
  const s = 4 * d * e,
    b = (d * r * r) / 24
  if (orbital === '1s') return s
  if (orbital === '2s') return (d * (2 - r) ** 2) / 8
  if (orbital === 'mix') return (s + b) / 2
  return b
}

// Independent positions, not stochastic orbits. Erlang radii and directional
// inverse CDF include r² dr and sin θ dθ. No arbitrary outer cutoff.
export function sample(orbital, phase, random, target) {
  let r, mu
  for (;;) {
    const candidate = orbital === 'mix' ? (random() < 0.5 ? '1s' : '2p') : orbital
    const three = candidate === '1s' || (candidate === '2s' && random() < 0.25)
    let product = 1
    for (let i = 0; i < (three ? 3 : 5); i++) product *= 1 - random()
    r = -Math.log(product) / (candidate === '1s' ? 2 : 1)
    // 2s proposal ∝ (r⁴ + 4r²) exp(-r)
    if (candidate === '2s' && random() * (r * r + 4) > (r - 2) ** 2) continue
    mu = 2 * random() - 1
    if (candidate === '2p') mu = Math.cbrt(mu)
    if (orbital === 'mix') {
      const a = Math.exp(-r / 2),
        b = p * r * mu
      if (random() > 0.5 + (a * b * Math.cos(phase)) / (a * a + b * b)) continue
    }
    break
  }
  const t = tau * random(),
    xy = r * Math.sqrt(1 - mu * mu)
  target[0] = xy * Math.cos(t)
  target[1] = r * mu
  target[2] = -xy * Math.sin(t)
  return target
}

// Exact cumulative mass inside a sphere, in the same units as radial().
export function enclosed(orbital, r) {
  const e = Math.exp(-r),
    r2 = r * r
  const core = e * (1 + r + r2 / 2)
  const s = 1 - e * e * (1 + 2 * r + 2 * r2)
  const p = 1 - core - e * ((r2 * r) / 6 + (r2 * r2) / 24)
  if (orbital === '1s') return s
  if (orbital === '2s') return 1 - core - (e * r2 * r2) / 8
  if (orbital === 'mix') return (s + p) / 2
  return p
}
