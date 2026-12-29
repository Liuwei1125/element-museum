import assert from 'node:assert/strict'
import {
  brCell,
  brSteps,
  brCount,
  bromineExpected,
  bromineFrame,
  bromineHistory,
  clearBromine,
} from '../src/micro/bromine154-model.js'

const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} vs ${b} ± ${tolerance}`)
const sum = (a) => a.reduce((p, q) => p + q, 0)
const n = brCount
assert.equal(n, 400)
for (const bins of [2, 17, 20, 128])
  for (const left of [0, 0.13, 0.5, 0.975, 1]) {
    let prior = 0
    for (const t of [0, 0.00001, 0.002, 0.12, 0.25, 0.6, 0.85, 1]) {
      const a = bromineExpected(t, left, 1, bins)
      const b = bromineExpected(t, 1 - left, 1, bins).reverse()
      const m = bromineExpected(t, left, 1, 2)
      near(sum(a), n)
      near(sum(m), n)
      const net = Math.abs(left * n - m[0])
      assert.ok(net + 1e-9 >= prior)
      prior = net
      a.forEach((v, i) => {
        near(v, b[i])
        assert.ok(v >= 0)
        if (left === 0.5) near(v, n / bins)
      })
    }
  }
// In a closed cell the dominant survival term in the left half is
// 4 N / pi² exp(−pi² Dt/L²) for an initially full left compartment.
near(bromineExpected(1, 1, 1, 2)[0], n * (0.5 + (4 / Math.PI ** 2) * Math.exp(-(Math.PI ** 2) * 0.36)))
let frames = 0
for (const left of [0, 0.22, 0.5, 0.8, 1])
  for (const rate of [0.25, 0.86, 1, 2]) {
    const settings = { left, rate, mode: 'trace', selected: 2 }
    const history = bromineHistory(settings)
    assert.equal(history.length, 121)
    let a = 0,
      b = 0
    for (const record of history) {
      const f = bromineFrame({ ...settings, t: record.t })
      const g = bromineFrame({ ...settings, t: f.recentStart })
      near(f.net, record.net)
      near(f.expectedNet, record.expectedNet)
      assert.equal(f.q, f.t)
      assert.equal(f.initialLeft, Math.round(n * left))
      assert.equal(f.left + f.right, n)
      assert.equal(f.lr - f.rl, f.initialLeft - f.left)
      assert.equal(f.recentLR - f.recentRL, g.left - f.left)
      assert.ok(f.lr >= a && f.rl >= b && f.recentLR >= 0 && f.recentRL >= 0)
      a = f.lr
      b = f.rl
      assert.equal(sum(f.profile), n)
      near(sum(f.expected), n)
      for (let j = 0; j < f.points.length; j++) {
        assert.ok(f.points[j] >= 0 && f.points[j] <= brCell[j % 3])
      }
      const xyz = f.trail.at(-1)
      assert.equal(xyz[0], f.selectedX)
      assert.deepEqual(xyz, Array.from(f.points.slice(6, 9)))
      for (const hit of f.hits) {
        assert.ok(hit.age >= 0 && hit.age < 4)
        assert.ok(
          Math.abs(hit.dir) === 1 && hit.y >= 0 && hit.y <= brCell[1] && hit.z >= 0 && hit.z <= brCell[2],
        )
      }
      frames++
    }
    assert.ok(a > 0 && b > 0)
  }
const settings = { left: 0.65, seed: 7, rate: 0.86, selected: 91, t: 0.317, mode: 'trace' }
const before = bromineFrame(settings)
bromineFrame({ ...settings, t: 1, left: 1 })
bromineFrame({ ...settings, t: 0.03 })
assert.deepEqual(bromineFrame(settings), before)
clearBromine()
assert.deepEqual(bromineFrame(settings), before)
assert.notDeepEqual(bromineFrame({ ...settings, seed: 99 }).points, before.points)
assert.deepEqual(bromineFrame({ t: 0.5 }).points, bromineFrame({ t: 0.25, rate: 2 }).points)
const equal = bromineFrame({ t: 1, left: 0.5 })
assert.equal(equal.expectedNet, 0)
assert.ok(equal.lr > 1000 && equal.rl > 1000)
const reverse = bromineFrame({ t: 0.4, left: 0 })
assert.ok(reverse.net < 0 && reverse.expectedNet < 0)
// Direct independent crossing tally for every coarse step, with the recent
// window rechecked against the previous 24 samples.
let plus = 0,
  minus = 0
const totals = [[0, 0]]
let prev = bromineFrame()
for (let k = 1; k <= brSteps; k++) {
  const f = bromineFrame({ t: k / brSteps })
  for (let j = 0; j < 3 * n; j += 3) {
    if (prev.points[j] < 0.5 && f.points[j] >= 0.5) plus++
    if (prev.points[j] >= 0.5 && f.points[j] < 0.5) minus++
  }
  totals.push([plus, minus])
  assert.equal(f.lr, plus)
  assert.equal(f.rl, minus)
  const [a, b] = totals[Math.max(0, k - brSteps * 0.05)]
  assert.equal(f.recentLR, plus - a)
  assert.equal(f.recentRL, minus - b)
  prev = f
}
// Deterministic, independently seeded ensembles. Check the variance using
// only interior points to suppress the (intended) effect of wall reflection.
const samples = 60
const trials = [
  [0.1, 1],
  [0.2, 0.5],
  [0.6, 1],
  [0.9, 0],
  [1, 1],
]
const means = trials.map(() => Array(20).fill(0))
let count = 0,
  dx = 0,
  dx2 = 0
for (let seed = 0; seed < samples; seed++) {
  const initial = bromineFrame({ seed, t: 0, left: 0.5 })
  const next = bromineFrame({ seed, t: 1 / brSteps, left: 0.5 })
  for (let i = 0; i < 3 * n; i += 3) {
    if (Math.abs(initial.points[i] - 0.5) > 0.3) continue
    const v = next.points[i] - initial.points[i]
    dx += v
    dx2 += v * v
    count++
  }
  trials.forEach(([t, left], j) => {
    const f = bromineFrame({ seed, t, left })
    f.profile.forEach((v, k) => (means[j][k] += v / samples))
  })
}
const variance = (2 * 0.36) / brSteps
near(dx / count, 0, 4 * Math.sqrt(variance / count))
near(dx2 / count, variance, 4 * variance * Math.sqrt(2 / count))
const errors = trials.map(([t, left], j) => {
  const a = bromineExpected(t, left)
  const mse = sum(a.map((v, k) => (v - means[j][k]) ** 2)) / a.length
  assert.ok(mse < 1)
  return Math.sqrt(mse)
})
console.log(
  `Br₂ · ${frames} frames, ${brSteps} crossing intervals, ${count} unbiased steps, ${samples} seeds, maximum profile RMSE ${Math.max(...errors).toFixed(3)} molecules per bin`,
)
