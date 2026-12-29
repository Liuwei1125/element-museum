import assert from 'node:assert/strict'
import { defaults157, inductionFrame, landmarks157 } from '../src/micro/induction157-model.js'
import { carrierCount, fieldElectron, fieldSense, fieldSlice } from '../src/micro/field157.js'

const { PI, abs } = Math
const close = (a, b, tol = 1e-9) => assert(abs(a - b) < tol, 'Expected ' + b + ', got ' + a)
let count = 0,
  opposite = 0,
  attract = 0,
  repel = 0
assert.equal(carrierCount, 80)
for (const id of [60, 13]) {
  const nd = id === 60
  const sample = (opts) => inductionFrame(id, { ...defaults157(id), ...opts })
  for (const motion of nd ? ['hold', 'drop', 'lift'] : ['pulse']) {
    for (const split of [true, false]) {
      for (let i = 0; i <= 500; i++) {
        const t = i / 500,
          params = { motion, split, t, probe: i % 50 }
        const f = sample(params),
          r = sample({ ...params, polarity: -1 })
        const s = fieldSense(f, nd),
          inverse = fieldSense(r, nd)
        close(s.radial, -inverse.radial)
        close(s.conventional, -inverse.conventional)
        close(s.electron, -s.conventional)
        close(s.body, inverse.body)
        const force = nd ? f.probeForce : f.force
        if (abs(force) > 1e-9) close(s.body, Math.sign(force))
        if (!nd && force < 0) attract++
        if (!nd && force > 0) repel++
        const view = fieldSlice(f, nd)
        assert(view.loops.length > 0 && view.loops.length <= 8)
        if (nd) {
          for (const l of view.loops) {
            close(l.y - view.origin, (l.z - f.z) * 60)
            assert(abs(l.y) <= 1.31)
            if (!split && f.v) assert(l.force * f.v <= 1e-11)
          }
          const a = view.loops.find((l) => l.peak === 1),
            b = view.loops.find((l) => l.peak === -1)
          if (f.v && !split && a && b) {
            assert(a.current * b.current < 0)
            assert(a.force * b.force > 0)
            opposite++
          }
        }
        if (split || motion === 'hold') close(s.electron, 0)
        const slice = fieldSlice({ ...f, mode: 'trace' }, nd)
        assert.equal(slice.loops.length, 1)
        close(slice.loops[0].current, f.current)
        close(f.history(t), f.turns)
        close(r.history(t), -f.turns)
        let unwrapped = 0
        for (let j = 0; j < carrierCount; j++) {
          const phi = fieldElectron(j, t, f.turns, split)
          if (split) assert(phi > -PI / 2 + 0.16 && phi < 1.5 * PI - 0.16)
          const base = -PI / 2 + ((j + 0.5) * 2 * PI) / carrierCount
          unwrapped += phi - base
        }
        close(unwrapped / carrierCount, -2 * PI * f.turns)
        count++
      }
    }
  }
}
assert(opposite > 500 && repel > 40 && attract > 5)
const opts = defaults157(60)
const align = landmarks157(60, opts)[2]
const before = inductionFrame(60, { ...opts, t: align - 0.01 }),
  after = inductionFrame(60, { ...opts, t: align + 0.01 })
assert(before.current * after.current < 0 && before.force * after.force > 0)
const trajectory = (f) =>
  Array.from({ length: 48 }, (_, i) => {
    const t = f.t - i * 0.00041
    return fieldElectron(12, t, f.history(t), false)
  })
const first = trajectory(before)
assert.notDeepEqual(first, trajectory(after))
assert.deepEqual(first, trajectory(inductionFrame(60, { ...opts, t: align - 0.01 })))
console.log(
  'Induction field ·',
  count,
  'frames,',
  count * carrierCount,
  'tracers,',
  opposite,
  'opposing eddies, both force signs and reverse seeks passed',
)
