import assert from 'node:assert/strict'
import {
  clock157,
  seek157,
  defaults157,
  inductionFrame,
  landmarks157,
  pipe157 as pipe,
  ring157 as ring,
} from '../src/micro/induction157-model.js'
import { chart157, read157 } from '../src/micro/scope157.js'

const near = (a, b, eps = 1e-10) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b} (±${eps})`)
const frame = (id, sec, opts = {}) => inductionFrame(id, { ...opts, t: seek157(id, sec) })
const sum = (list, fn) => list.reduce((s, l) => s + fn(l), 0)
let count = 0
function flipCheck(id, s) {
  const f = inductionFrame(id, s),
    inverted = inductionFrame(id, { ...s, polarity: -1 }, false)
  for (const key of ['flux', 'emf', 'current', 'turns']) near(inverted[key], -f[key])
  for (const key of ['force', 'power', 'z', 'v', 'heat']) near(inverted[key], f[key])
  near(f.history(f.t), f.turns)
  near(seek157(id, clock157(id, f.t)), Math.max(0.05, f.t))
  assert.ok(f.heat >= 0 && f.power >= 0)
  count++
  return f
}
for (const motion of ['hold', 'drop', 'lift']) {
  for (let j = 0; j <= 1000; j++) {
    const f = flipCheck(60, { t: j / 1000, motion })
    assert.equal(f.loops.length, pipe.count)
    near(
      sum(f.loops, (l) => l.force),
      f.force,
    )
    near(
      sum(f.loops, (l) => pipe.R * l.current ** 2),
      f.power,
    )
    near(-f.force * f.v, f.power)
    near(f.probeForce, f.loops[f.probe].force)
    for (const l of f.loops) assert.ok(l.force * f.v <= 0)
    if (motion === 'drop')
      near(f.weight * (pipe.top - f.z), f.heat + (f.impact || 0) + (f.mass * f.v ** 2) / 2, 1e-7)
    if (motion === 'hold') {
      near(f.flux, pipe.peak)
      near(f.current, 0)
      near(f.force, 0)
    }
  }
}
for (const motion of ['drop', 'lift'])
  for (const split of [true, false])
    for (let probe = 0; probe < pipe.count; probe++) {
      const s = { motion, split, probe }
      const [start, b, c, d, stop] = landmarks157(60, s)
      assert.ok(start < b && b < c && c < d && d < stop)
      const [before, center, after] = [b, c, d].map((t) => inductionFrame(60, { ...s, t }))
      near(center.z, (probe + 0.5) * pipe.spacing)
      near(center.flux, pipe.peak)
      near(center.current, 0)
      near(center.probeForce, 0)
      assert.ok(before.emf < 0 && after.emf > 0)
      if (split) {
        for (const x of [before, center, after]) near(Math.abs(x.force) + Math.abs(x.current) + x.heat, 0)
      } else {
        assert.ok(before.current < 0 && after.current > 0)
        assert.ok(center.force * center.v < 0)
      }
    }
const [, , cross, , end] = landmarks157(60)
const stop = inductionFrame(60, { t: end })
near(stop.seconds, 2.24946, 1e-5)
assert.ok(stop.impact > 0 && stop.heat > stop.impact)
near(clock157(60, landmarks157(60, { split: true })[4]), Math.sqrt((2 * (pipe.top - pipe.floor)) / 9.81))
const middle = inductionFrame(60, { t: cross })
near(middle.force, middle.weight, 0.003)
// An independent time integral of Joule losses also matches the energy ledger.
for (const motion of ['drop', 'lift']) {
  const dt = 0.0001
  let q = 0
  for (let k = 0; k < 23500; k++) {
    const f = inductionFrame(60, { motion, t: seek157(60, (k + 0.5) * dt) }, false)
    q += dt * f.power
  }
  near(q, frame(60, 2.35, { motion }).heat, 1e-6)
}
const { L, pulse, decay } = ring
for (const amplitude of [0, 4, 16, 30, 32])
  for (const resistance of [110, 320, 800]) {
    const s = { amplitude, resistance },
      r = resistance * 1e-6
    const off = frame(13, pulse, s)
    let last = 0
    for (let j = 0; j <= 1000; j++) {
      const f = flipCheck(13, { ...s, t: j / 1000 })
      assert.ok(f.heat >= last - 1e-12 && f.z >= 0 && f.z <= f.apex + 1e-7)
      last = f.heat
      near(f.force, (-f.current * f.flux) / decay)
      near(f.power, r * f.current ** 2)
      if (f.seconds >= pulse) {
        near(f.force, 0)
        near(f.current, off.current * Math.exp((-r * (f.seconds - pulse)) / L), 1e-8)
        near(f.stored + f.heat, off.stored + off.heat)
        if (f.seconds < f.landing) near(f.v, off.v - 9.81 * (f.seconds - pulse))
      }
      if (!amplitude) near(f.z + f.power + Math.abs(f.current), 0)
    }
    // Verify both the applied emf (including the motional term) and the
    // shorted secondary equation d(Li + Phi)/dt = -Ri at solver nodes.
    const dt = 0.00002
    for (let j = 2; j < 1999; j += 7) {
      const t = j * dt
      const [a, b, c] = [t - dt, t, t + dt].map((sec) => frame(13, sec, s))
      const emf = (a.flux - c.flux) / (2 * dt)
      // The base imposes an impulse at contact. A centered derivative
      // straddling that instant cannot use the instantaneous velocity.
      if ((a.z === 0) === (c.z === 0)) near(emf, b.emf, 5e-6)
      near((L * (c.current - a.current)) / (2 * dt) + r * b.current, emf, 5e-6)
    }
    near(off.mean * pulse, off.impulse)
    near(frame(13, off.peakTime, s).z, off.apex)
    near(frame(13, 0.6, s).z, 0)
  }
const launch = frame(13, 0.009)
assert.ok(launch.v > 0 && launch.force < 0 && launch.mean > launch.weight)
near(launch.mean, 1.4922, 0.0001)
near(launch.apex, 0.30238, 0.00001)
near(launch.peakTime, 0.26495, 0.00001)
near(launch.landing, 0.51324, 0.00001)
assert.ok(frame(13, 0.009, { resistance: 800 }).apex < launch.apex)
assert.ok(frame(13, pulse).current < -170)
const gap = frame(13, 0.002, { split: true })
assert.ok(gap.emf < 0 && gap.flux > 0)
near(gap.apex + gap.heat + Math.abs(gap.current) + Math.abs(gap.force), 0)
for (const id of [13, 60]) {
  const s = defaults157(id)
  const plots = chart157(id, { ...s, pin: s, split: true })
  assert.doesNotMatch(plots.timeline + plots.scope, /NaN|undefined|Infinity/)
  assert.match(plots.timeline, /ec-old/)
}
assert.equal(read157(-1e-6), '−ε')
assert.equal(read157(-0), '0')
console.log(
  'Induction ·',
  count,
  'polarity pairs, 200 section crossings, Joule balance, coupled RL and ballistic flight OK',
)
