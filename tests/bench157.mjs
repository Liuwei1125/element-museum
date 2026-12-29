// Geometry and seek invariants for the two real-time benches. No canvas required.
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { pipes157, jump157 } from '../src/experiments/bench157.js'
import { inductionFrame, landmarks157, seek157 } from '../src/micro/induction157-model.js'

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, a + ' != ' + b)
function part(lab, name) {
  const item = lab.root.getObjectByName(name)
  assert.ok(item, name)
  return item
}
// Probe from the cylinder axis, in its own frame. A cosmetic line across a
// continuous surface must not pass as an insulating gap.
function crosses(mesh, theta) {
  mesh.updateWorldMatrix(true, true)
  const start = mesh.localToWorld(new Vector3())
  const dir = new Vector3(Math.sin(theta), 0, Math.cos(theta)).transformDirection(mesh.matrixWorld)
  return new Raycaster(start, dir).intersectObject(mesh, true).length > 0
}
let samples = 0
function check(lab, id, settings, inspect) {
  lab.setInduction(settings)
  const moments = [0, 0.05, 0.085, 0.145, 0.31, 0.513, 0.53, 0.719, 0.93, 1, ...landmarks157(id, settings)]
  for (const t of moments.concat(moments.slice().reverse())) {
    lab.seek(t)
    const f = inductionFrame(id, { ...settings, t })
    inspect(f)
    near(lab.labOptions().induction.q, t)
    samples++
  }
  // Verify the round trip through the theatre, including independent settings.
  lab.seek(0.225)
  const copy = lab.labOptions()
  lab.resetLab()
  assert.equal(lab.labOptions().induction.settings.split, false)
  lab.configureLab(copy)
  lab.seek(copy.induction.q)
  assert.deepEqual(lab.labOptions(), copy)
  copy.induction.settings.split = !settings.split
  assert.equal(lab.labOptions().induction.settings.split, settings.split)
  inspect(inductionFrame(id, { ...settings, t: 0.225 }))
}

const nd = pipes157()
const copper = part(nd, 'Nd · copper'),
  left = part(nd, 'Nd · reference')
const slit = part(nd, 'Nd · slit'),
  bridge = part(nd, 'Nd · closure'),
  pane = part(nd, 'Nd · X-ray')
const probe = part(nd, 'Nd · probe')
assert.equal(nd.handle.object, copper)
assert.equal(crosses(slit, 0.095), false)
assert.ok(crosses(slit, 0.095 + 0.19) && crosses(slit, 0.095 - 0.19))
near(
  bridge.geometry.parameters.phiLength + part(nd, 'Nd · observation').geometry.parameters.thetaLength,
  2 * Math.PI,
)
const toY = (z) => -0.586 + (z + 0.023) * 4.89
for (const motion of ['drop', 'lift', 'hold'])
  for (const split of [false, true])
    for (const polarity of [1, -1])
      for (const index of [0, 24, 49]) {
        check(nd, 60, { split, polarity, probe: index, motion }, (f) => {
          near(copper.position.y, toY(f.z))
          near(left.position.y, toY(f.freeZ))
          near(probe.position.y, toY(f.loops[index].z))
          assert.equal(slit.visible, split)
          assert.equal(bridge.visible, !split)
          assert.equal(pane.visible, !split)
          for (const bob of [left, copper]) {
            near(Math.cos(bob.rotation.x), polarity)
            const tether = bob.parent.getObjectByName('Nd · tether')
            assert.equal(tether.visible, motion !== 'drop')
            if (tether.visible) near(tether.position.y - tether.scale.y / 2, bob.position.y + 0.095)
            const jaw = bob.parent.getObjectByName('Nd · jaw')
            if (motion === 'drop' && f.t <= 0.05) near(Math.abs(jaw.position.x), 0.2625)
            if (motion !== 'drop' || f.t >= 0.063) assert.ok(Math.abs(jaw.position.x) > 0.31)
            assert.ok(bob.position.y >= toY(-0.023) - 1e-9 && bob.position.y <= toY(0.323) + 1e-9)
          }
        })
      }

const al = jump157()
const ring = part(al, 'Al · ring'),
  open = part(al, 'Al · gap'),
  solid = part(al, 'Al · closed')
assert.equal(al.handle.object, part(al, 'Al · switch'))
assert.equal(crosses(open, 0.43), false)
assert.ok(crosses(open, 0.31) && crosses(open, 0.55) && crosses(solid, 0.43))
const core = part(al, 'Al · core').geometry.parameters.radiusTop
assert.ok(open.geometry.parameters.points.every((p) => p.x > core))
const wire = part(al, 'Al · winding').geometry.parameters
const path = wire.path.getSpacedPoints(1200).reverse() // red terminal to blue
let angle = 0
for (let i = 1; i < path.length; i++) {
  const a = path[i - 1],
    b = path[i]
  assert.ok(a.y > b.y)
  angle += Math.atan2(a.z * b.x - a.x * b.z, a.x * b.x + a.z * b.z)
}
near(angle, 15 * 2 * Math.PI)
assert.ok((path[0].y - path.at(-1).y) / 15 >= 2 * wire.radius)
for (const amplitude of [0, 30, 32])
  for (const resistance of [110, 800])
    for (const split of [false, true])
      for (const polarity of [-1, 1]) {
        check(al, 13, { split, polarity, amplitude, resistance }, (f) => {
          near(ring.position.y, -0.077 + 3.41 * f.z)
          near(al.handle.object.position.z, 0.097 - (f.on ? 0.038 : 0))
          assert.equal(open.visible, split)
          assert.equal(solid.visible, !split)
          if (split || !amplitude) near(ring.position.y, -0.077)
          assert.ok(f.z >= 0 && f.z <= 0.4)
          if (f.t === seek157(13, f.peakTime)) near(f.z, f.apex, 1e-6)
        })
      }
console.log('15.7 bench · geometry, hand-off and reverse seek OK (' + samples + ' frames)')
