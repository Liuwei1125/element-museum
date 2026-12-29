import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { experiment } from '../src/experiments/index.js'
import { choices, extended, momentIndex } from '../src/micro/moments.js'
import { exhibits, stepsOf } from '../src/micro/exhibits151.js'
import {
  origins,
  travel,
  wavePeriod,
  waveAt,
  probeX,
  pairs,
  pairPose,
  captureTime,
  iodineState,
} from '../src/micro/plume151-model.js'

assert.equal(new Set(choices).size, choices.length)
assert.deepEqual(Object.keys(exhibits).map(Number), extended)
const inRange = (x) => assert.ok(x >= 0 && x <= 1, x + ' outside unit interval')
for (const [key, c] of Object.entries(exhibits)) {
  const rows = stepsOf(c)
  assert.equal(rows.length, 5)
  assert.equal(c.modes.length, 3)
  assert.equal(c.notes.length, 3)
  assert.ok(['all', 'charge', 'matter'].includes(c.cue[0]))
  assert.ok(c.cue[1] < c.cue[2] && c.cue[2] <= 1)
  assert.ok(c.window[0] < c.window[1] && c.window[1] <= 1)
  assert.equal(rows[0].start, 0)
  for (const [i, r] of rows.entries()) {
    assert.equal(momentIndex(rows, r.at), i, key + ' ' + i)
    assert.equal(momentIndex(rows, r.start), i)
    assert.ok(r.title.every(Boolean) && r.body.every(Boolean))
  }
  for (const u of [0, 0.25, 0.5, 0.75, 1])
    for (let n = 0; n <= 500; n++) {
      const t = n / 500
      inRange(c.line(t, u))
      assert.ok(!/NaN|undefined|Infinity/.test(c.read(t, u)))
    }
}
assert.equal(pairs.length, 288)
for (const key of ['from', 'to']) assert.equal(new Set(pairs.map((m) => m[key].join(','))).size, 288)
assert.equal(pairs.filter((m) => m.mobile).length, 244)
const out = new Vector3()
for (const m of pairs) {
  for (const cold of [0, 0.36, 0.85, 1]) {
    const land = captureTime(m.arrival, cold)
    assert.ok(land > m.start)
    assert.equal(pairPose(m, 0, cold, out), 0)
    assert.deepEqual(out.toArray(), m.from)
    assert.equal(pairPose(m, land, cold, out), m.mobile ? 1 : 0)
    assert.ok(out.distanceTo(new Vector3(...(m.mobile ? m.to : m.from))) < 1e-10)
  }
}
for (let i = 0; i <= 1000; i++) {
  const t = i / 1000
  let below = -1
  for (const u of [0, 0.25, 0.5, 0.85, 1]) {
    const counts = iodineState(t, u)
    assert.equal(counts.top + counts.bottom + counts.gas, 288)
    assert.ok(counts.top >= below && counts.bottom >= 44)
    below = counts.top
    if (i % 10 === 0) {
      const check = { bottom: 0, gas: 0, top: 0 }
      for (const m of pairs) {
        const f = pairPose(m, t, u, out)
        check[f === 0 ? 'bottom' : f === 1 ? 'top' : 'gas']++
        assert.ok(out.length() < 3.1)
      }
      assert.deepEqual(check, counts)
    }
  }
}
const violet = experiment(53)
const crystals = violet.root.children[0].children.find((x) => x.isInstancedMesh)
function solid(t, cold) {
  violet.configureLab({ value: cold })
  violet.seek(t)
  return crystals.instanceMatrix.array.slice()
}
const warm = solid(0.626, 0.2)
assert.notDeepEqual(warm, solid(0.626, 1))
solid(0.935, 0.6)
assert.deepEqual(warm, solid(0.626, 0.2))
const dish = experiment(44)
const face = dish.root.getObjectByName('reaction-surface')
const uniforms = face.material.uniforms
assert.ok(face.material.fragmentShader.includes('age/' + wavePeriod))
assert.ok(face.material.fragmentShader.includes('p-' + travel + '*arrival'))
for (const triplet of origins)
  assert.ok(face.material.fragmentShader.includes('vec2(' + triplet[0] + ',' + triplet[1] + ')'))
for (const origin of [
  [-0.39, -0.15],
  [0.5, 0.06],
  [0, -0.67],
]) {
  dish.configureLab({ origin, value: 0.45 })
  assert.deepEqual(uniforms.center.value.toArray(), origin)
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000
    dish.seek(t)
    assert.equal(uniforms.p.value, t)
    for (const u of [0, 0.21, 0.34, 0.5, 0.97, 1]) {
      const q = waveAt(t, probeX(u), 0, origin)
      for (const a of [q.crest, q.tail, q.phase]) inRange(a)
      if (q.age < 0) assert.equal(q.crest, 0)
    }
  }
}
const pulses = Array.from({ length: 1001 }, (_, i) => waveAt(i / 1000, 0).crest > 0.5)
assert.ok(pulses.filter((v, i) => v && !pulses[i - 1]).length >= 5)
console.log(
  '15.1 exhibits · 35 bookmarks, 288 persistent iodine pairs, 5,005 inventories, Ru dish origins and repeated wave fronts passed',
)
