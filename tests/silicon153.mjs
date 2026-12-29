import assert from 'node:assert/strict'
import { early } from '../src/experiments/early.js'
import {
  points,
  bonds,
  initialSi,
  siBuffer,
  siFrame,
  tetraCentre,
  siStep,
  siliconA,
  siNeighbour,
  tetraAngle,
} from '../src/micro/silicon153-model.js'
import { silicon153 } from '../src/micro/silicon153.js'
import { thermal153, initial153 } from '../src/micro/thermal153.js'
const near = (actual, want, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - want) < tolerance, actual + ' vs ' + want)
near(siliconA, 0.5431109, 1e-10)
near(siNeighbour, 0.2351739182)
near(tetraAngle, 109.47122063)
assert.equal(points.length, 191)
assert.equal(bonds.length, 288)
const xyz = (p) => [p.x, p.y, p.z]
const d = (a, b) => a.map((v, i) => v - b[i])
const offset = (i, j) => d(xyz(points[i]), xyz(points[j]))
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
const mag = (v) => Math.hypot(...v)
let corners = 0
for (const [i, p] of points.entries()) {
  assert.ok(p.adj.length <= 4)
  if (p.y !== 8)
    assert.ok(
      p.adj.some((j) => j < i),
      'Each departing layer grows from an earlier one',
    )
  if (p.adj.length === 4) corners++
  for (const j of p.adj) {
    assert.ok(points[j].adj.includes(i))
    near(mag(offset(i, j)), Math.sqrt(3))
    for (const k of p.adj) if (k !== j) near(dot(offset(i, j), offset(i, k)), -1)
  }
}
assert.ok(corners > 0 && points[initialSi].adj.length === 4)
const n = points.length
const out = siBuffer()
let closest = Infinity
for (const process of ['cool', 'heat']) {
  const path = thermal153({ ...initial153(14), process })
  let trend = process === 'cool' ? 0 : n
  for (let i = 0; i <= 1000; i++) {
    const q = path.at(i / 1000)
    const { xyz, order } = siFrame(q, out)
    assert.ok(xyz.every(Number.isFinite))
    const sum = order.reduce((a, b) => a + b, 0)
    near(sum / n, q.solid, 1 / n)
    assert.ok(process === 'cool' ? sum >= trend : sum <= trend)
    trend = sum
    for (let j = 1; j < n; j++) assert.ok(order[j] <= order[j - 1])
    const site = tetraCentre(order, initialSi)
    if (site >= 0) {
      assert.ok(order[site] > 0.98 && points[site].adj.every((j) => order[j] > 0.98))
    }
    if (i % 20 === 0) {
      for (let j = 0; j < xyz.length; j += 3)
        for (let a = 0; a < j; a += 3) {
          closest = Math.min(
            closest,
            Math.hypot(xyz[j] - xyz[a], xyz[j + 1] - xyz[a + 1], xyz[j + 2] - xyz[a + 2]),
          )
        }
    }
  }
}
assert.ok(closest > 0.26, 'Visible atom radii overlap in the sampled frame')
const rms = (temperature) => {
  const data = siFrame({ temperature, solid: 1, t: 0.32 }).xyz
  return Math.sqrt(
    data.reduce((sum, v, i) => sum + (v - xyz(points[Math.floor(i / 3)])[i % 3] * siStep) ** 2, 0) /
      data.length,
  )
}
near(rms(1414) / rms(1254), Math.sqrt(1687.15 / 1527.15), 1e-5)
const canvas = Object.assign(new EventTarget(), {
  width: 440,
  height: 680,
  style: {},
  getRootNode() {
    return this
  },
})
let rendered = 0,
  raw,
  tag
const renderer = {
  render(scene) {
    rendered++
    raw = []
    scene.traverse((o) => {
      if (o.isInstancedMesh) {
        const values = o.instanceMatrix.array.slice(0, o.count * 16)
        assert.ok(values.every(Number.isFinite))
        raw.push(values)
      }
      if (o.isPoints) {
        const a = o.geometry.attributes.position.array.slice(0, o.geometry.drawRange.count * 3)
        assert.ok(a.every(Number.isFinite))
        raw.push(a)
      }
    })
  },
}
const scene = silicon153({
  canvas,
  renderer,
  tr: (_, en) => en,
  tag: () =>
    (tag = {
      style: {},
      remove() {
        tag = null
      },
    }),
})
try {
  const history = thermal153(initial153(14)).at
  for (const mode of ['all', 'lattice', 'trace']) {
    const play = (u, selected = 0) => scene.draw({ ...history(u), history, mode, selected }, 440, 680)
    const report = play(0.73)
    const first = raw
    assert.ok(report.ordered && report.count === n)
    if (mode === 'trace') assert.match(tag.textContent, /×8/)
    if (mode === 'lattice') assert.match(tag.textContent, /109.47/)
    for (const u of [0, 0.25, 0.43, 0.66, 0.98, 1]) play(u)
    play(0.51, 152)
    play(0.73)
    assert.deepEqual(raw, first)
    if (mode === 'trace') {
      const now = history(0.46)
      scene.draw({ ...now, history, mode, selected: 0 }, 440, 680)
      const thermal = raw
      const held = (t) => ({ ...now, t })
      scene.draw({ ...now, history: held, mode, selected: 0 }, 440, 680)
      assert.notDeepEqual(raw, thermal, 'Recompute the trail when the sample is held')
      scene.draw({ ...now, history, mode, selected: 0 }, 440, 680)
      assert.deepEqual(raw, thermal)
      play(0.73)
    }
    const previous = rendered
    assert.deepEqual(play(0.73), report)
    assert.equal(rendered, previous)
  }
} finally {
  scene.dispose()
}
assert.equal(tag, null)
const rig = early(14)
try {
  const profiles = (p) => {
    rig.seek(p)
    const arrays = []
    rig.root.traverse((o) => {
      if (o.geometry?.type === 'LatheGeometry' && o.material.isShaderMaterial) {
        const a = o.geometry.attributes.position.array
        assert.ok(a.every(Number.isFinite))
        arrays.push(a.slice())
      }
    })
    assert.equal(arrays.length, 2)
    return arrays
  }
  const start = profiles(0.661)
  assert.notDeepEqual(profiles(0), start)
  assert.notDeepEqual(profiles(1), start)
  assert.deepEqual(profiles(0.661), start)
} finally {
  rig.dispose()
}
console.log(
  'Si · 191 sites, 288 neighbours, ' +
    corners +
    ' complete tetrahedra, 2,002 phases, temperature scaling, three reversible views and two puller surfaces passed',
)
