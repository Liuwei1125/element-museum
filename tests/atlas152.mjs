import assert from 'node:assert/strict'
import { atlas, sources } from '../src/micro/atlas152.js'
import { hydrogen, neon } from '../src/micro/lines.js'

// Independently reconstruct photon energies from SI h, c and the electron charge.
const h = 6.62607015e-34
const c = 299792458
const e = 1.602176634e-19

// Ciddor reference dry-air dispersion (NIST Engineering Metrology Toolbox,
// Eq. A22). This is an independent check, not a re-fit of the listed lines.
function toAir(vacuumNm) {
  const s2 = (1000 / vacuumNm) ** 2
  const n = 1 + 0.05792105 / (238.0185 - s2) + 0.00167917 / (57.362 - s2)
  return vacuumNm / n
}

const count = { h: 4, ne: 15, he: 7, li: 8, na: 5, k: 4, rb: 4, cs: 4, ca: 8, cu: 3 }
// Acceptance limits in nm reflect rounding, source editions, and unresolved H levels.
// They are regression limits, not experimental uncertainties.
const limit = {
  h: 0.0041,
  ne: 0.0001,
  he: 0.00002,
  li: 0.00008,
  na: 0.00008,
  k: 0.0012,
  rb: 0.0009,
  cs: 0.0004,
  ca: 0.0008,
  cu: 0.001,
}
assert.deepEqual(Object.keys(atlas).sort(), Object.keys(count).sort())
const total = Object.values(atlas).flat().length
assert.equal(total, 62)
for (const [gas, rows] of Object.entries(atlas)) {
  assert.equal(rows.length, count[gas])
  assert.equal(new URL(sources[gas]).origin, 'https://physics.nist.gov')
  const states = new Map()
  let last = 379
  for (const { nm, energy, upper, lower, from, to, approximate } of rows) {
    const id = gas + ' ' + nm
    assert.ok(nm > last && nm >= 380 && nm <= 900, id)
    assert.ok(upper > lower && lower >= 0, id)
    assert.equal(Boolean(approximate), gas === 'h', id)
    assert.ok(from && to && from !== to, id)
    for (const [term, level] of [
      [from, upper],
      [to, lower],
    ]) {
      if (states.has(term)) assert.equal(states.get(term), level, id + ' inconsistent term ' + term)
      states.set(term, level)
    }
    const fromSI = ((upper - lower) * 100 * h * c) / e
    assert.ok(Math.abs(fromSI - energy) < 1e-12, id + ' SI energy')
    const vacuum = 1e7 / (upper - lower)
    assert.ok(vacuum > nm, id + ' vacuum wavelength')
    const delta = Math.abs(toAir(vacuum) - nm)
    assert.ok(delta < limit[gas], id + ' wavelength residual ' + delta)
    last = nm
  }
}
for (const [key, original] of [
  ['h', hydrogen],
  ['ne', neon],
]) {
  original.forEach((row, i) => {
    assert.equal(atlas[key][i].nm, row.nm)
    assert.equal(atlas[key][i].energy, row.energy)
  })
}
assert.deepEqual(
  atlas.he.map((q) => q.nm),
  [388.86489, 402.6186, 447.14743, 501.5678, 587.56148, 667.81517, 706.51772],
)
for (const [k, i, a, b] of [
  ['li', 4, 670.7775, 670.7926],
  ['na', 0, 588.995, 589.5924],
  ['k', 0, 404.414, 404.721],
  ['k', 2, 766.48991, 769.89645],
  ['rb', 0, 420.18, 421.553],
  ['rb', 2, 780.027, 794.76],
  ['cs', 0, 455.528, 459.317],
  ['cs', 2, 852.113, 894.347],
]) {
  const [left, right] = atlas[k].slice(i, i + 2)
  assert.deepEqual([left.nm, right.nm], [a, b])
  assert.equal(left.lower, 0)
  assert.equal(right.lower, 0)
  assert.equal(left.to, right.to)
  assert.ok(left.upper > right.upper && left.energy > right.energy)
  assert.ok(left.from.endsWith('₃/₂') && right.from.endsWith('₁/₂'))
}
const triplet = atlas.ca.slice(2, 5)
assert.deepEqual(
  triplet.map((x) => x.nm),
  [610.2722, 612.2219, 616.2172],
)
assert.ok(triplet.every((x) => x.upper === 31539.495))
assert.deepEqual(
  triplet.map((x) => x.lower),
  [15157.901, 15210.063, 15315.943],
)
assert.deepEqual(
  triplet.map((x) => x.aki),
  [9.6e6, 2.87e7, 3.54e7],
)
function shares(weights) {
  const sum = weights.reduce((a, b) => a + b)
  return weights.map((v) => +((100 * v) / sum).toFixed(2))
}
assert.deepEqual(shares(triplet.map((x) => x.aki)), [13.03, 38.94, 48.03])
assert.deepEqual(shares(triplet.map((x) => x.aki * x.energy)), [13.1, 39.05, 47.85])
assert.equal(atlas.cu[2].lower, atlas.cu[0].upper)
assert.equal(atlas.cu[0].to, '3d⁹4s² ²D₅/₂')
assert.ok([...atlas.he, ...atlas.ne, ...atlas.cu].every((x) => x.lower > 0))
console.log(
  'Emission atlas · 10 neutral species, ' +
    total +
    ' air wavelengths, SI energies, level identities and eight doublets passed.',
)
