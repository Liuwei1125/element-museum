import assert from 'node:assert/strict'
import { capacitorFrame, capacitorSample } from '../src/micro/capacitor155-model.js'
import { capacitorInstrument } from '../src/experiments/capacitor155.js'

const near = (x, y, e = 1e-11) => assert(Math.abs(x - y) < e, `${x} ≠ ${y}`)
const instrument = capacitorInstrument()
const filament = instrument.root.getObjectByName('Ta · filament').material
let sampleCount = 0,
  particleCount = 0
for (const bias of [0, 0.05, 0.67, 1]) {
  for (const resistance of [0.5, 0.85, 1, 1.55, 2]) {
    const settings = { bias, resistance, seed: 13, mode: 'trace', selected: 143, speed: 0.5 }
    const at = (t) => capacitorSample({ ...settings, t })
    const held = bias * (1 - Math.exp(-0.32 / 0.09))
    near(at(0.08).charge, 0)
    near(at(0.08).current, 0.5 * bias)
    near(at(0.4).charge, held)
    near(at(0.55).charge, held)
    near(at(0.55).current, (-0.5 * held) / resistance)
    near(at(0.55 + at(0.55).tau).charge, held / Math.E)
    near(at(0.55).light, 0)
    if (bias) assert(at(0.56).light > 0 && at(0.56).light > at(0.888).light)

    // The graph uses separate charge and current scales. Integrate i and
    // load power independently, including any residual energy at t=1.
    let q = 0,
      loss = 0
    for (let i = 0; i < 4000; i++) {
      const t = (i + 0.5) / 4000,
        f = at(t)
      assert(f.current >= -1 && f.current <= 1)
      assert(f.field >= 0 && f.field <= 1)
      assert(f.power >= 0 && f.power <= 1)
      assert(f.light >= 0 && f.light <= 1)
      assert.equal(f.charge, f.voltage)
      assert.equal(f.field, f.voltage)
      assert.equal(f.displacement, f.current)
      assert.equal(f.leakage, 0)
      near(f.energy, f.voltage ** 2)
      if (t < 0.55) {
        assert(f.current >= 0)
        near(f.power, 0)
        near(f.light, 0)
      } else {
        assert(f.current <= 0)
        near(f.power, -f.current * f.voltage)
      }
      if (t >= 0.4 && t < 0.55) {
        near(f.current, 0)
        near(f.charge, held)
      }
      q += (2 * f.current) / (0.09 * 4000)
      loss += (4 * f.power) / (0.09 * 4000)
      sampleCount++
    }
    near(q, at(1).charge, 2e-6)
    near(held * held - loss, at(1).energy, 6e-6)

    instrument.setCharge(settings)
    const mean = (f, k) =>
      (f.electrons.filter((a) => a.side === k).reduce((sum, a) => sum + a.x, 0) * 2) / f.total
    const base = capacitorFrame({ ...settings, t: 0 })
    for (const t of [0, 0.056, 0.0799, 0.08, 0.217, 0.3999, 0.4, 0.47, 0.55, 0.66, 1, 0.585]) {
      const f = capacitorFrame({ ...settings, t }),
        { electrons, ...scalar } = f
      assert.deepEqual(at(t), scalar)
      for (const k of [-1, 1]) near(mean(f, k) - mean(base, k), -0.92 * f.charge)
      for (const p of electrons) {
        assert(p.side * p.x > 1.65 && p.side * p.x < 6.57)
        assert(Math.hypot(p.y, p.z) < 1.288)
        particleCount++
      }
      instrument.seek(t)
      assert.equal(filament.emissiveIntensity > 0, f.light > 0)
    }
    const saved = instrument.labOptions(),
      snapshot = filament.emissiveIntensity
    assert.deepEqual(saved, { charge: { settings, q: 0.585 } })
    instrument.resetLab()
    instrument.seek(0.08)
    instrument.configureLab(saved)
    instrument.seek(saved.charge.q)
    assert.deepEqual(instrument.labOptions(), saved)
    assert.equal(filament.emissiveIntensity, snapshot)
  }
}
assert.equal(capacitorSample({ t: 0.55, bias: -1 }).current, 0)
assert.equal(capacitorSample({ t: 0.55, resistance: 0 }).resistance, 0.5)
assert.notDeepEqual(capacitorFrame({ t: 0.42 }).electrons, capacitorFrame({ t: 0.49 }).electrons)
assert.deepEqual(capacitorFrame({ t: 0.42, seed: 15 }), capacitorFrame({ t: 0.42, seed: 15 }))
console.log(
  'Ta ·',
  sampleCount,
  'RC samples,',
  particleCount,
  'confined electron positions and macro replay verified',
)
