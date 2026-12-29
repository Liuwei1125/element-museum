import assert from 'node:assert/strict'
import { Vector3, DataUtils } from 'three'
import { bromineCell, hydrogenSensor } from '../src/experiments/transport154.js'
import { leverPose } from '../src/experiments/transport154-lever.js'
import { bromineFrame } from '../src/micro/bromine154-model.js'
import { palladiumFrame } from '../src/micro/palladium154-model.js'

// Optical depth is an integral of the ensemble density. Its input texture
// must retain total mass and match the left half of the Fick solution even
// for an abrupt release, a reversed gradient and a fully mixed start.
const cell = bromineCell()
const u = cell.root.getObjectByName('Br₂ · optical column').material.uniforms
function column() {
  return Array.from(u.density.value.image.data, DataUtils.fromHalfFloat)
}
let cells = 0
for (const left of [0, 0.1, 0.5, 0.8, 1])
  for (const rate of [0.25, 1, 2]) {
    const settings = { left, rate, seed: 17, mode: 'trace', selected: 232, speed: 0.5 }
    cell.setTransport(settings)
    for (const t of [0, 0.001, 0.002, 0.03, 0.58, 1, 0.11]) {
      cell.seek(t)
      const f = bromineFrame({ ...settings, t })
      const c = column()
      const mean = (values) => values.reduce((a, b) => a + b, 0) / c.length
      assert(Math.abs(mean(c) - 1) < 0.001)
      assert(Math.abs(mean(c.slice(0, c.length / 2)) - f.expectedLeft / f.total) < 0.001)
      if (left === 0.5) assert(c.every((x) => x === 1))
      if (t === 0) assert.equal(u.gate.value, 0)
      if (t >= 0.002) assert.equal(u.gate.value, 1)
      cells++
    }
    const saved = cell.labOptions(),
      state = column()
    assert.deepEqual(saved, { transport: { settings, q: 0.11 } })
    cell.resetLab()
    cell.seek(1)
    cell.configureLab(saved)
    cell.seek(0.11)
    assert.deepEqual(column(), state)
  }

// Independent vector check of specular reflection. Doubling the slope angle
// must move the spot monotonically across the detector, never off its face.
let last = Infinity
for (let i = 0; i <= 1000; i++) {
  const { source, target, hit, f, bend } = leverPose(i / 1000)
  const n = new Vector3(Math.sin(f * bend), Math.cos(f * bend), 0)
  const incoming = hit.clone().sub(source).normalize()
  const outgoing = target.clone().sub(hit).normalize()
  assert(incoming.reflect(n).distanceTo(outgoing) < 1e-7)
  assert(f > 0 && f < 1)
  assert(target.y >= -0.68 && target.y <= 1.001)
  assert(target.y < last)
  last = target.y
}

const sensor = hydrogenSensor()
const film = sensor.root.getObjectByName('Pd film')
const strip = () => film.geometry.attributes.position.array.slice()
const cold = strip()
let samples = 0
for (const pressure of [0.25, 0.6, 1]) {
  const settings = { pressure, mode: 'trace', selected: 2, speed: 0.25 }
  sensor.setTransport(settings)
  sensor.seek(0.55)
  const hot = strip(),
    pending = sensor.labOptions()
  assert.deepEqual(pending, { transport: { q: 0.55, settings } })
  assert.notDeepEqual(hot, cold)
  sensor.seek(1)
  assert.deepEqual(strip(), cold)
  sensor.resetLab()
  sensor.configureLab(pending)
  sensor.seek(0.55)
  assert.deepEqual(strip(), hot)
  for (let i = 0; i <= 80; i++) {
    const t = i / 80
    sensor.seek(t)
    const { loading } = palladiumFrame({ pressure, t })
    const { hit } = leverPose(loading)
    film.geometry.computeBoundingBox()
    const bounds = film.geometry.boundingBox
    assert(hit.x > bounds.min.x && hit.x < bounds.max.x)
    assert(hit.y > bounds.min.y && hit.y <= bounds.max.y + 1e-6)
    assert(bounds.min.y > -0.775)
    samples++
  }
}
console.log(
  'Transport · ' +
    cells +
    ' optical columns, 1001 reflection angles, ' +
    samples +
    ' beam states and reversible lab settings passed',
)
