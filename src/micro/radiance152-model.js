import { s, pulse, seed, tau } from '../experiments/energy.js'
const { sin, cos, exp, pow, sqrt, PI, max, min } = Math
const clamp = (x) => max(0, min(1, x))

// A selected cycle starts in the lower state, which can itself be excited.
// The display envelope is smooth, but no population travels between levels.
export function lightPhase(t, power = 1, allowed = true) {
  const on = power > 0,
    upper = on && allowed && t >= 0.24 && t < 0.55
  return {
    upper,
    collision: on ? pulse(t, 0.14, 0.24, 0.247, 0.33) : 0,
    emission: on && allowed ? pulse(t, 0.546, 0.566, 0.585, 0.75) * s(t, 0.55, 0.566) : 0,
    flight: on && allowed ? clamp((t - 0.55) / 0.29) : 0,
    wave: on && allowed ? pulse(t, 0.55, 0.578, 0.814, 0.9) : 0,
    incoming: on ? pulse(t, 0, 0.04, 0.321, 0.472) : 0,
  }
}
// A symbolic transverse wave train. Crest spacing follows the selected
// wavelength on one scale and does not use the velocity of the animation.
export const spacing = (nm) => (0.345 * nm) / 550

// Hydrogen with a fixed nucleus, r in Bohr radii. Radial probability
// (up to normalization), including r² dr. Generalized Laguerre recurrence.
export function hWeight(n, l, r) {
  const z = (2 * r) / n,
    a = 2 * l + 1
  let prev = 0,
    poly = 1
  for (let j = 1; j <= n - l - 1; j++) {
    const next = ((2 * j - 1 + a - z) * poly - (j - 1 + a) * prev) / j
    prev = poly
    poly = next
  }
  return exp(-z) * pow(z, 2 * l + 2) * poly * poly
}
export function hRadial(n, l) {
  const num = 4096,
    step = (9 * n * n) / num,
    cdf = new Float64Array(num + 1)
  for (let i = 1; i <= num; i++) cdf[i] = cdf[i - 1] + hWeight(n, l, (i - 0.5) * step)
  return (u) => {
    let a = 0,
      b = num
    const x = clamp(u) * cdf[num]
    while (b - a > 1) {
      const mid = (a + b) >> 1
      if (cdf[mid] < x) a = mid
      else b = mid
    }
    return (a + (x - cdf[a]) / (cdf[b] - cdf[a] || 1)) * step
  }
}

export function molecularSites(key, label = '') {
  if (key === 'cu' && /CuH/.test(label))
    return [
      [-0.47, 0],
      [0.47, 0],
    ]
  if (key === 'cu')
    return [
      [-0.63, 0.06],
      [0.21, 0.06],
      [0.43, -0.38],
    ]
  if (key === 'ca')
    return [
      [-0.67, 0],
      [0.21, 0],
      [0.65, 0],
    ]
  return [
    [-0.6, 0],
    [0, 0],
    [0.6, 0],
  ]
}
// Select an example angular profile. Multi-electron terms and couplings
// cannot be recovered from a single angular momentum label.
export function profile(key, line, high, band = false) {
  if (band) return { sites: molecularSites(key, line.label), l: 0, n: 1 }
  if (key === 'h') return { h: true, n: high ? +(line.from.match(/[3-6]/)?.[0] || 3) : 2, l: high ? 2 : 1 }
  const label = high ? line.from : line.to
  const term = Array.from((label || '').matchAll(/(\d)([spdf])/g)).at(-1)
  if (key === 'cu' && Math.abs(line.nm - 510.55) < 0.1) return { l: 0, n: 1, composite: true }
  return { l: term ? 'spdf'.indexOf(term[2]) : high ? 1 : 0, n: term ? +term[1] : 3 }
}
export function angularWeight(l, x) {
  if (l === 0) return 1
  if (l === 1) return x * x
  if (l === 2) return (0.5 * (3 * x * x - 1)) ** 2
  return (0.5 * x * (5 * x * x - 3)) ** 2
}
// Hydrogen, real m=0. The other samples use a generic shell envelope.
// Vertices are stationary samples, not simulated electron trajectories.
export function cloudSamples(p, count, high) {
  const rng = seed(151990 + p.n * 57 + p.l * 199 + (high ? 13 : 1)),
    spots = new Float32Array(3 * count)
  const quantile = p.h ? hRadial(p.n, p.l) : null
  const radius = p.h ? quantile(0.918) : 1
  for (let j = 0; j < count; j++) {
    let mu
    do mu = 2 * rng() - 1
    while (angularWeight(p.l, mu) < rng())
    const phi = tau * rng(),
      m = sqrt(1 - mu * mu)
    // Schematic non-hydrogenic outer envelope.
    const r = p.h ? quantile(rng()) / radius : 0.13 + 0.295 * (rng() + rng() + rng()) + 0.21 * rng() ** 3
    let x = r * m * cos(phi),
      y = r * mu,
      z = r * m * sin(phi)
    if (p.sites) {
      const [sx, sy] = p.sites[j % p.sites.length]
      x = x * 0.43 + sx
      y = y * (high ? 0.54 : 0.38) + sy
      z *= 0.4
    }
    spots[j * 3] = x
    spots[j * 3 + 1] = y
    spots[j * 3 + 2] = z
  }
  return spots
}
