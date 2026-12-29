import assert from 'node:assert/strict'
import { experiment } from '../src/experiments/index.js'
import { pinningState, pinnedOffset } from '../src/micro/pinning151-model.js'
import { pinningView } from '../src/micro/pinning151.js'
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b)

// Exercise the museum factory, including its post-processing layer which
// overrides the magnet motion from the base model.
const bench = experiment(39)
let magnet
bench.root.traverse((m) => {
  if (m.isGroup && Math.abs(m.scale.y - 0.741) < 1e-6 && m.children[0]?.geometry?.type === 'CylinderGeometry')
    magnet = m
})
assert.ok(magnet)
for (let j = 0; j <= 1000; j++) {
  const t = j / 1000
  const a = pinningState(t, 0),
    b = pinningState(t, 1)
  close(a.x, -b.x)
  close(pinningState(t, 0.5).x, 0)
  if (t <= 0.48) close(a.x, 0)
  if (t >= 0.556 && t <= 0.62) close(b.x, 0.204)
  assert.ok(Math.abs(a.x) <= 0.204)
  close(pinnedOffset(0, b.deflection), 0)
  assert.ok(a.y >= 0.219)
  assert.ok(a.pinned >= 0 && a.pinned <= 1)
  if (j % 10) continue
  for (const value of [0, 0.5, 0.82, 1]) {
    bench.configureLab({ value })
    bench.seek(t)
    const { x, y, pitch, spin, tilt } = pinningState(t, value)
    close(magnet.position.x, x)
    close(magnet.position.y, y)
    close(magnet.rotation.x, pitch)
    close(magnet.rotation.y, spin)
    close(magnet.rotation.z, tilt)
  }
}
bench.resetLab()
bench.seek(0.58)
close(magnet.position.x, 0)
assert.ok(pinningState(0.704, 1).x < 0)
assert.ok(Math.abs(pinningState(0.864, 1).x) < 0.03)
close(pinningState(1, 0).x, 0)
close(pinningState(0.620001, 1).x, 0.204, 1e-8)

const canvas = Object.assign(new EventTarget(), {
  style: {},
  width: 512,
  height: 580,
  getRootNode() {
    return this
  },
})
let frame
const renderer = {
  render(scene) {
    let line, tubes
    scene.traverseVisible((m) => {
      if (m.geometry?.attributes.band) line = m.geometry
      if (m.isInstancedMesh && m.geometry?.type === 'IcosahedronGeometry') tubes = m
    })
    assert.ok(line)
    const indices = line.index.array.slice(0, line.drawRange.count)
    assert.ok(indices.length > 0)
    const points = indices.reduce((max, i) => Math.max(max, i + 1), 0)
    assert.ok(points <= line.attributes.position.count)
    const pos = line.attributes.position.array.slice(0, points * 3)
    assert.ok(pos.every(Number.isFinite))
    const defects = tubes?.instanceMatrix.array.slice(0, tubes.count * 16)
    frame = { pos, defects }
  },
}
const instance = pinningView({
  canvas,
  renderer,
  state: {},
  tag: () => ({ style: {}, remove() {} }),
  tr: (a, b) => b,
})
const sample = (t, focus, value) => {
  instance.draw(t, 512, 580, { focus, value })
  return frame
}
try {
  for (const focus of ['all', 'charge', 'matter']) {
    const right = sample(0.58, focus, 1)
    const left = sample(0.58, focus, 0)
    assert.notDeepEqual(left.pos, right.pos)
    if (focus === 'matter') {
      assert.ok(right.defects.length > 0)
      assert.deepEqual(right.defects, left.defects)
    }
    const relaxed = sample(1, focus, 1)
    assert.deepEqual(sample(1, focus, 0), relaxed)
    assert.deepEqual(sample(0.58, focus, 1), right)
  }
} finally {
  instance.dispose()
}
console.log(
  'YBCO · 1,001 phases, 404 macro transforms, three reversible views and fixed defect geometry passed',
)
