// A uniform biased photoconductor. x is lateral position. The vertical
// separation on screen is an energy key, never a transverse electric field.
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const ease = (x) => x * x * (3 - 2 * x)
const tau = 0.127
const total = 144
const spotAt = (spot, t) => (spot == null ? 0.08 + 0.84 * ease(clamp((t - 0.09) / 0.57)) : clamp(spot))
export const seX = (spot) => (spot - 0.5) * 2.12

// Impulse response convolved with a unit ramp. Exact at arbitrary seek times.
const ramp = (x) => (x > 0 ? x + tau * Math.expm1(-x / tau) : 0)
export function seleniumSample({ t = 0, bias = 1, intensity = 1, spot = null } = {}) {
  t = clamp(t)
  intensity = clamp(intensity)
  const field = clamp(bias, -1, 1)
  const light = intensity * clamp(Math.min((t - 0.09) / 0.06, (0.66 - t) / 0.06))
  const density = intensity * clamp((ramp(t - 0.09) - ramp(t - 0.15) - ramp(t - 0.6) + ramp(t - 0.66)) / 0.06)
  const darkCurrent = 0.025 * field
  const electronCurrent = 0.975 * 0.22 * density * field
  const holeCurrent = 0.975 * 0.78 * density * field
  const current = darkCurrent + electronCurrent + holeCurrent
  return {
    t,
    intensity,
    field,
    light,
    density,
    spot: spotAt(spot, t),
    darkCurrent,
    electronCurrent,
    holeCurrent,
    current,
    stage: t < 0.09 ? 'dark' : t < 0.19 ? 'generate' : t < 0.6 ? 'drift' : t < 0.84 ? 'decay' : 'tail',
  }
}

function random(index) {
  let i = Math.imul(index ^ 0xa341316c, 0x45d9f3b)
  i = Math.imul(i ^ (i >>> 16), 0x45d9f3b)
  return ((i ^ (i >>> 16)) >>> 0) / 4294967296
}

// Stratify photon arrival times by *integrated* light, including both ramps.
function arrival(q) {
  const area = q * 0.51
  return area < 0.03
    ? 0.09 + Math.sqrt(0.12 * area)
    : area > 0.48
      ? 0.66 - Math.sqrt(0.12 * (0.51 - area))
      : 0.12 + area
}
function walk(age, x0, z0, field, key, hole) {
  const trail = [[x0, z0]]
  const speed = field * (hole ? 2.73 : -0.77)
  const step = 0.006
  let x = x0,
    z = z0
  for (let j = 0; j * step < age; j++) {
    const a = clamp(age / step - j)
    const scale = hole ? 0.075 : 0.048
    x += a * (step * speed + scale * (random(key + 2 * j) - 0.5))
    z += a * scale * (random(key + 2 * j + 1) - 0.5)
    if (Math.abs(z) > 0.42) z = Math.sign(z) * (0.84 - Math.abs(z))
    // End an individual trace at its own collecting contact.
    if (Math.abs(x) >= 1.39) {
      trail.push([Math.sign(x) * 1.39, z])
      break
    }
    trail.push([x, z])
  }
  return trail
}
// One magnified occupancy example. Energy promotion and local recombination
// are symbolic. The electron filling the final vacancy need not be its parent.
function occupancy(t, field, intensity) {
  const direction = Math.sign(field) || 1
  const origin = field === 0 ? 0 : -3 * direction
  const route = field === 0 ? [0, 1, 0, -1, 0, 1, 0] : [0, 1, 2, 3, 4, 5, 6]
  const u = clamp((t - 0.16) / 0.54) * 6
  const step = Math.min(5, Math.floor(u))
  const from = origin + direction * route[step],
    to = origin + direction * route[step + 1]
  const fraction = ease(clamp((u - step - 0.19) / 0.67))
  const active = intensity > 0 && t >= 0.12 && t < 0.76
  return {
    active,
    from,
    to,
    fraction,
    electron: to + (from - to) * fraction,
    hole: from + (to - from) * fraction,
    lift: ease(clamp((t - 0.12) / 0.04)),
    fill: ease(clamp((t - 0.72) / 0.04)),
  }
}

export function seleniumFrame(s = {}) {
  const sample = seleniumSample(s)
  const { t, field, intensity } = sample
  const seed = s.seed | 0,
    selected = clamp(s.selected | 0, 0, total - 1)
  let activeCount = 0
  const pairs = Array.from({ length: total }, (_, id) => {
    const key = Math.imul(seed, 1640531527) + id * 2048
    const birth = id ? arrival((id - 1 + random(key)) / (total - 1)) : 0.35
    const end = birth + (id ? -tau * Math.log(1 - random(key + 1)) : 0.27)
    const active = (id ? random(key + 2) : 0) < intensity && t >= birth && t < end
    const x0 = seX(spotAt(s.spot, birth)) + (id ? (random(key + 3) - 0.5) * 0.33 : 0)
    const z0 = id ? (random(key + 4) - 0.5) * 0.74 : 0
    const age = t - birth
    if (active) activeCount++
    const electron = active ? walk(age, x0, z0, field, key + 32, false) : []
    const hole = active ? walk(age, x0, z0, field, key + 512, true) : []
    return { id, birth, end, active, x0, z0, electron, hole }
  })
  return {
    ...sample,
    mode: s.mode || 'all',
    seed,
    selected,
    total,
    pairs,
    activeCount,
    occupancy: occupancy(t, field, intensity),
  }
}
