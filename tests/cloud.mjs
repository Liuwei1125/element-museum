import assert from 'node:assert/strict'
import {
  beatAttoseconds,
  density,
  enclosed,
  orbitals,
  radial,
  sample,
  upperProbability,
} from '../src/micro/cloud-math.js'
const near = (a, b, tol = 1e-10) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`)
near(beatAttoseconds, 405.29, 0.02)
near(density('2s', 2, 0), 0)
near(density('2p', 4, 0), 0)
near(density('1s', 0, 0), 1 / Math.PI)
near(density('mix', 3, 2, 0), density('mix', 3, -2, Math.PI))
near(upperProbability(Math.PI / 2), 0.5)
let seed = 982621
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const count = 80000
for (const name of orbitals) {
  let mass = 0
  for (let i = 0; i < 4800; i++) mass += radial(name, i / 100) / 100
  near(mass, 1, 1e-7)
  near(enclosed(name, 0), 0)
  for (const r of [1, 2, 4, 7, 12]) {
    near((enclosed(name, r + 0.0001) - enclosed(name, r - 0.0001)) / 0.0002, radial(name, r), 1e-8)
  }
  for (const phase of name === 'mix' ? [0, Math.PI / 2, Math.PI] : [0]) {
    let upper = 0,
      mean = 0,
      z2 = 0,
      inside = 0
    const point = [0, 0, 0]
    for (let i = 0; i < count; i++) {
      const [x, z, y] = sample(name, phase, random, point)
      const r = Math.hypot(x, y, z)
      mean += r
      upper += z > 0
      z2 += (z / r) ** 2
      inside += r < 2
    }
    near(mean / count, { '1s': 1.5, '2s': 6, '2p': 5, mix: 3.25 }[name], 0.04)
    near(upper / count, name === 'mix' ? upperProbability(phase) : 0.5, 0.008)
    near(z2 / count, name === '2p' ? 3 / 5 : name === 'mix' ? 7 / 15 : 1 / 3, 0.008)
    if (name === '2s') near(inside / count, 1 - 7 / Math.exp(2), 0.004)
  }
}
console.log('Hydrogen normalization, nodes, interference, upper probability & 480,000 position samples OK')
