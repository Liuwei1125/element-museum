// Ice Ih · finite basal window cut from an oriented, periodic four-coordinated graph.
// Length unit is one nearest-neighbour O···O separation. Positive z is along c.
import { Vector3, Euler, Quaternion } from 'three'
const { PI, sqrt, abs, max, min, sin, cos } = Math
const vec = (x, y, z) => new Vector3(x, y, z)
const smooth = (x) => {
  const u = min(1, max(0, x))
  return u * u * (3 - 2 * u)
}
const rng = (n) => () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
const a = sqrt(8 / 3),
  c = 8 / 3,
  b = a / sqrt(3),
  half = sqrt(3) / 2
const radial = (x, y) => max(abs(x), 0.5 * abs(x) + half * abs(y))
const period = 12,
  layers = 2
const mod = (i, n) => ((i % n) + n) % n
const code = (i, j, h, k) => ((mod(h, layers) * period + mod(j, period)) * period + mod(i, period)) * 4 + k
const cell = (i, j, h, k) =>
  vec(
    a * (i + (j + (k >= 2 ? 1 : 0)) / 2),
    a * j * half + (k >= 2 ? -0.5 : -1) * b,
    h * c + [-0.5, 0.5, 5 / 6, 11 / 6][k],
  )

function orientation() {
  const graph = Array.from({ length: period * period * layers * 4 }, () => [])
  const dirs = graph.map(() => [])
  const edge = (p, q) => {
    const i = code(...p),
      j = code(...q),
      d = cell(...q).sub(cell(...p)),
      e = { used: false }
    graph[i].push({ e, j, d })
    graph[j].push({ e, j: i, d: d.clone().negate() })
  }
  for (let h = 0; h < layers; h++)
    for (let i = 0; i < period; i++)
      for (let j = 0; j < period; j++) {
        edge([i, j, h, 0], [i, j, h, 1])
        edge([i, j, h, 2], [i, j, h, 3])
        for (const [x, y] of [
          [i, j],
          [i - 1, j],
          [i, j - 1],
        ]) {
          edge([i, j, h, 1], [x, y, h, 2])
          edge([i, j, h, 0], [x, y, h - 1, 3])
        }
      }
  // Orient each edge once in a closed trail. Every site gets two
  // donors and two acceptors, even before the viewing window is cut.
  const random = rng(467)
  graph.forEach((_, start) => {
    let i = start
    for (;;) {
      const choices = graph[i].filter((q) => !q.e.used)
      if (!choices.length) break
      const { e, j, d } = choices[Math.floor(choices.length * random())]
      e.used = true
      dirs[i].push({ j, d })
      i = j
    }
  })
  return dirs
}

export const iceBounds = 4.98
export const OOd = 2.76
export const OHd = 0.986 / OOd
export const iceAngle = 106.6
export function waterWindow() {
  const dirs = orientation(),
    sites = [],
    index = new Map(),
    random = rng(15307)
  function insert(i, j, h, k) {
    const p = cell(i, j, h, k),
      code0 = code(i, j, h, k)
    if (radial(p.x, p.y) > iceBounds || index.has(code0)) return
    const [one, two] = dirs[code0]
    const forward = one.d.clone().add(two.d).normalize(),
      across = one.d.clone().sub(two.d).normalize()
    const id = sites.length
    index.set(code0, id)
    sites.push({
      id,
      p,
      forward,
      across,
      dirs: dirs[code0],
      phase: Array.from({ length: 6 }, () => random() * 2 * PI),
      near: [],
    })
  }
  insert(0, 0, 0, 1)
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      insert(i, j, 0, 0)
      insert(i, j, 0, 1)
      insert(i, j, 0, 2)
      insert(i, j, -1, 3)
    }
  const edges = []
  for (const s of sites)
    s.dirs.forEach(({ j }, k) => {
      const other = index.get(j)
      if (other == null) return
      s.near.push(other)
      sites[other].near.push(s.id)
      edges.push([s.id, other, k])
    })
  // The six-membered basal rings are puckered, not planar hexagons.
  const rings = []
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const centre = vec(a * (i + j / 2), a * j * half, 2 / 3)
      const ids = sites.filter((s) => s.p.z > 0 && s.p.distanceTo(centre) < 1.001).map((s) => s.id)
      if (ids.length === 6) rings.push({ centre, ids })
    }
  return { sites, edges, rings }
}

// Rank local sites by arrival of faceted fronts. All seeds share a reference
// frame so this shows impingement without inventing an atomic grain boundary.
export function fronts(ice, seeds) {
  const queue = ice.sites
    .map(({ id, p }) => {
      let dist = Infinity,
        owner = 0
      seeds.forEach(([x, y], i) => {
        const d = radial(p.x - x * iceBounds, p.y - y * iceBounds) + 0.12 * abs(p.z) + 0.021 * sin(id * 11.21)
        if (d < dist) {
          dist = d
          owner = i
        }
      })
      return { id, dist, owner }
    })
    .sort((a, b) => a.dist - b.dist)
  const result = []
  queue.forEach((s, i) => (result[s.id] = { rank: (i + 0.5) / queue.length, owner: s.owner }))
  return result
}
function wetSite({ id, p, phase: [u, v, w, f, g, h] }, time, kelvin, order) {
  // Visual thermal amplitude. No absolute kinetic timescale is assumed.
  const gain = sqrt(kelvin / 273.15),
    liquid = 1 - order
  const j = 0.018 * order * gain
  const rot = liquid * (0.98 + 0.042 * gain)
  const k = 0.68 * liquid * gain
  const advect = 0.45 * liquid
  const o = p.clone().multiplyScalar(1 - 0.028 * liquid)
  o.x +=
    j * sin(f + 192 * time) +
    k * (sin(20 * time + u) + 0.55 * sin(37 * time + v)) +
    advect * cos(p.y + time * 7)
  o.y +=
    j * cos(h + 162 * time) +
    k * (sin(24 * time + w) + 0.52 * sin(42 * time + g)) +
    advect * sin(p.x + time * 10)
  o.z += j * sin(g + 213 * time) + k * 0.71 * (sin(19 * time + f) + 0.39 * cos(u + 51 * time))
  return { id, o, order, rot }
}

function targets(ice, arrival, { solid, temperature, t }) {
  const kelvin = max(1, temperature + 273.15)
  // A diffuse front keeps identities continuous. Fit its offset so the
  // mean display order matches the bulk solid fraction even near 0 and 1.
  const span = 0.115
  let lo = 0,
    hi = 1 + span
  if (solid > 0 && solid < 1)
    for (let n = 0; n < 23; n++) {
      const x = (lo + hi) * 0.5
      let total = 0
      for (const q of arrival) total += smooth((x - q.rank) / span)
      if (total < solid * arrival.length) lo = x
      else hi = x
    }
  const atoms = ice.sites.map((s, i) => {
    const q = solid > 0 && solid < 1 ? smooth((hi - arrival[i].rank) / span) : solid
    return wetSite(s, t, kelvin, q)
  })
  return atoms
}

// Contact correction follows the complete thermal path, releasing sites
// from the crystal end. A target field alone can push two sites past
// each other between adjacent frames. Bound their approach before projection.
const steps = 160
export function icePath(ice, arrival, history, process) {
  const frames = [],
    cool = process === 'cool',
    n = ice.sites.length
  let prev
  const d = vec(),
    near = new Uint16Array(n * n)
  for (let step = 0; step <= steps; step++) {
    const idx = cool ? steps - step : step,
      t = idx / steps,
      sample = history(t)
    const atoms = targets(ice, arrival, { ...sample, t })
    frames[idx] = atoms
    if (sample.solid < 1) {
      if (prev)
        for (const atom of atoms) {
          const rear = prev[atom.id].o
          d.copy(atom.o).sub(rear)
          const softness = 0.23 + 0.77 * atom.order
          atom.o.copy(rear).addScaledVector(d, min(softness, 0.118 / max(0.000001, d.length())))
        }
      let pairs = 0
      for (let i = 0; i < n; i++) {
        const a = atoms[i]
        for (let j = i + 1; j < n; j++) {
          const b = atoms[j]
          if (abs(a.o.x - b.o.x) > 1.8 || abs(a.o.y - b.o.y) > 1.8) continue
          if (a.o.distanceToSquared(b.o) > 3.24) continue
          near[pairs++] = i
          near[pairs++] = j
        }
      }
      for (let pass = 0; pass < (prev ? 6 : 20); pass++) {
        let error = 0
        for (let i = 0; i < pairs; i += 2) {
          const a = atoms[near[i]],
            b = atoms[near[i + 1]]
          d.copy(b.o).sub(a.o)
          const gap = d.lengthSq()
          if (gap >= 0.81) continue
          const r = sqrt(gap),
            sum = 2 - a.order - b.order
          if (!sum || !r) continue
          d.multiplyScalar((0.9 - r) / (sum * r))
          a.o.addScaledVector(d, a.order - 1)
          b.o.addScaledVector(d, 1 - b.order)
          error = max(error, 0.9 - r)
        }
        if (error < 0.0008) break
      }
    }
    prev = atoms
  }
  return frames
}
export function waterPositions(ice, arrival, frame) {
  const { path, t } = frame
  const atoms = targets(ice, arrival, frame)
  if (path) {
    const j = min(steps - 1, Math.floor(t * steps))
    for (const { id, o } of atoms) o.copy(path[j][id].o).lerp(path[j + 1][id].o, t * steps - j)
  }
  return atoms
}

// O–H lengths and molecular angle are held fixed. Rotate both H atoms as a
// single molecule. The slight angular mismatch with tetrahedral directions
// is retained in the crystal.
export function waterFrame(ice, arrival, frame) {
  const atoms = waterPositions(ice, arrival, frame)
  const angle = (iceAngle * PI) / 360,
    rotation = new Quaternion(),
    euler = new Euler()
  const links = [],
    used = atoms.map(() => [false, false]),
    received = new Uint8Array(atoms.length)
  for (const s of ice.sites) {
    const {
        id,
        forward,
        across,
        phase: [u, v, w],
      } = s,
      a = atoms[id],
      t = frame.t
    const swing = a.rot + 0.016
    rotation.setFromEuler(
      euler.set(
        swing * (sin(u + 37 * t) + 0.8 * sin(12 * t + v)),
        swing * 1.74 * sin(v + 28 * t),
        swing * 1.56 * cos(w + 24 * t),
      ),
    )
    a.h = [1, -1].map((sign) =>
      forward
        .clone()
        .multiplyScalar(OHd * cos(angle))
        .addScaledVector(across, sign * OHd * sin(angle))
        .applyQuaternion(rotation)
        .add(a.o),
    )
  }
  function add(i, j, k, weight, ordered) {
    if (weight <= 0 || used[i][k] || received[j] >= 2) return
    used[i][k] = true
    received[j]++
    links.push({ i, j, k, weight, ordered })
  }
  const d = vec(),
    h = vec()
  function geometry(a, b, k) {
    d.copy(b.o).sub(a.o)
    if (d.lengthSq() > 1.55) return 0
    h.copy(a.h[k]).sub(a.o).normalize()
    const len = d.length(),
      dot = d.dot(h) / len
    return smooth((1.24 - len) * 5) * smooth((dot - 0.825) * 6.5)
  }
  for (const [i, j, k] of ice.edges) {
    const w = min(atoms[i].order, atoms[j].order)
    if (w > 0.8) add(i, j, k, smooth((w - 0.8) / 0.2) * geometry(atoms[i], atoms[j], k), true)
  }
  // Sparse liquid H-bond candidates. A soft distance and angular window
  // and donor/acceptor budgets illustrate exchange without assigning charges.
  const pool = []
  const pairs = new Set(links.map(({ i, j }) => i * atoms.length + j))
  for (const a of atoms)
    for (let k = 0; k < 2; k++) {
      if (used[a.id][k]) continue
      for (const b of atoms) {
        if (a.id === b.id || (a.order > 0.8 && b.order > 0.8) || received[b.id] >= 2) continue
        const weight = geometry(a, b, k)
        if (weight > 0.01) pool.push({ i: a.id, j: b.id, k, weight })
      }
    }
  pool.sort((a, b) => b.weight - a.weight)
  for (const { i, j, k, weight } of pool) {
    if (pairs.has(j * atoms.length + i) || pairs.has(i * atoms.length + j) || used[i][k] || received[j] >= 2)
      continue
    pairs.add(i * atoms.length + j)
    add(i, j, k, weight, false)
  }
  return { atoms, links }
}
