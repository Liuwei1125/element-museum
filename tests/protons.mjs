import assert from 'node:assert/strict'
import { fixedO, protonPose } from '../src/micro/protons-model.js'

const close = (a, b, tol = 1e-7) => assert(Math.abs(a - b) <= tol, a + ' vs ' + b)
let previous
for (let i = 0; i <= 600; i++) {
  const t = i / 200
  const pose = protonPose(t)
  const { oxygen, hydrogen, weights, swap, charge } = pose
  assert.equal(oxygen.length, 4)
  assert.equal(hydrogen.length, 9)
  assert(weights.every((w) => w >= 0 && w <= 1))
  close(
    weights.reduce((a, b) => a + b),
    1,
  )
  const nuclei = [...oxygen, ...hydrogen]
  for (const [i, p] of nuclei.entries()) {
    assert(Number.isFinite(p.length()))
    for (const q of nuclei.slice(0, i)) assert(p.distanceTo(q) > 0.94)
  }
  if (previous) {
    for (let j = 0; j < 9; j++) assert(hydrogen[j].distanceTo(previous.hydrogen[j]) < 0.05)
    assert(charge.distanceTo(previous.charge) < 0.06)
  }
  previous = pose
  const links = oxygen.map(() => [])
  fixedO.forEach((o, j) => links[o].push(hydrogen[j + 3]))
  swap.forEach((s, j) => {
    const h = hydrogen[j]
    if (Math.abs(t - j - 0.5) < 1e-10) {
      close(oxygen[j].distanceTo(h), oxygen[j + 1].distanceTo(h))
      close(charge.distanceTo(h), 0)
    }
    if (Number.isInteger(t)) {
      const host = j + (j < t ? 1 : 0)
      close(s, host - j)
      links[host].push(h)
    }
  })
  if (!Number.isInteger(t)) continue
  close(oxygen[t].distanceTo(charge), 0)
  for (const [j, list] of links.entries()) {
    assert.equal(list.length, j === t ? 3 : 2)
    const a = list[0].clone().sub(oxygen[j])
    const b = list[1].clone().sub(oxygen[j])
    if (list.length === 2) close((a.angleTo(b) * 180) / Math.PI, 104.5)
  }
}
console.log('601 proton frames checked. Stable identity, composition, geometry and positional continuity.')
