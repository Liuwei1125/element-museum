import assert from 'node:assert/strict'
import { atlas } from '../src/micro/atlas152.js'
import { bands } from '../src/micro/bands152.js'
import {
  lightPhase,
  hRadial,
  angularWeight,
  cloudSamples,
  profile,
  spacing,
} from '../src/micro/radiance152-model.js'
import { radianceView } from '../src/micro/radiance152.js'

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b)
const N = 8192
for (const [n, l] of [
  [2, 1],
  [3, 2],
  [4, 2],
  [5, 2],
  [6, 2],
]) {
  const r = hRadial(n, l)
  let avg = 0,
    last = 0,
    S = 0
  for (let i = 0; i < N; i++) {
    const x = r((i + 0.5) / N)
    assert.ok(x > last)
    last = x
    avg += x / N
    S += angularWeight(l, 1 - (2 * (i + 0.5)) / N) / N
  }
  close(avg, (3 * n * n - l * (l + 1)) / 2, 0.005)
  close(S, 1 / (2 * l + 1), 0.00001)
  const samples = cloudSamples({ n, l, h: true }, 32768, l === 2)
  let sum = 0
  for (let j = 0; j < samples.length; j += 3) {
    const r = Math.hypot(samples[j], samples[j + 1], samples[j + 2])
    sum += (samples[j + 1] / r) ** 2
  }
  close(sum / 32768, l === 1 ? 3 / 5 : 11 / 21, 0.01)
}
for (let i = 0; i <= 1000; i++) {
  const p = lightPhase(i / 1000)
  assert.equal(p.upper, i >= 240 && i < 550)
  if (i <= 550 || i >= 900) assert.equal(p.wave, 0)
  const dark = lightPhase(i / 1000, 0)
  assert.equal(dark.collision + dark.emission + dark.wave + dark.incoming + dark.flight, 0)
  assert.equal(dark.upper, false)
}
assert.equal(
  profile(
    'cu',
    atlas.cu.find((x) => x.nm === 510.554),
    false,
  ).composite,
  true,
)
assert.equal(profile('cu', bands.cu[0], false, true).sites.length, 2)
assert.equal(profile('cu', bands.cu[1], false, true).sites.length, 3)
assert.equal(profile('b', bands.b[0], false, true).sites.length, 3)
close(spacing(656.285) / spacing(410.174), 656.285 / 410.174)

// Capture the precise geometry passed to Three, not a phase marker in the UI.
const canvas = Object.assign(new EventTarget(), {
  width: 481,
  height: 610,
  style: {},
  getRootNode() {
    return this
  },
})
const fields = []
let draws = 0
const renderer = {
  render(scene) {
    fields.length = 0
    draws++
    scene.traverse((o) => {
      if (!o.geometry) return
      const geo = o.geometry
      if (geo.isInstancedBufferGeometry) {
        assert.ok(geo.instanceCount > 0 && geo.instanceCount < 4800)
        for (const name of ['rayCentre', 'light', 'span']) {
          const a = geo.attributes[name],
            values = a.array.slice(0, a.itemSize * geo.instanceCount)
          assert.ok(values.every(Number.isFinite))
          fields.push(values)
        }
      }
      if (o.isPoints && o.visible) {
        const xyz = geo.attributes.position.array
        assert.ok(xyz.every(Number.isFinite))
        fields.push(xyz.slice(0, 64))
      }
    })
  },
}
const labels = []
const lens = radianceView({
  canvas,
  renderer,
  tr: (_, en) => en,
  tag: () => {
    let item = {
      style: {},
      remove() {
        item.gone = true
      },
    }
    labels.push(item)
    return item
  },
})
try {
  for (const [key, list] of [...Object.entries(atlas), ...Object.entries(bands)]) {
    for (const line of list) {
      const kind = line.label ? 'band' : ['h', 'he', 'ne'].includes(key) ? 'tube' : 'flame'
      const opts = { key, kind, line, color: '#d23f58', power: 0.83 }
      lens.draw(0.68, 481, 610, opts)
    }
  }
  for (const [key, line, kind] of [
    ['he', atlas.he[4], 'tube'],
    ['mix', atlas.ne[3], 'globe'],
    ['li', atlas.li[4], 'flame'],
    ['cu', bands.cu[1], 'band'],
  ]) {
    for (const focus of ['all', 'charge', 'matter']) {
      const draw = (t) => lens.draw(t, 161, 245, { key, line, kind, focus, color: '#fdab20', power: 1 })
      draw(0.68)
      const first = [...fields]
      for (const t of [0, 0.13, 0.24, 0.29, 0.41, 0.55, 0.57, 0.74, 0.9, 1]) draw(t)
      draw(0.68)
      assert.deepEqual(fields, first)
      const count = draws
      draw(0.68)
      assert.equal(draws, count)
    }
  }
} finally {
  lens.dispose()
}
assert.ok(labels.every((tag) => tag.gone))
console.log(
  'Radiance · 5 hydrogen radial means, angular moments, 1,001 phases, spectral profiles, repeatable field buffers across 4 environments × 3 views passed',
)
