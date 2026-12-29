import assert from 'node:assert/strict'
import { experiment } from '../src/experiments/index.js'
const strip = experiment(119)
const run = [...Array(135).fill(500), ...Array(43).fill(0), ...Array(70).fill(1000)]
const read = () => [strip.probe(-0.78), strip.probe(-0.08), strip.dipStats()]
for (let i = 0; i < 135; i++) strip.dip(run[i] / 1000)
const a = read()
assert.equal(a[0].submerged, true)
assert.equal(a[1].submerged, false)
assert.equal(a[1].progress, 0)
assert.ok(a[0].progress > 0)
for (let i = 135; i < 178; i++) strip.dip(0)
const b = read()
assert.equal(b[0].progress, a[0].progress)
assert.equal(b[0].submerged, false)
assert.ok(b[0].wet < a[0].wet)
for (let i = 178; i < run.length; i++) strip.dip(1)
const c = read()
assert.ok(c[0].progress > c[1].progress && c[1].progress > 0)
for (const [n, expected] of [
  [135, a],
  [178, b],
  [run.length, c],
  [135, a],
]) {
  strip.seekDip(run, n)
  assert.deepEqual(read(), expected)
}
for (let i = 0; i < 90; i++) strip.dip(0)
assert.equal(read()[1].progress, 0)
assert.equal(read()[0].progress, b[0].progress)
console.log('A/B local deposition, replay, withdrawal and takeover passed.')
