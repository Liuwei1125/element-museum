// Coordinates in quarter-cells. A cubic diamond lattice is two interpenetrating
// fcc lattices displaced by [1,1,1] here. Distances in the viewer are scaled.
export const siliconA = 0.5431109 // nm, room-temperature reference, NIST SRM 640g
export const siNeighbour = (siliconA * Math.sqrt(3)) / 4
export const tetraAngle = (Math.acos(-1 / 3) * 180) / Math.PI
const { sin, cos, sqrt, min, max, abs } = Math
const mix = (x, y, u) => x + (y - x) * u
const clamp = (x) => min(1, max(0, x))
const smooth = (u) => u * u * (3 - 2 * u)
export const siStep = 0.24
function sites() {
  const points = []
  // A {001} face. A small, stepped departure from flatness resolves
  // individual capture events without independently nucleating any grains.
  for (let x = -6; x <= 6; x++)
    for (let y = -8; y <= 8; y++)
      for (let z = -3; z <= 3; z++) {
        const odd = x & 1
        if ((y & 1) !== odd || (z & 1) !== odd || (x + y + z - 3 * odd) % 4 !== 0) continue
        const rank =
          -y + 0.43 * sin(x * 0.49 + z * 0.35) + 0.17 * cos(z * 1.37 + x * 0.33) + 0.12 * sin(7.95 * x + 36 * z)
        points.push({ x, y, z, rank, adj: [] })
      }
  points.sort((a, b) => a.rank - b.rank)
  const bonds = []
  points.forEach((p, i) => {
    p.limit = (i + 0.5) / points.length
    for (let j = 0; j < i; j++) {
      const o = points[j]
      if ((p.x - o.x) ** 2 + (p.y - o.y) ** 2 + (p.z - o.z) ** 2 === 3) {
        bonds.push([j, i])
        p.adj.push(j)
        o.adj.push(i)
      }
    }
  })
  return { points, bonds }
}
export const { points, bonds } = sites()
const n = points.length
export const initialSi = points.findIndex((p) => p.x === 0 && p.y === 2 && p.z === 2)
const centrality = points.map((p) =>
  p.adj.length < 4 ? Infinity : p.x * p.x + (p.z - 1.6) ** 2 + 0.16 * (p.y - 4) ** 2,
)
export function tetraCentre(order, preferred = -1) {
  if (
    centrality[preferred] < Infinity &&
    order[preferred] > 0.98 &&
    points[preferred].adj.every((i) => order[i] > 0.98)
  )
    return preferred
  let best = -1,
    d = Infinity
  points.forEach((p, i) => {
    if (order[i] > 0.98 && centrality[i] < d && p.adj.every((j) => order[j] > 0.98)) {
      best = i
      d = centrality[i]
    }
  })
  return best
}
// Bounded liquid paths with local exchange. They do not represent a
// molecular dynamics trajectory. Sample from phase so scrubbing is reversible.
const phase = Array.from({ length: 3 * n }, (_, i) => {
  const h = sin(133.7 * i + 72.2) * 24355.378
  return (h - Math.floor(h)) * Math.PI * 2
})
const target = (coord, axis, order, clock, amp) => {
  const phi = phase[axis]
  const thermal = sin(clock * (149 + phi * 7) + phi) * 0.013 + sin(clock * 277 + phi * 6) * 0.007
  const current =
    sin(clock * 17 + phi) * 0.32 + cos(clock * (26 + phi) + phi * 4) * 0.205 + sin(clock * 73 + 7 * phi) * 0.079
  const limit = [1.56, 2.07, 0.84][axis % 3]
  const projected = coord * 0.964 + amp * current
  // Reflect at the boundary of the illustrated microscopic cut.
  const liquid = projected - 2 * Math.sign(projected) * max(0, abs(projected) - limit)
  return mix(liquid, coord + thermal * amp, order)
}
// Resolve close approaches deterministically. Liquid atoms move away from
// fixed crystal sites; no solid sites are moved by a remote liquid overlap.
function separate(xyz, order) {
  const d = 0.317
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < n; i++) {
      if (order[i] === 1) continue
      const a = 3 * i
      for (let j = 0; j < i; j++) {
        const b = 3 * j,
          x = xyz[b] - xyz[a]
        if (abs(x) > d) continue
        const y = xyz[b + 1] - xyz[a + 1]
        if (abs(y) > d) continue
        const z = xyz[b + 2] - xyz[a + 2],
          r2 = x * x + y * y + z * z
        if (r2 >= d * d || r2 < 1e-15) continue
        const f = (d / sqrt(r2) - 1) / (2 - order[i] - order[j])
        const sa = (1 - order[i]) * f,
          sb = (1 - order[j]) * f
        xyz[a] -= sa * x
        xyz[a + 1] -= sa * y
        xyz[a + 2] -= sa * z
        xyz[b] += sb * x
        xyz[b + 1] += sb * y
        xyz[b + 2] += sb * z
      }
    }
  }
}
export const siBuffer = () => ({ xyz: new Float32Array(n * 3), order: new Float32Array(n) })
export function siFrame({ t, solid, temperature }, out = siBuffer()) {
  const { xyz, order } = out
  const amp = sqrt(max(0, 273.15 + temperature) / 1687.15)
  for (let i = 0; i < n; i++) {
    const p = points[i],
      a = 3 * i
    const width = min(0.065, 2 * p.limit, 2 * (1 - p.limit))
    const c = (order[i] = smooth(clamp((solid - p.limit) / width + 0.5)))
    xyz[a] = target(siStep * p.x, a, c, t, amp)
    xyz[a + 1] = target(siStep * p.y, a + 1, c, t, amp)
    xyz[a + 2] = target(siStep * p.z, a + 2, c, t, amp)
  }
  separate(xyz, order)
  return out
}
