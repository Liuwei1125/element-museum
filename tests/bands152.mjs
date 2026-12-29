import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { experiment } from '../src/experiments/index.js'
import { bands, bandSources } from '../src/micro/bands152.js'

// Reference positions, not fine-structure lines. Guard against accidental
// conversion of a reported band marker into precise atomic level data.
for (const [key, positions] of Object.entries({
  b: [492.7, 518.1, 546.5, 581.2],
  ca: [554, 622],
  cu: [429, 543.1],
})) {
  assert.deepEqual(
    bands[key].map((x) => x.nm),
    positions,
  )
  for (const row of bands[key]) {
    assert.ok(row.label && row.feature)
    assert.ok(!('upper' in row || 'lower' in row || 'aki' in row))
    assert.equal(new URL(row.url).protocol, 'https:')
  }
  assert.equal(new URL(bandSources[key]).protocol, 'https:')
}
assert.ok(bands.b.every((x) => x.label === 'BO₂' && x.from === 'A ²Πᵤ' && x.to === 'X ²Πg'))
const cuoh = bands.cu.find((x) => x.label === 'CuOH')
assert.equal(cuoh.feature, 'origin')
assert.equal(cuoh.nm, Math.round((1e7 / 18406.779 / 1.000278) * 10) / 10)
assert.ok(cuoh.nm >= 535 && cuoh.nm <= 555)

const profiles = new Set()
for (const z of [3, 5, 20, 29]) {
  const m = experiment(z),
    root = m.root.children[0]
  const fields = root.children.filter((c) => c.material?.uniforms?.noise3d)
  assert.equal(fields.length, 2)
  const [base, salt] = fields
  const lights = root.children.filter((o) => o.isPointLight)
  assert.equal(lights.length, 2)
  const u = salt.material.uniforms
  profiles.add(u.profile.value.toArray().join(','))
  function snapshot(t) {
    m.seek(t)
    return [
      base.visible,
      salt.visible,
      ...fields.flatMap((o) => ['power', 'height', 'clock'].map((k) => o.material.uniforms[k].value)),
      ...lights.flatMap((o) => [...o.position.toArray(), o.intensity]),
      ...m.hand.object.position.toArray(),
    ]
  }
  snapshot(0)
  assert.equal(base.visible, z !== 5)
  assert.equal(salt.visible, false)
  if (z === 5) {
    snapshot(0.035)
    assert.equal(base.visible, false)
    snapshot(0.055)
    m.root.updateMatrixWorld()
    const lip = root.children[0].getWorldPosition(new Vector3())
    const igniter = m.hand.object.getWorldPosition(new Vector3())
    assert.ok(igniter.y > lip.y && igniter.y - lip.y < 0.1)
    const offset = Math.hypot(igniter.x - lip.x, igniter.z - lip.z)
    assert.ok(offset > 0.16 && offset < 0.2)
    snapshot(0.064)
    assert.equal(base.visible, true)
    snapshot(0)
  }
  assert.equal(m.hand.spec.method, 'fire')
  const start = m.hand.object.position.clone()
  const from = new Vector3(0.305, 0.318, 0.18)
  m.hand.part.move(from)
  assert.ok(m.hand.object.position.distanceTo(from) < 1e-8)
  m.hand.part.drop(from)
  snapshot(0.47)
  if (z !== 5) assert.ok(m.hand.object.position.distanceTo(m.hand.part.target) < 0.02)
  else assert.ok(!m.hand.object.visible)
  m.hand.part.reset()
  assert.ok(m.hand.object.position.distanceTo(start) < 1e-8)
  const bright = snapshot(0.45)
  assert.ok(base.visible && salt.visible)
  assert.ok(lights.every((l) => l.intensity > 0))
  const energy = u.power.value
  m.setEmission(0.25)
  assert.ok(Math.abs(u.power.value - 0.25 * energy) < 1e-6)
  m.setEmission(0)
  assert.ok(lights.every((l) => !l.intensity))
  assert.ok(fields.every((l) => !l.visible))
  m.setEmission(1)
  assert.deepEqual(snapshot(0.45), bright)
  const frames = Array.from({ length: 241 }, (_, i) => snapshot(i / 240))
  assert.equal(salt.visible, false)
  for (let i = 240; i >= 0; i--) assert.deepEqual(snapshot(i / 240), frames[i])
}
assert.equal(profiles.size, 4)
console.log(
  'Emission · 8 molecular references, 4 distinct flame profiles, hand controls, intensity and 964 reverse seeks passed',
)
