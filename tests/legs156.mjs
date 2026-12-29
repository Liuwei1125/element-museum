import assert from 'node:assert/strict'
import { generatorSample as sample, module156 } from '../src/micro/generator156-model.js'
import {
  legCount as N,
  arm,
  span,
  length,
  depth,
  driftScale,
  legPositions,
  legDirections,
  clearLegs,
} from '../src/micro/legs156-model.js'

const near = (a, b, eps = 2e-7) => assert(Math.abs(a - b) < eps, `${a} differs from ${b}`)
const pos = (t, options = {}) => legPositions(sample({ ...options, t }))
assert.equal(N, 160)
const baseline = pos(0.458)
const opposite = pos(0.458, { a: 30, b: 130 })
const off = pos(0.458, { load: -1 })
for (let i = 0; i < N; i++) {
  near(baseline.shift[i] + opposite.shift[i], 2 * off.shift[i])
  assert.equal(baseline.pts[i * 3], opposite.pts[i * 3])
  assert.equal(baseline.pts[i * 3 + 2], off.pts[i * 3 + 2])
}
assert.notDeepEqual(pos(0.458, { seed: 2 }).pts, baseline.pts)
assert.deepEqual(pos(0.458), baseline)
const q = 0.386
const t = sample({ t: q }),
  s = legDirections(t)
assert(s.n > 0 && s.p > 0 && s.nCurrent < 0 && s.pCurrent > 0 && s.loadToLeft > 0 && s.pPolarity === 1)
const r = legDirections(sample({ t: 0.915 }))
assert(r.n < 0 && r.p < 0 && r.nCurrent > 0 && r.pCurrent < 0 && r.loadToLeft < 0 && r.pPolarity === -1)
assert.notDeepEqual(pos(0.41, { load: -1 }).pts, pos(0.43, { load: -1 }).pts)
assert.deepEqual(pos(0.41, { load: -1 }).pts, pos(0.41, { a: 60, b: 60 }).pts)
let frames = 0
for (const load of [-1, 0, 0.1, 1, 5])
  for (const [a, b] of [
    [160, 20],
    [35, 90],
    [66, 66],
  ]) {
    const seed = 2
    const config = { load, a, b, seed }
    const start = pos(0, config)
    let integral = 0,
      prev = 0
    const steps = 400
    for (let tick = 0; tick <= steps; tick++) {
      const f = sample({ ...config, t: tick / steps }),
        d = legDirections(f),
        particles = legPositions(f)
      near(d.n, d.thermal + d.electric)
      near(d.p, d.n)
      near(d.nCurrent + d.pCurrent, 0)
      near(d.loadToLeft, d.pCurrent)
      near(d.thermal, f.delta / module156.maxDelta)
      near(d.electric, -f.voltage / (module156.alpha * module156.maxDelta))
      near(d.nCurrent, (-module156.r * f.current) / (module156.alpha * module156.maxDelta))
      if (f.open || !f.delta) near(d.loadToLeft, 0)
      if (!f.load) near(d.pPolarity, 0)
      if (f.open) near(d.thermal, -d.electric)
      if (tick) integral += (prev + d.p) / (2 * steps)
      near(integral * driftScale, particles.drift, 3e-5)
      prev = d.p
      let left = 0,
        right = 0
      for (let i = 0; i < N; i++) {
        const k = 3 * i
        const dx = particles.pts[k] - (i < N / 2 ? -arm : arm)
        assert(Math.abs(dx) <= span / 2 + 1e-7)
        assert(Math.abs(particles.pts[k + 1]) <= length / 2 + 1e-7)
        assert(Math.abs(particles.pts[k + 2]) <= depth / 2 + 1e-7)
        const discrepancy = (particles.pts[k + 1] - start.pts[k + 1]) / length + particles.shift[i]
        near(discrepancy, Math.round(discrepancy), 5e-7)
        if (i < N / 2) left += particles.shift[i]
        else right += particles.shift[i]
      }
      near(left / (N / 2), particles.drift)
      near(right / (N / 2), particles.drift)
      frames++
    }
  }
clearLegs()
assert.deepEqual(pos(0.458), baseline)
console.log(
  'Thermoelectric legs ·',
  frames,
  'frames,',
  frames * N,
  'bounded tracer positions, open-circuit cancellation, both mean displacements and replay passed',
)
