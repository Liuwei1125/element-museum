import assert from 'node:assert/strict'
import {
  hydrogenSites,
  hydrogenState,
  hydrogenView,
  ironSlab,
  ironState,
  ironView,
  captureOxygen,
} from '../src/micro/combustion151.js'
import { align } from '../src/experiments/timing.js'
import times from '../src/witness/times.json' with { type: 'json' }
import rights from '../src/witness/rights.js'
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`)

// Animation units are not ångströms. Preserve atom identity and endpoint angle.
for (const probe of [0, 0.25, 0.5, 0.75, 1]) {
  let prev
  for (let i = 0; i <= 1000; i++) {
    const t = i / 1000
    const sites = hydrogenSites(t, probe)
    assert.equal(sites.length, 6)
    for (const [j, p] of sites.entries()) {
      assert.ok(p.toArray().every(Number.isFinite))
      if (prev) assert.ok(p.distanceTo(prev[j]) < 0.06)
    }
    prev = sites
    for (const sample of [hydrogenState, ironState]) {
      const { heat, progress, front } = sample(t, probe)
      for (const n of [heat, progress, front]) assert.ok(n >= 0 && n <= 1)
      if (i > 0) assert.ok(progress >= sample((i - 1) / 1000, probe).progress)
      if (i === 0 || i === 1000) {
        close(heat, 0)
        close(progress, t)
      }
    }
  }
  const start = hydrogenSites(0, probe),
    end = hydrogenSites(1, probe)
  for (const j of [0, 1]) {
    close(start[2 + 2 * j].distanceTo(start[3 + 2 * j]), Math.hypot(0.39, 0.088))
    const h1 = end[j + 2].clone().sub(end[j]),
      h2 = end[j + 4].clone().sub(end[j])
    close(h1.length(), 0.535)
    close(h2.length(), 0.535)
    close((h1.angleTo(h2) * 180) / Math.PI, 104.5)
  }
  const incoming = captureOxygen(0, probe),
    adsorbed = captureOxygen(1, probe)
  close(incoming.split, 0)
  close(adsorbed.split, 1)
  close(incoming.pair[0].distanceTo(incoming.pair[1]), 0.36)
  close(adsorbed.pair[0].distanceTo(adsorbed.pair[1]), 0.924)
  for (const sample of [hydrogenState, ironState]) {
    const { arrival } = sample(0, probe)
    close(sample(arrival, probe).front, probe)
    assert.ok(sample(arrival, probe).heat > 0.28)
  }
}

// Undo the rotation into the (110) plane. The recovered coordinates
// must be all integer or all half-integer for a BCC reference.
const slab = ironSlab()
assert.equal(new Set(slab.map((p) => p.y)).size, 3)
for (const p of slab) {
  const i = (p.y + 0.43 + p.x) / (0.64 * Math.SQRT2),
    j = (p.y + 0.43 - p.x) / (0.64 * Math.SQRT2),
    k = p.z / 0.64
  for (const n of [i - k, j - k, 2 * k]) close(n, Math.round(n))
  const neighbors = slab.filter((q) => p !== q).map((q) => q.distanceTo(p))
  close(Math.min(...neighbors), (0.64 * Math.sqrt(3)) / 2)
}

// Compare actual drawn buffers after a seek, including spark and gas instances.
for (const view of [hydrogenView, ironView]) {
  const canvas = Object.assign(new EventTarget(), {
    width: 454,
    height: 521,
    style: {},
    getRootNode() {
      return this
    },
  })
  let frame
  const renderer = {
    render(scene) {
      frame = []
      scene.traverse((o) => {
        if (!o.isInstancedMesh) return
        assert.ok(o.count <= o.instanceMatrix.count)
        for (const buf of [o.instanceMatrix, o.instanceColor]) {
          const sub = buf.array.slice(0, o.count * buf.itemSize)
          assert.ok(sub.every(Number.isFinite))
          frame.push(sub)
        }
      })
    },
  }
  const lens = view({
    canvas,
    renderer,
    tr: (zh, en) => en,
    tag: () => ({ style: {}, remove() {} }),
    state: {},
  })
  try {
    for (const focus of ['all', 'charge', 'matter']) {
      const draw = (t) => {
        lens.draw(t, 454, 521, { focus, low: true, value: 0.5 })
        return frame
      }
      const before = draw(view === ironView ? 0.52 : 0.215)
      assert.ok(before.some((a) => a.length > 0))
      for (let i = 0; i <= 40; i++) draw(i / 40)
      assert.deepEqual(draw(view === ironView ? 0.52 : 0.215), before)
    }
  } finally {
    lens.dispose()
  }
}

for (const id of [1, 26, 39, 48, 53]) {
  assert.equal(times[id].length, 144)
  assert.ok(rights[id].lic && rights[id].artist && rights[id].url)
  if (id !== 1 && id !== 26) continue
  const mapped = times[id].map((f) => align(id, f))
  assert.ok(mapped.every((f, i) => i === 0 || f > mapped[i - 1]))
  if (id === 26) assert.ok(mapped[0] > 0.2 && mapped.at(-1) < 0.71)
}
console.log(
  '15.1 · hydrogen inventories and angles, iron BCC slab, local probes, reversible buffers and 5 film indexes passed',
)
