import assert from 'node:assert/strict'
import { elements } from '../src/data/elements-records.ts'
import { species } from '../src/micro/atom-data.js'
import { profiles, probabilities } from '../src/micro/atom-density.js'
import { composition, charges, radiusAt } from '../src/micro/atom-model.js'

let nuclides = 0,
  states = 0
assert.deepEqual(
  Object.keys(species),
  elements.map((e) => e.symbol),
)
for (const element of elements) {
  const { z, symbol } = element
  const neutral = composition(z)
  assert.deepEqual(neutral.shells, element.shells, symbol)
  assert.equal(neutral.predicted, z >= 103)
  if (element.mass.startsWith('[')) assert.equal(neutral.mass, +element.mass.slice(1, -1))
  assert.equal(neutral.choices.length, new Set(neutral.choices).size)
  for (const a of neutral.choices) {
    nuclides++
    assert.ok(Number.isInteger(a) && a >= z)
    for (const q of charges(symbol)) {
      states++
      const c = composition(z, a, q)
      assert.equal(c.mass, a)
      assert.equal(c.z + c.neutrons, a)
      assert.equal(c.z - c.electrons, q)
      assert.equal(
        c.shells.reduce((s, x) => s + x, 0),
        z - q,
      )
      assert.equal(c.orbitals.length, new Set(c.orbitals.map((r) => r.label)).size)
      for (const row of c.orbitals) {
        assert.ok(row.n > 'spdf'.indexOf(row.kind))
        assert.ok(row.count > 0)
        assert.equal(row.boxes.length * 2, [2, 6, 10, 14]['spdf'.indexOf(row.kind)])
        assert.equal(
          row.boxes.reduce((s, b) => s + b),
          row.count,
        )
        assert.ok(row.boxes.every((b) => b <= 2))
        assert.ok(!row.boxes.includes(2) || !row.boxes.includes(0))
      }
    }
  }
}
assert.equal(nuclides, 379)
assert.deepEqual(charges('Og'), [0])
assert.deepEqual(composition(1, 1, 1).orbitals, [])
assert.deepEqual(composition(1, 2, -1).shells, [2])
assert.deepEqual(composition(8).orbitals.at(-1).boxes, [2, 1, 1])
assert.equal(composition(17, 35, -1).electrons, 18)
assert.equal(composition(24).ground, '[Ar] 3d⁵ 4s¹')
assert.equal(composition(26, 56, 2).ground, '[Ar] 3d⁶')
assert.equal(composition(29, 63).neutrons, 34)
assert.equal(composition(29, 65, 2).neutrons, 36)
assert.equal(composition(29, 63, 1).ground, '[Ar] 3d¹⁰')
assert.equal(composition(29, 63, 2).ground, '[Ar] 3d⁹')
assert.equal(composition(47, 107, 1).ground, '[Kr] 4d¹⁰')
assert.equal(composition(50, 120, 2).ground, '[Kr] 4d¹⁰ 5s²')
assert.equal(composition(98).neutrons, 153)
assert.equal(composition(98, 252).neutrons, 154)
assert.equal(Object.keys(profiles).length, 7)
for (const [key, tables] of Object.entries(profiles)) {
  const [symbol, a] = key.match(/[A-Za-z]+|\d+/g)
  assert.equal(composition(elements.find((e) => e.symbol === symbol).z, +a).profile, tables)
  for (const table of tables) {
    assert.equal(table.length, probabilities.length)
    for (let i = 1; i < table.length; i++) {
      assert.ok(table[i] > table[i - 1])
      assert.ok(Math.abs(radiusAt(table, probabilities[i]) - table[i]) < 1e-6)
    }
  }
}
// Root mean square radii should match the original Argonne values within
// 2% after quantile compression, interpolation and truncation at the 99.9th percentile.
function rms(profile) {
  let sum = 0
  for (let i = 0; i < 9990; i++) sum += radiusAt(profile, (i + 0.5) / 10000) ** 2
  return Math.sqrt(sum / 9990)
}
for (const [key, expected] of Object.entries({
  H2: [1.9673],
  H3: [1.6131, 1.7456],
  He3: [1.7719, 1.6304],
  He4: [1.4404],
  Li6: [2.4433],
  Li7: [2.2551, 2.4081],
  Be9: [2.3583, 2.4636],
})) {
  expected.forEach((r, j) => assert.ok(Math.abs(rms(profiles[key][j]) / r - 1) < 0.02, key))
}
console.log(
  elements.length,
  'elements,',
  nuclides,
  'nuclides,',
  states,
  'isotope/charge pairs and 7 nuclear profiles checked',
)
