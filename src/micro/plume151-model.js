import { s, seed } from '../experiments/energy.js'

// Same seven arrival centres and phase warp as the Ru dish. The model
// describes a visible front, not the kinetics of a particular formulation.
export const defaultOrigin = [-0.39, -0.15]
export const wavePeriod = 0.165,
  travel = 0.29
export const origins = [
  [0.42, 0.34, 0.18],
  [0.65, -0.67, 0.35],
  [-0.58, -0.68, 0.141],
  [0.74, 0.042, 0.259],
  [-0.18, 0.787, 0.19],
  [0.15, -0.47, 0.317],
]
export const probeX = (value) => 1.92 * (value - 0.5)
export function waveAt(t, x, y = 0, origin = defaultOrigin) {
  const u = x + 0.004 * Math.sin(y * 16 + t * 2) + 0.03 * Math.sin(y * 4 + t * 3)
  const v = y + 0.004 * Math.sin(x * 25 + t * 2) + 0.03 * Math.sin(x * 7 + t * 3)
  let d = Math.hypot(u - origin[0], v - origin[1])
  for (const [a, b, k] of origins) d = Math.min(d, Math.sqrt((u - a) ** 2 + (v - b) ** 2) + k)
  const age = t - travel * (0.034 + d * (1 + 0.1 * Math.sin(2.6 * v + u)))
  const phase = age / wavePeriod - Math.floor(age / wavePeriod)
  const gate = s(age, 0, 0.014)
  const crest = gate * s(phase, 0, 0.045) * (1 - s(phase, 0.058, 0.225))
  const tail = gate * s(phase, 0, 0.091) * (1 - s(phase, 0.091, 0.57))
  return { age, phase, crest, tail }
}

// Each molecule has a persistent bottom and lid site. Leaving does not
// require capture within the displayed time. Some molecules remain solid.
const random = seed(53151)
export const pairs = Array.from({ length: 288 }, (_, i) => {
  const u = i % 12,
    j = Math.floor(i / 12) % 6,
    k = Math.floor(i / 72)
  const order = ((i * 53 + 11) % 72) + 72 * k
  const start = 0.075 + 0.674 * (order / 288) ** 1.31 + 0.022 * random()
  const arrival = Math.max(0.322 + 0.361 * random(), start + 0.145 + 0.193 * random())
  const id = ((i * 59 + 31) % 72) + 72 * (3 - k)
  const site = (x, z, y) => [(x - 5.5) * 0.298, y, (z - 2.5) * 0.267]
  return {
    i,
    start,
    arrival,
    mobile: order < 244,
    seed: random(),
    phase: random() * Math.PI * 2,
    from: site(u, j, -1.29 - 0.191 * k),
    to: site(id % 12, Math.floor(id / 12) % 6, 1.29 + 0.191 * Math.floor(id / 72)),
  }
})
export const captureTime = (arrival, cold) => arrival + 0.365 * (1 - cold)
export function iodineState(t, cold = 0.85) {
  let bottom = 0,
    top = 0
  for (const m of pairs) {
    if (!m.mobile || t < m.start) bottom++
    else if (t >= captureTime(m.arrival, cold)) top++
  }
  return { bottom, top, gas: pairs.length - bottom - top }
}
// The curves interpolate the two sites using a bounded random-phase
// displacement. No claim that a molecule passes through the vessel once.
export function pairPose(m, t, cold, out) {
  const { from: a, to: b, phase: w } = m
  const u = m.mobile ? Math.max(0, Math.min(1, (t - m.start) / (captureTime(m.arrival, cold) - m.start))) : 0
  const g = s(u),
    f = Math.sin(g * Math.PI),
    q = (6 + m.seed * 12) * u + w
  out.set(
    a[0] + g * (b[0] - a[0]) + f * (0.45 * Math.sin(q) + 0.18 * Math.sin(q * 2)),
    a[1] + g * (b[1] - a[1]) + f * (0.43 * Math.cos(q * 2.2) + 0.13 * Math.sin(q * 4.03)),
    a[2] + g * (b[2] - a[2]) + f * 0.775 * Math.cos(q * 1.7),
  )
  return u
}
