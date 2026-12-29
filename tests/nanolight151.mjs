// Node checks independent of the host UI and video decoders.
import assert from 'node:assert/strict'
import { dotState, goldState, dotView, goldView, dipoleDirection } from '../src/micro/nanolight151.js'
import { zincBlende, confinementCDF, confinementRadius, profile } from '../src/micro/nanolight151-optics.js'

function near(a, b, eps = 1e-9) {
  assert.ok(Math.abs(a - b) < eps, a + ' differs from ' + b)
}
let energy = Infinity,
  atoms = 0
for (let i = 0; i < 5; i++) {
  const u = i / 4
  const q = dotState(0.66, u)
  assert.equal(q.index, i)
  assert.ok(q.energy < energy)
  near(q.energy * q.wavelength, 1239.8419843, 1e-6)
  energy = q.energy
  near(dotState(0.04 + i * 0.084, u).gain, 0)
  near(dotState(0.18 + i * 0.084, u).gain, 1)
  near(dotState(1, u).gain, 0.65)
  assert.equal(dotState(1, u).wavelength, q.wavelength)
  const { positions, bonds } = zincBlende(i)
  assert.ok(positions.length > atoms)
  atoms = positions.length
  assert.equal(positions.filter((p) => p.k === 1).length, atoms / 2)
  const counts = positions.map(() => 0)
  const neighbors = positions.map(() => [])
  for (const [a, b] of bonds) {
    assert.notEqual(positions[a].k, positions[b].k)
    const vector = positions[a].xyz.map((v, k) => v - positions[b].xyz[k])
    near(Math.hypot(...vector), Math.sqrt(3))
    neighbors[a].push(vector)
    neighbors[b].push(vector.map((x) => -x))
    counts[a]++
    counts[b]++
  }
  assert.equal(Math.max(...counts), 4)
  for (const n of neighbors) {
    for (let a = 1; a < n.length; a++)
      for (let b = 0; b < a; b++)
        near(
          n[a].reduce((sum, d, i) => sum + d * n[b][i], 0),
          -1,
        )
  }
}
near(confinementCDF(0), 0)
near(confinementCDF(1), 1)
near(confinementCDF(0.5), 0.5)
let prev = 0,
  expect = 0
for (let i = 0; i < 4096; i++) {
  const q = (i + 0.5) / 4096
  const r = confinementRadius(q)
  assert.ok(r >= prev && r < 1)
  near(confinementCDF(r), q, 4e-6)
  prev = r
  expect += (r * r) / 4096
}
near(expect, 1 / 3 - 1 / (2 * Math.PI * Math.PI), 1e-5)

for (const input of [0, 0.25, 0.5, 0.75, 1]) {
  let last = 0
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000
    const x = goldState(t, input)
    assert.ok(x.mixed >= 0 && x.mixed <= 1)
    assert.ok(x.gap > 0 && x.gap <= 1.06)
    assert.ok(x.peak >= last && x.peak > 520 && x.peak < 590)
    near(x.power, t * input)
    near(x.mixed, goldState(t * input).mixed)
    near(x.gap + x.mixed, 1.06)
    last = x.peak
  }
}
near(goldState(1, 0).gap, 1.06)
near(goldState(0.86, 1).gap, 0.06)
assert.ok(goldState(0.86, 1).peak > 580)
assert.equal(profile(520, 520, 26), 1)
near(profile(546, 520, 26), 0.5)
for (const d of [0.683, 1, 1.3]) {
  const f = dipoleDirection(0, 0, 0, d)
  near(f.x, 4 / d ** 3)
  near(f.y, 0)
  near(f.z, 0)
  near(dipoleDirection(0, 1.6, 0, d).y, 0)
}

// Inspect actual draw calls after camera changes, reversing the timeline and
// alternating display modes. Both factories must dispose all their labels.
for (const make of [dotView, goldView]) {
  const canvas = Object.assign(new EventTarget(), {
    width: 460,
    height: 530,
    style: {},
    getRootNode() {
      return this
    },
  })
  let sample
  const renderer = {
    domElement: canvas,
    getPixelRatio: () => 1,
    render(scene) {
      scene.updateMatrixWorld()
      sample = []
      scene.traverseVisible((o) => {
        if (!o.geometry) return
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        if (o.isInstancedMesh) {
          assert.ok(o.count <= o.instanceMatrix.count)
          assert.ok(o.instanceMatrix.array.every(Number.isFinite))
        }
        sample.push([o.geometry.type, o.count, ...o.matrixWorld.elements])
      })
    },
  }
  const tags = new Set()
  const tag = (className) => {
    const el = {
      className,
      style: {},
      remove() {
        tags.delete(el)
      },
    }
    tags.add(el)
    return el
  }
  const stage = make({ canvas, renderer, tag, tr: (a, b) => b })
  try {
    for (const focus of ['all', 'charge', 'matter']) {
      const draw = (t) => {
        stage.draw(t, 460, 530, { focus, value: 0.75 })
        return sample
      }
      const start = draw(0.43)
      assert.ok(start.length > 2)
      assert.notDeepEqual(start, draw(0.88))
      assert.deepEqual(start, draw(0.43))
      assert.equal([...tags].find((l) => l.className === 'nl-chart').hidden, focus !== 'matter')
    }
  } finally {
    stage.dispose()
  }
  assert.equal(tags.size, 0)
}
console.log(
  'CdSe · 5 lattices, optical energies and 4096 confinement quantiles. Au · 5005 phases, dipole symmetry, view replay and disposal passed.',
)
