import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { generatorInstrument } from '../src/experiments/generator156.js'
import { generatorSample } from '../src/micro/generator156-model.js'

const lab = generatorInstrument()
const part = (name) => lab.root.getObjectByName('Te · ' + name)
const rotor = part('rotor')
const blades = rotor.children.filter((o) => o.isInstancedMesh)
const trails = blades.filter((o) => o.material.transparent)
assert.equal(lab.handle.object, part('control'))
assert.equal(blades[0].count, 3)
assert.ok(trails.length > 0)
const pos = blades[0].geometry.attributes.position
for (let i = 0; i < pos.count; i++)
  assert.ok(Math.hypot(pos.getX(i), pos.getY(i)) < 0.704, 'blade contacts the guard')

// Follow the actual copper geometry, rather than rebuilding a second
// index pattern. There must be one unbranched path through every leg.
function instances(name) {
  const mesh = part(name)
  const matrix = new Matrix4()
  return Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix)
    const { x, y, z } = new Vector3().setFromMatrixPosition(matrix)
    return { name, x, y, z, ...mesh.geometry.parameters, edges: [] }
  })
}
const legs = [...instances('n'), ...instances('p')]
const bridges = ['bridge A', 'bridge B', 'bridge turn'].flatMap(instances)
for (const bridge of bridges) {
  const contacts = legs.filter(
    (l) => Math.abs(l.x - bridge.x) < bridge.width / 2 && Math.abs(l.z - bridge.z) < bridge.depth / 2,
  )
  assert.equal(contacts.length, 2)
  assert.notEqual(contacts[0].name, contacts[1].name)
  for (const l of contacts) {
    assert.ok(Math.abs(2 * Math.abs(bridge.y) - bridge.height - l.height) < 1e-6)
    l.edges.push({ end: Math.sign(bridge.y), other: contacts.find((other) => other !== l) })
  }
}
const ends = legs.filter((l) => l.edges.length === 1).sort((a, b) => a.x - b.x)
assert.deepEqual(
  ends.map((l) => l.name),
  ['n', 'p'],
)
assert.ok(ends.every((l) => l.edges[0].end === 1 && l.z > 0.25))
const seen = new Set()
let node = ends[0]
let direction = 1
while (node) {
  assert.ok(!seen.has(node), 'closed loop in thermocouples')
  seen.add(node)
  node = node.edges.find((e) => e.end === direction)?.other
  direction *= -1
}
assert.equal(seen.size, legs.length)
assert.equal(bridges.length, legs.length - 1)

let samples = 0
const defaults = lab.labOptions()
for (const load of [-1, 0, 0.1, 1, 5]) {
  for (const [a, b] of [
    [130, 30],
    [20, 160],
    [73, 73],
  ]) {
    const options = { a, b, load }
    lab.setThermal(options)
    for (const t of [0, 0.05, 0.12, 0.3, 0.47, 0.55, 0.62, 0.699, 0.7, 0.701, 0.78, 0.85, 0.91, 1, 0.4]) {
      const f = generatorSample({ ...options, t })
      lab.seek(t)
      assert.equal(lab.labOptions().thermal.q, t)
      assert.equal(rotor.rotation.z, f.angle)
      assert.ok(trails.every((o) => o.visible === Math.abs(f.spin) > 0.025))
      if (!f.power) assert.ok(!f.spin)
      if (load <= 0 || a === b) assert.ok(!rotor.rotation.z)
      for (const [name, k] of [
        ['A', 1],
        ['B', -1],
      ]) {
        const s = part('spreader ' + name).material
        if (f.delta) assert.equal(s.emissive.r > s.emissive.b, k * f.delta > 0)
        else assert.equal(s.emissiveIntensity, 0)
      }
      if (f.spin) {
        const dt = t === 1 ? -1e-6 : 1e-6
        lab.seek(t + dt)
        const change = (rotor.rotation.z - f.angle) / dt
        assert.equal(Math.sign(change), Math.sign(f.current))
        assert.ok(trails.every((o) => o.rotation.z * change < 0))
        lab.seek(t)
        assert.equal(rotor.rotation.z, f.angle)
      }
      samples++
    }
  }
}

const snapshot = lab.labOptions()
lab.resetLab()
lab.seek(0)
assert.deepEqual(lab.labOptions(), defaults)
lab.configureLab(snapshot)
lab.seek(snapshot.thermal.q)
assert.deepEqual(lab.labOptions(), snapshot)
snapshot.thermal.settings.a = 133
assert.notEqual(lab.labOptions().thermal.settings.a, 133)

console.log('Te bench verified', { samples, legs: legs.length, bridges: bridges.length })
