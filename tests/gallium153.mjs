import assert from 'node:assert/strict'
import {
  gaSites,
  gaCell,
  gaLattice,
  gaCount,
  gaEdges,
  gaPath,
  gaFrame,
  gaTrail,
} from '../src/micro/gallium153-model.js'
import { initial153, thermal153, seeds153 } from '../src/micro/thermal153.js'

assert.equal(gaSites.length, 8)
assert.equal(gaCount, 216)
assert.equal(gaLattice.length, gaCount * 3)
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, [a, b, eps].join(' '))
const d2 = (a, i, b, j) => (a[i] - b[j]) ** 2 + (a[i + 1] - b[j + 1]) ** 2 + (a[i + 2] - b[j + 2]) ** 2
// Check the entire 8f orbit independently of how the finite section was cut.
for (const site of gaSites) {
  const neighbours = []
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++)
        for (const q of gaSites) {
          const d = Math.hypot(...site.map((v, i) => (v - q[i] + [x, y, z][i]) * gaCell[i]))
          if (d > 1e-6 && d < 2.85) neighbours.push(d)
        }
  neighbours.sort((a, b) => a - b)
  assert.equal(neighbours.length, 7)
  for (const [i, d] of [2.4846, 2.6821, 2.6821, 2.716, 2.716, 2.7687, 2.7687].entries())
    close(neighbours[i], d, 0.0001)
}
const partners = new Set()
for (const { i, j, d, short } of gaEdges) {
  close(d, Math.sqrt(d2(gaLattice, 3 * i, gaLattice, 3 * j)))
  if (short) {
    assert.ok(!partners.has(i) && !partners.has(j))
    partners.add(i)
    partners.add(j)
  }
}
assert.ok(partners.size > gaCount * 0.8)
const simulate = (opts) => {
  const cfg = { ...initial153(31), ...opts }
  const { at } = thermal153(cfg)
  const path = gaPath(at, cfg.process, seeds153(cfg.seed, cfg.nuclei))
  return { at, path, frame: (t) => gaFrame(at(t), path) }
}

let total = 0
for (const opts of [
  {},
  { drive: 0 },
  { drive: 26 },
  { process: 'cool', nuclei: 0 },
  { process: 'cool', seedAt: 0.39, nuclei: 3 },
  { process: 'cool', drive: 8, seed: [0.68, -0.15] },
  { process: 'cool', drive: 26, seed: [-0.36, 0.45] },
]) {
  const { path, at, frame } = simulate(opts)
  let prev
  for (let k = 0; k <= 480; k++) {
    const t = k / 480
    const { solid } = at(t)
    const { points: p, solidCount, order } = frame(t)
    assert.equal(p.length, gaLattice.length)
    close(solidCount, solid * gaCount, 0.5001)
    close(
      order.reduce((a, v) => a + v, 0),
      solid * gaCount,
      0.5,
    )
    for (let i = 0; i < p.length; i += 3) {
      assert.ok(Number.isFinite(p[i] + p[i + 1] + p[i + 2]))
      if (prev) assert.ok(d2(p, i, prev, i) < 0.34 ** 2, 'Unphysical jump between frames')
      if (solid === 1) assert.ok(d2(p, i, gaLattice, i) < 0.23 ** 2, 'Lost crystal site')
      if (k % 4 === 1)
        for (let j = 0; j < i; j += 3) {
          if (Math.abs(p[i] - p[j]) < 2.1) assert.ok(d2(p, i, p, j) > 2.1 ** 2, 'Particles overlapped')
        }
    }
    prev = p
    total++
  }
  const sample = frame(0.761)
  frame(0.98)
  frame(0.012)
  assert.deepEqual(sample, frame(0.761))
  const trail = gaTrail(path, 0.76, 19)
  for (let i = 0; i < trail.length; i++) {
    const k = Math.floor(0.76 * 240) - 44 + i
    const prev = frame(k / 240).points
    assert.deepEqual(trail[i], Array.from(prev.slice(57, 60)))
  }
}
const { path } = simulate({})
assert.deepEqual(path.frames, simulate({}).path.frames, 'Changing source must not randomise the replay')
const neighbours = (p, i) => {
  let index = -1,
    d = 1e9
  for (let j = 0; j < p.length; j += 3)
    if (i !== j) {
      const d1 = d2(p, i, p, j)
      if (d1 < d) {
        d = d1
        index = j
      }
    }
  return index
}
const countChanges = (a, b) => {
  let changes = 0
  for (let i = 0; i < a.length; i += 3) if (neighbours(a, i) !== neighbours(b, i)) changes++
  return changes
}
// Compare two windows wholly in each phase. Liquid sites exchange neighbours.
const solid = simulate({ drive: 0 })
const bound = countChanges(solid.frame(0.05).points, solid.frame(0.17).points)
const liquid = simulate({ process: 'cool', nuclei: 0 })
const free = countChanges(liquid.frame(0.05).points, liquid.frame(0.17).points)
assert.ok(free > gaCount * 0.62 && free > bound * 2)
assert.ok(path.rank[0] > path.rank[1], 'The right edge melts first')
console.log(
  'Ga · 8f shell, 216 identities, ' +
    total +
    ' thermal frames, exclusion, path projection, replay and liquid neighbour exchange passed',
)
