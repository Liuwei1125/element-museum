import assert from 'node:assert/strict'
import {
  conductionFrame,
  conductionSample,
  conductionSteps,
  conductor,
  clearConduction,
} from '../src/micro/conduction155-model.js'
import { conductionInstrument } from '../src/experiments/conduction155.js'

const close = (a, b, eps = 1e-10) => assert(Math.abs(a - b) < eps, a + ' differs from ' + b)
const fixture = conductionInstrument()
const glass = fixture.root.getObjectByName('ITO · optical target').material.uniforms
const polarity = (side) =>
  fixture.root.getObjectByName('ITO · ' + side + ' contact').getObjectByName('polarity').visible

// Independent check of transient current, thermal convolution, response to
// polarity and dissipated power. Current reaches steady state before heat.
for (const scatter of [1, 1.7, 3]) {
  for (const bias of [-1, -0.35, 0, 0.35, 1]) {
    let old = 0
    for (let j = 0; j <= 100; j++) {
      const t = j / 100
      const at = (t) => conductionSample({ scatter, bias, t })
      const f = at(t)
      close(f.power, f.current * f.field)
      close(f.heat, scatter * f.current ** 2)
      assert(f.temperature >= old - 1e-11 && f.temperature <= 1)
      old = f.temperature
      if (t > 0.12 && t < 1) {
        const dt = 1e-6
        const derivative = (key) => (at(t + dt)[key] - at(t - dt)[key]) / (2 * dt)
        close(0.015 * derivative('current'), bias - scatter * f.current, 2e-8)
        close(derivative('drift'), -0.56 * f.current, 2e-8)
        close(0.29 * derivative('temperature'), f.heat - f.temperature, 2e-8)
        close(f.power - f.heat, 0.015 * f.current * derivative('current'), 2e-8)
      }
    }
    const settings = { scatter, bias, seed: 74, selected: 22, mode: 'trace', speed: 0.5 }
    fixture.setCharge(settings)
    for (const t of [0, 0.08, 0.12, 0.204, 0.38, 0.9, 1, 0.428]) {
      const f = conductionFrame({ ...settings, t })
      const other = conductionFrame({ ...settings, t, bias: -bias })
      assert.equal(f.total, 252)
      assert.equal(
        f.bins.reduce((a, b) => a + b, 0),
        f.total,
      )
      close(f.mean, f.drift)
      close(f.mean, -other.mean)
      close(f.rms, other.rms)
      close(f.selectedX - f.mean, other.selectedX - other.mean)
      close(f.current, -other.current)
      assert.equal(f.temperature, other.temperature)
      assert.equal(f.lr, other.rl)
      assert.equal(f.rl, other.lr)
      if (t < 0.12 || !bias) {
        close(f.mean, 0)
        assert.equal(f.lr, f.rl)
        close(f.clear, 0)
        close(f.temperature, 0)
      }
      if (t > 0) assert(f.rms > 0)
      fixture.seek(t)
      close(glass.cleared.value, f.clear)
      assert.equal(polarity('left'), f.field > 0)
      assert.equal(polarity('right'), f.field < 0)
      for (let i = 0; i < 3 * f.total; i++) {
        assert(Math.abs(f.points[i]) <= conductor[i % 3] * 0.5 + 1e-6)
        if (i % 3 === 0) {
          const diff = f.points[i] - other.points[i] - 2 * f.mean
          close(diff, Math.round(diff), 1e-6)
        } else assert.equal(f.points[i], other.points[i])
      }
    }
    const saved = fixture.labOptions(),
      dry = glass.cleared.value
    assert.deepEqual(saved, { charge: { q: 0.428, settings } })
    fixture.resetLab()
    fixture.seek(0.09)
    fixture.configureLab(saved)
    fixture.seek(0.428)
    close(dry, glass.cleared.value)
  }
}

// Count sign changes from actual visible samples while excluding periodic
// exits. Independently unwrap the selected path and verify both statistics.
for (const bias of [-1, 0, 1]) {
  let x,
    lr = 0,
    rl = 0,
    delta = 0,
    last
  for (let j = 0; j <= conductionSteps; j++) {
    const f = conductionFrame({ bias, selected: 43, t: j / conductionSteps })
    if (x) {
      for (let i = 0; i < x.length; i += 3) {
        const d = f.points[i] - x[i]
        if (i === 3 * 43) delta += d - Math.round(d)
        if (Math.abs(d) > 0.5) continue
        if (x[i] < 0 && f.points[i] >= 0) lr++
        if (x[i] >= 0 && f.points[i] < 0) rl++
      }
    }
    close(delta, f.selectedX, 1e-6)
    assert.equal(lr, f.lr)
    assert.equal(rl, f.rl)
    last = f
    x = f.points
  }
  assert.equal(Math.sign(last.lr - last.rl), -bias || 0)
}
const a = conductionFrame({ t: 0.528, mode: 'trace', selected: 8 })
const b = conductionFrame({ t: 0.528, seed: 1, mode: 'trace', selected: 8 })
assert.notDeepEqual(a.points, b.points)
close(a.current, b.current)
clearConduction()
assert.deepEqual(conductionFrame({ t: 0.528, mode: 'trace', selected: 8 }), a)
assert(conductionSample({ t: 1 }).clear > 0.999)
assert(conductionSample({ t: 1, scatter: 3 }).temperature < 0.34)
console.log('ITO · 252 tracers, 3 aperture runs, thermal balance, reversal, optics and replay passed')
