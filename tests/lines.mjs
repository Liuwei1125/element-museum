import assert from 'node:assert/strict'
import { hydrogen, neon, ink } from '../src/micro/lines.js'
assert.equal(hydrogen.length, 4)
assert.equal(neon.length, 15)
for (const rows of [hydrogen, neon]) {
  let prior = 380
  for (const r of rows) {
    assert.ok(r.nm > prior && r.nm < 740)
    assert.match(ink(r.nm), /^#[0-9a-f]{6}$/)
    prior = r.nm
    // hc/ΔE gives the vacuum wavelength. Air wavelengths are slightly shorter.
    const ratio = 1239.841984332 / (r.nm * r.energy)
    assert.ok(ratio > 1.000265 && ratio < 1.000286, r.nm + ' nm: ' + ratio)
    if (rows === neon) {
      const ju = Number(r.from.at(-1)),
        jl = Number(r.to.at(-1))
      assert.ok(r.upper > r.lower && r.lower > 0 && Math.abs(ju - jl) <= 1 && ju + jl > 0)
      assert.equal((r.energy / 1.239841984332e-4).toFixed(4), (r.upper - r.lower).toFixed(4))
    } else {
      assert.equal(r.to, 'n = 2')
      assert.equal(r.from, 'n = ' + (6 - rows.indexOf(r)))
    }
  }
}
console.log('Spectroscopy: 4 Balmer components, 15 Ne I lines, wavelength/energy and level checks passed')
