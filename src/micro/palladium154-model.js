// Half-cell coordinates. The free Pd(100) face lies at y=0. Negative y is
// inside the metal. Pd and octahedral H sites occupy complementary fcc nets.
const { abs, min, max, cos, sin, floor } = Math
const clamp = (x) => max(0, min(1, x))
const smooth = (a, b, x) => {
  const p = clamp((x - a) / (b - a))
  return p * p * (3 - 2 * p)
}
const sq = (x) => x * x
const d2 = (a, b) => sq(a.x - b.x) + sq(a.y - b.y) + sq(a.z - b.z)
export const pdHost = []
const holes = []
for (let y = 0; y >= -5; y--)
  for (let z = -3; z <= 3; z++)
    for (let x = -5; x <= 5; x++) {
      if ((x + y + z) % 2 === 0) pdHost.push({ x, y, z })
      else if (abs(x) < 5 && abs(z) < 3 && y > -5) holes.push({ x, y, z })
    }
export const octahedra = holes.map((s, i) => ({
  ...s,
  i,
  // Count the Pd defining the hollow in the surface plane only.
  pd: pdHost.flatMap((p, j) => (d2(p, s) === 1 && (s.y || !p.y) ? [j] : [])),
  near: holes.flatMap((p, j) => (d2(s, p) === 2 ? [j] : [])),
}))
const contacts = [
  [0, 1, -1, 2],
  [2, -1, 3, 0],
  [-4, 1, -3, 0],
  [4, -1, 3, -2],
  [-2, -1, -1, -2],
  [0, -1, 1, -2],
  [4, 1, 3, 2],
  [-2, 1, -3, 2],
  [2, 1, 1, 2],
  [-4, -1, -3, -2],
].map(([x, z, X, Z]) =>
  [
    [x, z],
    [X, Z],
  ].map(([u, v]) => holes.findIndex((p) => !p.y && p.x === u && p.z === v)),
)
const total = contacts.length * 2
const steps = 24
const start = 0.242,
  end = 0.848
const knot = (k) => start + ((end - start) * k) / steps
const plans = new Map()

// A fixed set of illustrative, collision-free jump sequences. Endpoint
// conditioning guarantees a complete gas -> metal -> gas cycle in finite
// screen time. This is neither a rate law nor a diffusion coefficient fit.
function paths(n) {
  if (plans.has(n)) return plans.get(n)
  let seed = 87069
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (i, j) => holes[contacts[i][1]].x - holes[contacts[j][1]].x,
  )
  const blocked = Array.from({ length: steps + 1 }, () => new Set())
  const routes = []
  for (let id = 0; id < n * 2; id++) {
    const pair = id >> 1,
      side = id % 2
    // An atom can leave with a *different* partner after diffusion.
    const out = side ? order[(order.indexOf(pair) + 1) % n] : pair
    const src = contacts[pair][side],
      dst = contacts[out][side]
    const first = 1 + floor((6 * (id + 0.1)) / 20)
    const last = steps - 1 - floor((6 * ((out * 2 + side + 3) % 20)) / 20)
    const table = []
    // Backward dynamic program over allowed nearest-neighbour hops with
    // site exclusion, staggered residence times and no edge swaps.
    for (let k = last + 1; k >= first; k--) {
      const row = (table[k] = [])
      if (k === last + 1) {
        row[dst] = { score: 0 }
        continue
      }
      for (const a of octahedra) {
        if (
          !a.y ||
          blocked[k].has(a.i) ||
          (k === first && blocked[k - 1].has(a.i)) ||
          (k === last && blocked[k + 1].has(a.i))
        )
          continue
        const next = table[k + 1]
        let top = -Infinity,
          best
        for (const j of [...a.near, a.i]) {
          if (!next[j] || (k < last && (blocked[k + 1].has(a.i) || blocked[k].has(j)))) continue
          const dwell = j === a.i ? 0.39 : 0
          const middle = k >= 8 && k <= 16 ? 1 : 0
          const deep = id === 0 ? 0.25 : 0.025
          const score = next[j].score + random() + dwell - middle * deep * a.y
          if (score > top) {
            top = score
            best = j
          }
        }
        if (best != null) row[a.i] = { score: top, next: best }
      }
    }
    const path = Array(steps + 1).fill(src)
    let j = octahedra[src].near
      .filter((j) => table[first][j])
      .sort((a, b) => table[first][b].score - table[first][a].score)[0]
    if (j == null) throw Error('No free palladium interstitial route')
    for (let k = first; k <= last; k++) {
      path[k] = j
      blocked[k].add(j)
      j = table[k][j].next
    }
    path.fill(dst, last + 1)
    const offset = Array.from({ length: steps }, () => 0.045 + 0.42 * random())
    routes.push({ path, offset, out })
  }
  plans.set(n, routes)
  return routes
}

function hydrogen(t, id, plan) {
  const incoming = t < 0.55
  const pair = incoming || !plan ? id >> 1 : plan.out
  const side = id % 2
  const contact = contacts[pair]
  const a = holes[contact[0]],
    b = holes[contact[1]]
  const moment = incoming ? 0.113 + pair * 0.011 : 0.947 - ((pair + 3) % 10) * 0.0084
  const dt = (t - moment) * (incoming ? 1 : -1)
  const separation = plan ? smooth(-0.018, 0.018, dt) : 0
  const gas = !plan || dt < 0
  const phase = pair * 7.27
  const approach = plan ? smooth(incoming ? -0.101 : -0.052, -0.014, dt) : 0
  const turn = plan ? (1 - approach) * ((t - moment) * 46 + 2.5 * sin(phase)) : t * 53 + phase
  const r = (side ? 1 : -1) * 0.211
  // Centres of the ten representative H₂ molecules remain in the field
  // of view. Inactive pairs stay in the gas throughout the cycle.
  const dy = 3.19 + 0.59 * cos(phase + 11 * t) + 0.49 * sin(2 * phase + 9 * t)
  const near = 1 - approach
  let x =
    (a.x + b.x) * 0.5 +
    near * 0.16 * sin(phase + t * 17) +
    r * ((b.x - a.x) * Math.SQRT1_2 * cos(turn) - (b.z - a.z) * Math.SQRT1_2 * sin(turn)) * cos(turn * 0.53)
  let y = 0.91 + near * (dy - 0.91) + r * sin(turn * 0.53)
  let z =
    (a.z + b.z) * 0.5 +
    near * 0.18 * cos(phase + t * 21) +
    r * ((b.z - a.z) * Math.SQRT1_2 * cos(turn) + (b.x - a.x) * Math.SQRT1_2 * sin(turn)) * cos(turn * 0.53)
  let site = contact[side],
    subsurface = 0,
    hop = 0
  if (plan && separation > 0) {
    const k = max(0, min(steps - 1, floor(((t - start) * steps) / (end - start))))
    const i = plan.path[k],
      j = plan.path[k + 1],
      u = holes[i],
      v = holes[j]
    const p = smooth(knot(k + plan.offset[k]), knot(k + 0.48 + plan.offset[k]), t)
    site = p < 0.5 ? i : j
    const ux = u.x + (v.x - u.x) * p
    const uy = (u.y || 0.34) * (1 - p) + (v.y || 0.34) * p
    const uz = u.z + (v.z - u.z) * p
    x += (ux - x) * separation
    y += (uy - y) * separation
    z += (uz - z) * separation
    subsurface = (u.y ? 1 - p : 0) + (v.y ? p : 0)
    hop = i !== j ? 4 * p * (1 - p) : 0
    const thermal = 0.024 * separation
    x += thermal * sin(id + 394 * t)
    y += thermal * cos(id * 2 + 457 * t)
    z += thermal * sin(id * 3 + 492 * t)
  }
  const depth = gas ? 0 : abs(holes[site].y)
  return {
    id,
    pair,
    x,
    y,
    z,
    site,
    depth,
    hop,
    subsurface,
    kind: gas ? 'gas' : depth ? 'absorbed' : 'adsorbed',
    bond: 1 - separation,
    flash: 4 * separation * (1 - separation),
  }
}
export function palladiumFrame(s = {}) {
  const t = clamp(s.t ?? 0.35),
    pressure = max(0.25, min(1, s.pressure ?? 1))
  const active = Math.round(contacts.length * pressure)
  const routes = paths(active)
  const selected = max(0, min(total - 1, s.selected | 0))
  let adsorbed = 0,
    absorbed = 0,
    loading = 0
  const profile = [0, 0, 0, 0]
  const atoms = Array.from({ length: total }, (_, i) => {
    const atom = hydrogen(t, i, routes[i])
    if (atom.depth) {
      absorbed++
      profile[atom.depth - 1]++
    } else if (atom.kind === 'adsorbed') adsorbed++
    loading += atom.subsurface
    return atom
  })
  loading /= total
  const { kind, depth } = atoms[selected]
  const stage =
    t < 0.09
      ? 'gas'
      : t < 0.24
        ? 'adsorb'
        : t < 0.48
          ? 'absorb'
          : t < 0.62
            ? 'loaded'
            : t < 0.85
              ? 'release'
              : 'desorb'
  return {
    t,
    q: t,
    pressure,
    active,
    atoms,
    total,
    mode: s.mode ?? 'all',
    selected,
    kind,
    depth,
    stage,
    profile,
    gas: (total - absorbed - adsorbed) / 2,
    adsorbed,
    absorbed,
    loading,
    // Deliberately enlarged, homogeneous displacement for visual comparison.
    expansion: 1 + 0.065 * loading,
  }
}

export function palladiumTrail({ t, selected, active }) {
  const route = paths(active)[selected]
  const n = Math.ceil(t * 300)
  const trail = []
  for (let i = 0; i < n; i++) {
    const time = (t * i) / n
    const p = hydrogen(time, selected, route)
    trail.push(p)
  }
  return trail
}
