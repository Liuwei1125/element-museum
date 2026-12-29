// Run with node tests/linked.mjs. No DOM, WebGL, network or production build needed.
import assert from 'node:assert/strict'
import { balance, entry, linked, moments, momentIndex, windows } from '../src/micro/moments.js'
import { potassiumPhase, potassiumSites } from '../src/micro/burst-k.js'
import { magnesium, mgEvents } from '../src/micro/burn-mg.js'
import { a7, biFilm, filmPath } from '../src/micro/bismuth.js'
import { precipitate } from '../src/micro/precipitate.js'

function near(actual, expected, tol = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tol, actual + ' differs from ' + expected)
}
const hits = [0.024, 0.12, 0.17]
assert.deepEqual(new Set(linked), new Set([12, 19, 51, 82, 83]))
for (const id of linked)
  for (const hit of id === 19 ? hits : [0.12]) {
    const rows = moments(id, hit)
    assert.ok(rows.length >= 4)
    assert.equal(rows[0].start, 0)
    for (const [i, row] of rows.entries()) {
      const end = rows[i + 1]?.start ?? 1
      assert.ok(row.start < row.at && row.at < end && end <= 1, id + ' chapter ' + i)
      assert.equal(momentIndex(rows, row.at), i)
      assert.equal(momentIndex(rows, row.start), i)
      assert.equal(momentIndex(rows, end - 1e-8), i)
      for (const pair of [row.title, row.body]) {
        assert.equal(pair.length, 2)
        assert.ok(pair.every((t) => t.trim()))
      }
    }
    assert.equal(momentIndex(rows, 1), rows.length - 1)
    assert.ok(rows.some((r) => r.at === entry[id]))
    const [a, b, rate] = windows[id]
    assert.ok(0 <= a && a < b && b <= 1 && 0 < rate && rate < 1)
    if (id === 19) assert.equal(rows[1].start, hit)
  }

// Read the visible equations, including ionic charges and electron symbols.
// This intentionally covers only the simple formulas in these three ledgers.
function inventory(side) {
  const counts = { charge: 0 }
  for (const term of side.split(' + ')) {
    const [, coefficient, formula, magnitude, sign] = term
      .replace(' (s)', '')
      .match(/^(\d*)([A-Za-z₀-₉]+)([²³]?)([⁺⁻]?)$/u)
    const n = Number(coefficient || 1)
    counts.charge += n * Number(magnitude.normalize('NFKC') || 1) * { '⁺': 1, '⁻': -1, '': 0 }[sign]
    if (formula === 'e') continue
    for (const [, symbol, sub] of formula.normalize('NFKC').matchAll(/([A-Z][a-z]?)(\d*)/g)) {
      counts[symbol] = (counts[symbol] ?? 0) + n * Number(sub || 1)
    }
  }
  return counts
}
for (const id of [12, 19, 82]) {
  const [halves, net, count] = balance[id]
  for (const equation of [...halves, net]) {
    const [before, after] = equation.split(' → ')
    assert.deepEqual(inventory(before), inventory(after), equation)
  }
  if (id === 82) continue
  assert.equal(count, id === 12 ? 4 : 2)
  const [loss, gain] = halves
  assert.ok(loss.endsWith(count + 'e⁻') && gain.includes(count + 'e⁻ →'))
}
assert.deepEqual(inventory(balance[12][1].split(' → ')[0]), { charge: 0, Mg: 2, O: 2 })
assert.deepEqual(inventory(balance[19][1].split(' → ')[0]), { charge: 0, K: 2, H: 4, O: 2 })

// Mg's light and front are continuous. The integer charge ledger changes
// once as the front crosses the selected quartet halfway along the ribbon.
near(mgEvents(0).front, -0.089)
near(mgEvents(0.435).front, 0.4965)
near(mgEvents(1).front, 1.096)
for (const [t, light] of [
  [0.06104, 0],
  [0.06397, 1],
  [0.762, 1],
  [0.865, 0],
])
  near(mgEvents(t).light, light)
let previous = mgEvents(0)
for (let n = 0; n <= 10000; n++) {
  const t = n / 10000,
    e = mgEvents(t)
  assert.equal(e.electrons, t < 0.435 ? 0 : balance[12][2])
  assert.ok(e.front >= previous.front && e.front - previous.front < 0.001)
  assert.ok(e.light >= 0 && e.light <= 1 && Math.abs(e.light - previous.light) < 0.06)
  previous = e
}

for (const hit of hits) {
  assert.equal(potassiumPhase(hit - 1e-8, hit).contact, false)
  assert.equal(potassiumPhase(hit, hit).contact, true)
  for (const [t, flash] of [
    [0.445, 0],
    [0.448, 1],
    [0.453, 1],
    [0.512, 0],
  ])
    near(potassiumPhase(t, hit).flash, flash)
  near(potassiumPhase(0.3, hit).exchange, 1)
  near(potassiumPhase(0.443, hit).split, 1)
  let last,
    prior = potassiumPhase(0, hit)
  for (let n = 0; n <= 1000; n++) {
    const t = n / 1000,
      p = potassiumPhase(t, hit),
      sites = potassiumSites(t, hit)
    assert.equal(p.contact, t >= hit)
    if (t <= hit) assert.equal(p.exchange, 0)
    if (t <= 0.3) assert.equal(p.split, 0)
    for (const key of ['exchange', 'split', 'flash']) {
      assert.ok(p[key] >= 0 && p[key] <= 1)
      assert.ok(Math.abs(p[key] - prior[key]) < (key === 'flash' ? 0.5 : 0.013))
      if (key !== 'flash') assert.ok(p[key] >= prior[key])
    }
    assert.deepEqual(
      sites.map((site) => site.mark),
      ['A', 'B'],
    )
    for (const [i, site] of sites.entries()) {
      for (const key of ['k', 'o', 'h', 'tracer']) {
        assert.ok(site[key].toArray().every(Number.isFinite))
        if (last) assert.ok(site[key].distanceTo(last[i][key]) < 0.05)
      }
      near(site.o.distanceTo(site.h), 0.476)
      if (t <= hit) {
        near(site.o.distanceTo(site.tracer), 0.476)
        near((site.tracer.clone().sub(site.o).angleTo(site.h.clone().sub(site.o)) * 180) / Math.PI, 104.5)
      }
    }
    if (t >= 0.3) near(sites[0].tracer.distanceTo(sites[1].tracer), 0.368)
    last = sites
    prior = p
  }
  const bookmarked = potassiumSites(0.23, hit)
  potassiumSites(1, hit)
  assert.deepEqual(potassiumSites(0.23, hit), bookmarked)
}
assert.notDeepEqual(potassiumSites(0.075, 0.024), potassiumSites(0.075, 0.17))

// Independent propagation formula by Snell's law. This does not model the
// phase on reflection at a complex metal interface.
for (const d of [0, 43, 136])
  for (const angle of [0, 22.5, 52, 79]) {
    const n = 2.1,
      sin = Math.sin((angle * Math.PI) / 180)
    const { refracted, delay } = filmPath(d, angle, n)
    near(n * Math.sin(refracted), sin)
    near(delay, 2 * d * Math.sqrt(n * n - sin * sin))
    near(biFilm(0.64, d, angle).delay, delay)
  }
near(biFilm(0, undefined, 0).d, 0)
near(biFilm(1, undefined, 0).d, 136)
const lattice = a7()
const interior = lattice.filter(([x, y, z]) => Math.hypot(x, z) < 6 && Math.abs(y) < 3)
assert.ok(interior.length >= 2)
for (const p of interior) {
  const distances = lattice
    .filter((q) => q !== p)
    .map((q) => Math.hypot(...q.map((v, i) => v - p[i])))
    .sort((x, y) => x - y)
  for (const d of distances.slice(0, 3)) near(d, 3.06013, 0.001)
  for (const d of distances.slice(3, 6)) near(d, 3.51217, 0.001)
  assert.ok(distances[6] > 4)
}

// The Pb/Sb stages expose no scalar model. Inspect the actual instance
// buffers just before a render, without creating a WebGL context.
function inspect(id, geometry, check) {
  let selected
  const canvas = Object.assign(new EventTarget(), {
    width: 400,
    height: 500,
    style: {},
    getRootNode() {
      return this
    },
  })
  const renderer = {
    domElement: canvas,
    render(scene) {
      selected = []
      scene.traverse((o) => {
        if (!o.isInstancedMesh || o.geometry.type !== geometry) return
        for (let i = 0; i < o.count; i++) {
          const m = o.instanceMatrix.array.subarray(i * 16, (i + 1) * 16)
          assert.ok(m.every(Number.isFinite))
          selected.push({ y: m[13], r: o.instanceColor.getX(i), b: o.instanceColor.getZ(i) })
        }
      })
    },
  }
  const init = id === 12 ? magnesium : precipitate
  const stage = init({
    id,
    renderer,
    canvas,
    state: {},
    tr: (zh, en) => en,
    tag: () => ({ style: {}, dataset: {}, remove() {} }),
  })
  try {
    check((t, focus = 'all') => {
      stage.draw(t, 400, 500, { low: true, focus, dt: 0 })
      return selected
    })
  } finally {
    stage.dispose()
  }
}
inspect(12, 'SphereGeometry', (sample) => {
  const ions = sample(1)
  assert.equal(ions.length, 64)
  assert.equal(ions.filter(({ r, b }) => b > r).length, 32)
})
inspect(82, 'SphereGeometry', (sample) => {
  assert.equal(sample(0.149, 'charge').length, 0)
  const motif = sample(0.449, 'charge')
  assert.ok(motif.length > 0)
  const lead = motif.filter((site) => site.r === 1)
  assert.equal(lead.length * 3, motif.length)
  const center = lead[0].y
  assert.equal(motif.filter((site) => site.r === 0 && site.y < center).length, lead.length)
  assert.equal(motif.filter((site) => site.r === 0 && site.y > center).length, lead.length)
  for (const site of motif) near(Math.abs(site.y - center), site.r ? 0 : 0.106, 1e-6)
})
inspect(51, 'IcosahedronGeometry', (sample) => {
  const mean = (list) => list.reduce((s, p) => s + p.y, 0) / list.length
  assert.equal(sample(0).length, 0)
  const early = sample(0.15),
    late = sample(0.98)
  assert.ok(early.length > 0 && late.length > early.length)
  assert.ok(mean(early) > mean(late))
  assert.deepEqual(sample(0.15), early)
})
console.log(
  'Five linked timelines, Mg/K continuity and balance, A7 neighbours and optics, MgO/PbI₂/Sb₂S₃ instance checks passed.',
)
