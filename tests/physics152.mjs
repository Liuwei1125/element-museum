import assert from 'node:assert/strict'
import {
  catalog,
  keys,
  hc,
  eV,
  phaseAt,
  collision,
  curveAt,
  windowFor,
  pairOf,
  mixLight,
  tint,
  xyz,
  THz,
  display,
} from '../src/micro/emission152.js'
import { lightPhase } from '../src/micro/radiance152-model.js'
import { choices } from '../src/micro/moments.js'
assert.equal(new Set(choices).size, choices.length)
assert.equal(keys.length, 12)
const near = (a, b, tol = 1e-11) => assert.ok(Math.abs(a - b) < tol, a + ' != ' + b)
for (const key of keys) {
  const { data, peak } = catalog[key]
  near(phaseAt(0.68, key), peak)
  for (let n = 0; n <= 1000; n++) {
    const t = n / 1000
    near(phaseAt(phaseAt(t, key), key, true), t)
    if (n) assert.ok(phaseAt(t, key) > phaseAt(t - 0.001, key))
  }
  for (const [i, l] of data.entries()) {
    for (const z of [false, true]) {
      const [a, b] = windowFor(data, i, z)
      assert.ok(a <= l.nm && b >= l.nm)
      const pair = data[pairOf(data, i)]
      assert.ok(pair.nm >= a && pair.nm <= b)
    }
    if (l.band) continue
    near(eV(l.upper) - eV(l.lower), l.energy)
    assert.ok(Math.abs((THz(l.energy) * hc) / l.energy - 299792.458) < 1e-4)
    for (const input of [0.5, l.energy - 0.00001, l.energy, 3.5, 4]) {
      const event = collision(l, input)
      assert.equal(event.allowed, input >= l.energy)
      near(event.delta + event.remaining, input)
      assert.equal(lightPhase(0.24, 1, event.allowed).upper, event.allowed)
      assert.equal(lightPhase(0.549, 1, event.allowed).upper, event.allowed)
      assert.equal(lightPhase(0.55, 1, event.allowed).upper, false)
      assert.equal(lightPhase(0.62, 1, event.allowed).wave > 0, event.allowed)
    }
  }
}
const h = catalog.h.data
assert.ok(collision(h[3], 2.2).allowed && !collision(h[2], 2.2).allowed)
for (const k of ['li', 'rb', 'cs', 'na']) {
  const { main, data } = catalog[k],
    d = data[main].nm
  const other = data[pairOf(data, main)].nm
  const mid = (d + other) / 2,
    gap = Math.abs(d - other)
  assert.ok(curveAt(data, mid, gap * 2) > curveAt(data, d, gap * 2))
  assert.ok(curveAt(data, mid, gap / 3) < curveAt(data, d, gap / 3))
}
assert.equal(xyz(555)[1], 1)
near(xyz(555.5)[0], (xyz(555)[0] + xyz(556)[0]) / 2)
assert.equal(display(xyz(888)), '#000000')
assert.equal(mixLight(480, 590, 0.25), mixLight(590, 480, 0.75))
assert.equal(mixLight(480, 590, 0), tint(480))
assert.equal(mixLight(480, 590, 1), tint(590))
assert.equal(tint(670), '#ff0000')
console.log(
  '12,012 clock inversions, collisional energy, allowed decay channels, resolution and CIE colour addition passed',
)
