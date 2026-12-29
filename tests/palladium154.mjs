import assert from 'node:assert/strict'
import { pdHost, octahedra, palladiumFrame, palladiumTrail } from '../src/micro/palladium154-model.js'

const square = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2
const sum = (a) => a.reduce((p, v) => p + v, 0)
const kinds = ['gas', 'adsorbed', 'absorbed']
assert.equal(pdHost.length, 231)
assert.equal(octahedra.filter((s) => s.y).length, 90)
assert.equal(octahedra.filter((s) => !s.y).length, 22)
for (const p of pdHost) {
  assert.ok((p.x + p.y + p.z) % 2 === 0)
  if (Math.abs(p.x) < 5 && Math.abs(p.z) < 3 && p.y < 0 && p.y > -5)
    assert.equal(pdHost.filter((a) => square(a, p) === 2).length, 12)
}
for (const s of octahedra) {
  assert.ok(Math.abs((s.x + s.y + s.z) % 2) === 1)
  assert.equal(s.pd.length, s.y ? 6 : 4)
  for (const i of s.pd) {
    assert.equal(square(s, pdHost[i]), 1)
    if (!s.y) assert.equal(pdHost[i].y, 0)
  }
  for (const i of s.near) assert.equal(square(s, octahedra[i]), 2)
}

let samples = 0,
  jumps = 0
for (let active = 3; active <= 10; active++) {
  const at = (t, selected = 0) => palladiumFrame({ t, pressure: active / 10, selected })
  const start = at(0),
    end = at(1)
  for (const f of [start, end]) {
    assert.equal(f.gas, 10)
    assert.equal(f.loading, 0)
    assert.equal(f.expansion, 1)
    assert.equal(f.total, 20)
    for (let pair = 0; pair < 10; pair++) {
      const [a, b] = f.atoms.filter((p) => p.pair === pair)
      assert.ok(Math.abs(Math.sqrt(square(a, b)) - 0.422) < 1e-10)
      assert.ok(a.y > 2 && b.y > 2)
      if (f === end && pair < active) assert.notEqual(a.id >> 1, b.id >> 1)
    }
  }
  assert.equal(at(0.239).adsorbed, active * 2)
  assert.equal(at(0.239).loading, 0)
  assert.equal(at(0.55).absorbed, active * 2)
  assert.equal(at(0.55).loading, active / 10)
  assert.equal(at(0.85).adsorbed, active * 2)
  assert.equal(at(0.85).loading, 0)
  let prev
  const states = Array.from({ length: 20 }, () => [])
  const stages = new Set()
  for (let k = 0; k <= 1000; k++) {
    const f = at(k / 1000, k % 20)
    samples++
    stages.add(f.stage)
    assert.equal(f.q, k / 1000)
    assert.ok(Number.isInteger(f.gas))
    assert.equal(f.total, 2 * f.gas + f.adsorbed + f.absorbed)
    assert.equal(f.absorbed, sum(f.profile))
    assert.equal(f.kind, f.atoms[f.selected].kind)
    assert.equal(f.depth, f.atoms[f.selected].depth)
    assert.ok(f.loading >= 0 && f.loading <= active / 10)
    if (prev && f.t < 0.5) assert.ok(f.loading >= prev.loading)
    if (prev && f.t > 0.5) assert.ok(f.loading <= prev.loading)
    const occupied = new Set(),
      pairs = new Map(),
      count = [0, 0, 0, 0]
    for (const a of f.atoms) {
      assert.ok(kinds.includes(a.kind))
      if (a.kind === 'gas') pairs.set(a.pair, 1 + (pairs.get(a.pair) || 0))
      else {
        assert.ok(!occupied.has(a.site))
        occupied.add(a.site)
        assert.equal(a.depth, Math.abs(octahedra[a.site].y))
        if (a.depth) count[a.depth - 1]++
      }
      const history = states[a.id]
      if (history.at(-1) !== a.kind) history.push(a.kind)
      if (prev) {
        const b = prev.atoms[a.id]
        assert.equal(a.id, b.id)
        assert.ok(square(a, b) < 0.24 ** 2)
        if (b.site !== a.site) {
          assert.ok(octahedra[b.site].near.includes(a.site))
          jumps++
        }
      }
      for (const b of f.atoms) if (b.id < a.id) assert.ok(square(a, b) > 0.4 ** 2)
    }
    assert.equal(pairs.size, f.gas)
    for (const n of pairs.values()) assert.equal(n, 2)
    assert.deepEqual(count, f.profile)
    prev = f
  }
  assert.deepEqual([...stages], ['gas', 'adsorb', 'absorb', 'loaded', 'release', 'desorb'])
  for (let id = 0; id < 20; id++) {
    assert.deepEqual(states[id], id < active * 2 ? ['gas', 'adsorbed', 'absorbed', 'adsorbed', 'gas'] : ['gas'])
    const trail = palladiumTrail(at(0.855, id))
    for (let k = 0; k < trail.length; k += 37)
      assert.deepEqual(trail[k], at((0.855 * k) / trail.length, id).atoms[id])
  }
  const before = at(0.357)
  at(0.99)
  assert.deepEqual(before, at(0.357))
}
console.log(
  'Pd · 231 fcc sites, 22 surface hollows, 90 octahedral sites, ' +
    jumps +
    ' nearest-neighbour jumps and ' +
    samples +
    ' atom-conserving frames across eight supplies passed',
)
