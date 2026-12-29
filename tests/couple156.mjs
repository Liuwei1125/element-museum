import assert from 'node:assert/strict'
import { coupleFrame, coupleSample, couplePoint, tapVoltage, typeC } from '../src/micro/couple156-model.js'
import { coupleInstrument } from '../src/experiments/couple156.js'

const near = (x, y, eps = 1e-10) => assert(Math.abs(x - y) <= eps, x + ' vs ' + y)
const at = (a, b, t = 0.71, same = false) => coupleSample({ a, b, t, same })

// Reference values in mV. Check knots and independent midpoints from
// OMEGA's Revised Thermocouple Reference Tables, Type C (0 °C datum).
for (const [temp, mv] of [
  [0, 0],
  [50, 0.699],
  [250, 3.963],
  [670, 11.974],
  [850, 15.451],
  [920, 16.775],
  [1000, 18.26],
  [1050, 19.172],
  [1450, 25.949],
  [1600, 28.243],
])
  near(typeC(temp), mv, 0.00104)
for (let i = 1; i <= 16000; i++) assert(typeC(i / 10) > typeC((i - 1) / 10))
near(typeC(-1), 0)
near(typeC(1850), 28.243)
near(at(1400, 100).voltage, 23.704)
near(at(100, 1400).voltage, -23.704)
near(at(1400, 400).voltage, 18.423)
assert.notEqual(at(1000, 0).voltage, at(1400, 400).voltage)
assert.equal(at(0, 1600, 0.0999).stage, 'equal')
assert.equal(at(0, 1600, 0.1).stage, 'ramp')
assert.equal(at(0, 1600, 0.6).stage, 'hold')
near(at(0, 1600, 0.1).ta, 20)
near(at(0, 1600, 0.35).tb, 810)
near(at(0, 1600, 0.6).tb, 1600)

for (const [a, b] of [
  [0, 0],
  [1600, 0],
  [60, 1200],
  [1400, 100],
  [450, 450],
  [0, 20],
  [100, 101],
]) {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100,
      f = at(a, b, t)
    near(f.voltage, -at(b, a, t).voltage)
    near(f.voltage + f.emfB, f.emfA)
    near(f.current, 0)
    near(f.power, 0)
    near(at(a, b, t, true).voltage, 0)
    near(tapVoltage(at(a, b, t, true), 0.43), 0)
    near(tapVoltage(f, 0), 0)
    near(tapVoltage(f, 1), f.voltage)
    const mid = typeC(0.5 * (f.ta + f.tb))
    near(tapVoltage(f, 0.5), f.emfA - mid)
    near(f.voltage - tapVoltage(f, 0.5), mid - f.emfB)
    assert.equal(Math.sign(f.voltage), Math.sign(f.delta))
  }
}

// At open circuit the tracked electron may move far from its starting point.
// In each wire the ensemble displacement must cancel at any scrub time.
const s = { a: 100, b: 1400, same: false, mode: 'trace', seed: 11, selected: 77, speed: 0.5 }
const first = coupleFrame({ ...s, t: 0.781 })
assert.notDeepEqual(first.points, coupleFrame({ ...s, t: 0.786 }).points)
assert.notDeepEqual(first.points, coupleFrame({ ...s, seed: 12, t: 0.781 }).points)
assert.deepEqual(first, coupleFrame({ ...s, t: 0.781 }))
for (const t of [0, 0.06, 0.17, 0.32, 0.46, 0.71, 0.918, 1]) {
  const f = coupleFrame({ ...s, t })
  for (let i = 0; i < f.total; i += 2) {
    const [x, y, z] = f.points[i],
      [u, v, w] = f.points[i + 1]
    const leg = i < 72 ? 1 : -1
    near(x + u, 0)
    near(y + v, leg * 2)
    near(z + w, 0)
    assert(Math.abs(x) <= 1 && Math.abs(y - leg) <= 0.221 && Math.abs(z) <= 0.221)
    assert.deepEqual(couplePoint(first, i, t), f.points[i])
  }
}

const inst = coupleInstrument()
const needle = inst.root.getObjectByName('Open circuit mV')
inst.setThermal(s)
for (const t of [0.04, 0.18, 0.43, 0.57, 0.61, 0.74, 0.39, 0.71]) {
  inst.seek(t)
  near(needle.rotation.z, -0.032 * coupleSample({ ...s, t }).voltage)
}
const saved = inst.labOptions()
assert.deepEqual(saved.thermal.settings, s)
inst.setThermal({ ...s, same: true })
inst.seek(0.91)
near(needle.rotation.z, 0)
inst.configureLab(saved)
inst.seek(saved.thermal.q)
near(needle.rotation.z, 0.032 * 23.704)
inst.resetLab()
inst.seek(0.71)
near(needle.rotation.z, -0.032 * 23.704)
console.log(
  'Re 75 · Type C interpolation, polarity, isothermal taps, cancelled drift, reversible seek and meter verified',
)
