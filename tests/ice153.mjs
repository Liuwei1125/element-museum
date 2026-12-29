import assert from 'node:assert/strict'
import { waterWindow, fronts, icePath, waterFrame, OOd, OHd, iceAngle } from '../src/micro/ice153-model.js'
import { initial153, thermal153, seeds153 } from '../src/micro/thermal153.js'
const near = (a, b, tol = 1e-10) => assert.ok(Math.abs(a - b) < tol, [a, b, tol].join(' / '))
const ice = waterWindow(),
  n = ice.sites.length
assert.equal(n, 168)
assert.equal(ice.rings.length, 31)
assert.equal(ice.edges.length, 270)
const pairs = new Set()
let full = 0
for (const s of ice.sites) {
  assert.equal(s.dirs.length, 2)
  const neighbours = ice.sites.filter((q) => q.id !== s.id && q.p.distanceTo(s.p) < 1.1)
  assert.equal(neighbours.length, s.near.length)
  assert.ok(neighbours.every((q) => s.near.includes(q.id)))
  if (s.near.length === 4) {
    full++
    assert.equal(ice.edges.filter(([i]) => i === s.id).length, 2)
    assert.equal(ice.edges.filter(([, j]) => j === s.id).length, 2)
    const vectors = neighbours.map((q) => q.p.clone().sub(s.p))
    for (const v of vectors) for (const w of vectors) if (v !== w) near(v.dot(w), -1 / 3)
  }
}
assert.equal(full, 60)
for (const [i, j] of ice.edges) {
  const key = [i, j].sort().join('/')
  assert.ok(!pairs.has(key))
  pairs.add(key)
  near(ice.sites[i].p.distanceTo(ice.sites[j].p) * OOd, 2.76)
}
for (const ring of ice.rings) {
  const sites = ring.ids.map((i) => ice.sites[i])
  assert.equal(sites.filter((s) => s.p.z > 0.66).length, 3)
  for (const s of sites) assert.equal(s.near.filter((i) => ring.ids.includes(i)).length, 2)
}
function simulation(patch) {
  const settings = { ...initial153(7), ...patch },
    history = thermal153(settings).at
  const seeds = seeds153(settings.seed, settings.nuclei)
  const arrival = fronts(ice, seeds)
  assert.equal(new Set(arrival.map((s) => s.owner)).size, seeds.length)
  const path = icePath(ice, arrival, history, settings.process)
  return (t) => waterFrame(ice, arrival, { ...history(t), path })
}
let checked = 0
for (const p of [{}, { nuclei: 3, drive: 28 }, { nuclei: 0 }, { process: 'heat' }]) {
  const states = simulation(p),
    sample = thermal153({ ...initial153(7), ...p }).at
  const probe = states(0.371)
  let previous
  for (let tick = 0; tick <= 160; tick++) {
    const t = tick / 160,
      { atoms, links } = states(t),
      f = sample(t)
    near(atoms.reduce((a, b) => a + b.order, 0) / n, f.solid, 2e-7)
    assert.equal(atoms.length, n)
    const donors = new Set(),
      accepted = new Uint8Array(n)
    const pairs = new Set()
    for (const { i, j, k, ordered } of links) {
      const key = i * 2 + k
      assert.ok(!donors.has(key))
      donors.add(key)
      assert.ok(++accepted[j] <= 2)
      assert.ok(!pairs.has(j * n + i) && !pairs.has(i * n + j))
      pairs.add(i * n + j)
      const v = atoms[j].o.clone().sub(atoms[i].o)
      assert.ok(v.length() < 1.24)
      const u = atoms[i].h[k].clone().sub(atoms[i].o)
      assert.ok(v.normalize().dot(u.normalize()) > 0.825 - 1e-7)
      if (f.solid === 1) assert.ok(ordered)
      if (f.solid === 0) assert.ok(!ordered)
    }
    if (f.solid === 1) assert.equal(links.length, ice.edges.length)
    for (const a of atoms) {
      const vectors = a.h.map((q) => q.clone().sub(a.o))
      for (const v of vectors) near(v.length(), OHd)
      near((180 / Math.PI) * vectors[0].angleTo(vectors[1]), iceAngle)
      if (previous) assert.ok(a.o.distanceTo(previous[a.id].o) < 0.25)
      for (let j = 0; j < a.id; j++) assert.ok(a.o.distanceToSquared(atoms[j].o) > 0.8 ** 2)
    }
    checked++
    previous = atoms
  }
  assert.deepEqual(probe, states(0.371))
}
const cycle = simulation({})
const distance = (a, b) => a.atoms.reduce((sum, q) => sum + q.o.distanceTo(b.atoms[q.id].o), 0) / n
assert.ok(distance(cycle(0), cycle(0.15)) > 0.65)
assert.ok(distance(cycle(0.94), cycle(1)) < 0.065)
assert.deepEqual(cycle(0.71985), simulation({})(0.71985))
// Hold the thermodynamic state while the microscopic clock advances.
for (const [solid, temperature] of [
  [0, 12],
  [0, -12],
  [0.42, 0],
  [1, -12],
]) {
  const arrival = fronts(ice, [[0.26, -0.29]])
  const history = (t) => ({ t, solid, temperature })
  const path = icePath(ice, arrival, history, 'cool')
  const view = (t) => waterFrame(ice, arrival, { ...history(t), path })
  const a = view(0.25),
    b = view(0.42),
    d = distance(a, b)
  if (solid === 0) assert.ok(d > 0.6)
  if (solid === 1) assert.ok(d > 0.003 && d < 0.06)
  if (solid === 0.42) assert.ok(d > 0.15 && d < 0.95)
  for (const f of [a, b, view(1)]) {
    near(f.atoms.reduce((s, a) => s + a.order, 0) / n, solid, 2e-7)
    assert.equal(f.atoms.length, 168)
  }
  assert.deepEqual(a, view(0.25))
}
console.log(
  'Ice Ih · 168 rigid H₂O, 270 donor assignments, 31 puckered rings, 60 tetrahedra and ' +
    checked +
    ' thermal snapshots plus four fixed states passed',
)
