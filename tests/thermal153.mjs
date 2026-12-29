import assert from 'node:assert/strict'
import {
  initial153,
  thermal153,
  theatre153,
  inverse153,
  materials153,
  seeds153,
  barrier153,
} from '../src/micro/thermal153.js'
import { field153 } from '../src/micro/cell153.js'
let count = 0,
  turns = 0,
  ad = 0
const near = (a, b, tol = 2e-8) => assert.ok(Math.abs(a - b) < tol, a + ' ≠ ' + b)
for (const id of [7, 14, 31]) {
  const m = materials153[id]
  for (const process of ['cool', 'heat']) {
    const dir = process === 'heat' ? 1 : -1,
      init = { ...initial153(id), process }
    const ideal = thermal153(init)
    for (const drive of [0, 0.1, m.drive / 3, m.drive, m.max])
      for (const nuclei of [0, 1, 3])
        for (const seedAt of [0.23, 0.51, 0.87]) {
          const s = { ...init, drive, nuclei, seedAt }
          const { at, onset, dip, plateau, finish } = thermal153(s)
          let prev = at(0)
          near(prev.heat, 0)
          for (let i = 0; i <= 1000; i++) {
            const f = at(i / 1000)
            assert.ok(f.solid >= 0 && f.solid <= 1)
            assert.ok((prev.solid - f.solid) * dir >= -1e-8)
            assert.ok((f.heat - prev.heat) * dir >= -1e-8)
            const dT = f.temperature - m.tm
            // Reconstruct exchanged heat from temperatures and mass on each side.
            const hs = m.cs * dT,
              hl = m.latent + m.cl * dT
            near(
              f.heat,
              hs * f.solid + hl * (1 - f.solid) - (dir > 0 ? -m.start * m.cs : m.latent + m.start * m.cl),
            )
            if (f.stage === 'super') {
              assert.equal(f.solid, 0)
              assert.ok(f.temperature < m.tm + 1e-8)
            }
            if (f.stage === 'melt' || f.stage === 'freeze') near(f.temperature, m.tm)
            if (f.stage === 'flash') {
              near(f.heat, at(onset).heat)
              assert.ok(f.temperature <= m.tm + 1e-7)
              ad++
            }
            if (f.t >= finish) near(f.solid, dir < 0 ? 1 : 0)
            if (!drive) near(f.solid, dir < 0 ? 0 : 1)
            if (id !== 14 && !nuclei && dir < 0) near(f.solid, 0)
            near(f.temperature, at(i / 1000).temperature)
            prev = f
            count++
          }
          if (dip && plateau <= 1) near(at(plateau).solid * m.latent, m.cl * dip)
        }
    for (let p = 0; p <= 1000; p++) {
      const t = inverse153(init, p / 1000)
      near(theatre153(ideal.at(t)), p / 1000)
      turns++
    }
    assert.ok(ideal.finish < 1)
    if (id === 14 || dir > 0) assert.equal(ideal.dip, 0)
  }
}
for (const ice of [true, false])
  for (const nuclei of [1, 3]) {
    const seed = [-0.26, 0.32],
      n = 256
    const pixels = field153(seed, nuclei, ice, n)
    assert.deepEqual(pixels, field153(seed, nuclei, ice, n))
    for (const [x, y] of seeds153(seed, nuclei)) {
      const idx = Math.floor(((y + 1) * n) / 2) * n + Math.floor(((x + 1) * n) / 2)
      assert.ok(pixels[4 * idx] < 6, 'missing growth origin')
    }
    for (const target of [0.08, 0.25, 0.5, 0.75, 0.95]) {
      let solid = 0,
        all = 0
      for (let i = 0; i < n * n; i++) {
        const x = (((i % n) + 0.5) / n) * 2 - 1,
          y = ((((i / n) | 0) + 0.5) / n) * 2 - 1
        if (x * x + y * y > 1) continue
        if ((pixels[4 * i] * 256 + pixels[4 * i + 1]) / 65535 < target) solid++
        all++
      }
      near(solid / all, target, 0.002)
    }
  }
near(barrier153(0, 1), 0)
near(barrier153(1, 1), 1)
assert.ok(barrier153(0.99, 1) < 1 && barrier153(1.01, 1) < 1)
console.log(
  count,
  'enthalpy checks,',
  ad,
  'adiabatic samples,',
  turns,
  'inverse cues, four growth maps and critical work passed',
)
