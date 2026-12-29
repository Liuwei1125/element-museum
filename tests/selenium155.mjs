import assert from 'node:assert/strict'
import { seleniumFrame, seleniumSample } from '../src/micro/selenium155-model.js'
import { seleniumInstrument } from '../src/experiments/selenium155.js'

const near = (a, b, eps = 1e-10) => assert(Math.abs(a - b) < eps, `${a} vs ${b}`)
// Integrate the response independently with a finite time step. The product
// solves the first-order model analytically for any seek time, including .66.
let n = 0
const dt = 1 / 24000
for (let j = 0; j <= 24000; j++) {
  const t = j * dt
  const s = seleniumSample({ t })
  if (j % 200 === 0) {
    near(n, s.density, 1e-7)
    near(s.current, s.electronCurrent + s.holeCurrent + s.darkCurrent)
    assert(s.current >= 0.025 && s.current <= 1)
    assert(s.density >= 0 && s.density <= 1)
    near(s.current, -seleniumSample({ t, bias: -1 }).current)
    near(0, seleniumSample({ t, bias: 0 }).current)
    near(0.025, seleniumSample({ t, intensity: 0 }).current)
    near(s.current, seleniumSample({ t, spot: 0.83 }).current)
    near(0.5 * (s.current - 0.025), seleniumSample({ t, intensity: 0.5 }).current - 0.025)
  }
  const mid = n + (dt * (s.light - n)) / 0.254
  n += (dt * (seleniumSample({ t: t + dt * 0.5 }).light - mid)) / 0.127
}
const off = seleniumSample({ t: 0.66 })
near(off.light, 0)
assert(off.density > 0.7)
near(seleniumSample({ t: 0.787 }).density, off.density * Math.exp(-1))
assert(seleniumSample({ t: 0.5, bias: 0 }).density > 0.9)
const s = { bias: 1, intensity: 1, spot: 0.5, seed: 11, mode: 'trace', selected: 0, speed: 0.5 }
const at = (t, overrides) => seleniumFrame({ ...s, t, ...overrides })
const original = at(0.51)
at(0.99)
at(0.23)
at(0.41, { seed: 405 })
assert.deepEqual(at(0.51), original)
assert.equal(at(0.41, { intensity: 0 }).activeCount, 0)
assert.equal(at(0.83).occupancy.active, false)
assert.equal(at(0.475, { intensity: 0 }).occupancy.active, false)
assert(at(0.475).occupancy.active)
for (const bias of [-1, 0, 1]) {
  const o = at(0.475, { bias }).occupancy
  near(o.hole + o.electron, o.from + o.to)
  assert.equal(Math.abs(o.from - o.to), 1)
  if (bias !== 0) assert.equal(Math.sign(o.to - o.from), bias)
  else near(at(0.16, { bias }).occupancy.hole, at(0.7, { bias }).occupancy.hole)
}
const noField = at(0.51, { bias: 0 }),
  opposite = at(0.51, { bias: -1 })
for (const p of original.pairs) {
  if (!p.active) continue
  assert.deepEqual(p.electron[0], p.hole[0])
  const a = noField.pairs[p.id],
    b = opposite.pairs[p.id]
  for (const key of ['electron', 'hole']) {
    const X = p[key].at(-1)[0],
      X0 = a[key].at(-1)[0],
      XR = b[key].at(-1)[0]
    if (Math.max(Math.abs(X), Math.abs(X0), Math.abs(XR)) >= 1.39) continue
    near(X + XR, 2 * X0)
    assert.equal(Math.sign(X - X0), key === 'hole' ? 1 : -1)
  }
}
const cell = seleniumInstrument()
const needle = cell.root.getObjectByName('Signed photocurrent').parent
cell.setCharge(s)
for (const t of [0.01, 0.22, 0.58, 0.77, 0.9, 0.49]) {
  cell.seek(t)
  near(needle.rotation.z, -0.96 * seleniumSample({ ...s, t }).current)
}
const saved = cell.labOptions()
assert.deepEqual(saved, { charge: { q: 0.49, settings: s } })
cell.setCharge({ bias: -1, spot: 0.12 })
cell.seek(0.49)
assert(needle.rotation.z > 0)
assert(cell.handle.object.parent.position.x < 0)
cell.resetLab()
cell.seek(0.62)
cell.configureLab(saved)
cell.seek(saved.charge.q)
near(needle.rotation.z, -0.96 * seleniumSample({ ...s, t: 0.49 }).current)
near(cell.handle.object.parent.position.x, 0)
console.log('Se · pulse response, current signs, path replay, vacancy hops, meter and lab restoration passed')
