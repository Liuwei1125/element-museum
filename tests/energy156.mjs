import assert from 'node:assert/strict'
import { generatorSample as sample, module156 as m } from '../src/micro/generator156-model.js'
import { timeline156 } from '../src/micro/scope156.js'
const close = (a, b, e = 1e-9) => assert(Math.abs(a - b) < e, a + ' vs ' + b)
let frames = 0
for (const [a, b] of [
  [130, 30],
  [20, 160],
  [160, 160],
  [120, 121],
  [20, 20],
  [45, 25],
]) {
  for (const load of [-1, 0, 0.05, 0.25, 0.5, 1, 2, 4, 5]) {
    const s = { a, b, load }
    const graph = timeline156({ ...s, pin: { ...s, load: -1 } }, true)
    for (let i = 0; i <= 1000; i++) {
      const t = i / 1000,
        f = sample({ ...s, t }),
        r = sample({ ...s, t, a: b, b: a })
      close(f.delta, f.ta - f.tb)
      close(f.voc, m.alpha * f.delta)
      close(f.voc, f.voltage + f.current * m.r)
      close(f.qHot - f.qCold, f.power)
      close(f.power, f.current * f.voltage)
      close(f.power + 2 * f.joule, f.voc * f.current)
      close(f.power, r.power)
      close(f.voltage, -r.voltage)
      close(f.current, -r.current)
      close(f.angle, -r.angle)
      close(f.drive + f.counter, f.net)
      assert(f.power >= 0 && f.power <= f.available + 1e-10 && f.efficiency <= f.limit + 1e-12)
      assert(graph.main(f) > 0 && graph.main(f) < 100 && graph.aux(f) > 0 && graph.aux(f) < 100)
      if (load === 1) close(f.power, f.available)
      if (load === -1 || load === 0 || i === 700) close(f.power, 0)
      if (i > 0 && i < 1000 && i % 11 === 0) {
        const diff = sample({ ...s, t: t + 1e-6 }).angle - sample({ ...s, t: t - 1e-6 }).angle
        close(diff / 2e-6, 32 * Math.PI * f.spin, 1e-5)
      }
      frames++
    }
  }
}
for (const [load, v, i, p] of [
  [-1, 5.08, 0, 0],
  [0, 0, 2.54, 0],
  [1, 2.54, 1.27, 3.2258],
]) {
  const f = sample({ load, t: 0.43 })
  close(f.voltage, v)
  close(f.current, i)
  close(f.power, p)
}
console.log(
  'Te',
  frames,
  'frames, terminal signs, energy closure, Carnot bound, peak power, angular integral and paired charts passed',
)
