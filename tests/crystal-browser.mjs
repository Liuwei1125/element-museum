import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
import { initial153, thermal153, theatre153 } from '../src/micro/thermal153.js'
const browser = await launchMuseumBrowser()
const url = museumUrl('micro/reaction/7', 'zh')
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    offline: url.protocol === 'file:',
    reducedMotion: 'reduce',
  })
  const errors = []
  p.setDefaultTimeout(process.env.CI ? 60000 : 13500)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320))
  })
  if (url.protocol === 'file:')
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
  const at = (q) => p.locator(q)
  const ctrl = (k) => at('[data-cr="' + k + '"]')
  const tap = (k) => ctrl(k).click()
  const fast = async (id) => {
    await at('[data-fast="' + id + '"]').click()
    await at('[data-fast="' + id + '"][aria-pressed="true"]').waitFor()
  }
  const attr = (k) => at('.mw-panel').getAttribute('data-' + k)
  const wait = () =>
    p.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res(true)))))
  const input = (key, v) =>
    ctrl(key).evaluate((e, v) => {
      e.value = v
      e.dispatchEvent(new Event('input', { bubbles: true }))
    }, v)
  // Draw and sample inside one animation frame so WebGL doesn't discard its buffer.
  // Raster rounding in the browser compositor may vary by a few subpixels.
  const replay = (a, b, label) =>
    a.forEach((v, i) =>
      assert.ok(Math.abs(v - b[i]) <= Math.abs(v) * 0.00005, label + ' ' + i + ' ' + v + ' vs ' + b[i]),
    )
  const checkFrame = async (q, key = 'time') =>
    ctrl(key).evaluate(async (el, q) => {
      el.value = q
      el.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise(requestAnimationFrame)
      const dst = document.createElement('canvas')
      dst.width = dst.height = 83
      const ctx = dst.getContext('2d', { willReadFrequently: true })
      return ['.mw-photo', '.mw-canvas'].map((sel) => {
        const c = document.querySelector(sel)
        ctx.clearRect(0, 0, 83, 83)
        ctx.drawImage(c, 0, 0, 83, 83)
        const px = ctx.getImageData(0, 0, 83, 83).data
        if (new Set(new Uint32Array(px.buffer)).size < 40) throw new Error('Empty render ' + sel + ' at ' + q)
        return px.reduce((a, b, i) => a + b * (i + 1), 0)
      })
    }, q)
  await p.goto(url.href)
  await at('.mc-readout').waitFor()
  await wait()
  assert.equal(await at('[data-link-id]').count(), 29)
  for (const id of [7, 14, 31]) {
    await fast(id)
    const s = initial153(id),
      pr = thermal153(s)
    const q = Math.round(s.t * 1000)
    for (const mode of ['all', 'lattice', 'trace']) {
      await tap(mode)
      const a = await checkFrame(126),
        b = await checkFrame(q)
      assert.notEqual(a[0], b[0], id + ' macro')
      assert.notEqual(a[1], b[1], id + ' micro')
      await checkFrame(940)
      replay(await checkFrame(q), b, id + ' ' + mode + ' non-reversible')
      assert.ok(Math.abs(Number(await attr('solid')) - pr.at(q / 1000).solid) < 0.000001)
    }
    await tap('hold')
    assert.equal(await ctrl('hold').getAttribute('aria-pressed'), 'true')
    const u = await checkFrame(250, 'sample'),
      v = await checkFrame(670, 'sample')
    replay([u[0]], [v[0]], 'still macro')
    assert.notEqual(u[1], v[1])
    assert.equal(await attr('phase'), String(q * 10))
    replay(await checkFrame(250, 'sample'), u, 'hold reverse')
    await tap('hold')
    await tap('all')
    await wait()
    const r = await at('.mw-canvas').boundingBox()
    for (const [x, y] of [
      [0.43, 0.4],
      [0.5, 0.423],
      [0.5, 0.52],
      [0.48, 0.54],
      [0.52, 0.4],
      [0.45, 0.34],
      [0.41, 0.53],
      [0.56, 0.45],
    ]) {
      if (+(await attr('selected'))) break
      await p.mouse.click(r.x + x * r.width, r.y + y * r.height)
      await wait()
    }
    assert.ok(+(await attr('selected')), id + ' particle selection')
    assert.equal(await ctrl('trace').getAttribute('aria-pressed'), 'true')
    const tag = await attr('selected')
    await tap('apply')
    await at('#scrub').waitFor()
    assert.ok(Math.abs(+(await at('#scrub').inputValue()) / 1000 - theatre153(pr.at(s.t))) < 0.0011)
    await at('#micro-open').click()
    await at('.mw-panel[data-phase="' + q * 10 + '"]').waitFor()
    assert.equal(await attr('selected'), tag)
    await tap('all')
    await input('drive', 0)
    await checkFrame(911)
    assert.equal(+(await attr('solid')), s.process === 'cool' ? 0 : 1)
    await input('drive', s.process === 'cool' ? -s.drive : s.drive)
    await checkFrame(912)
    assert.equal(+(await attr('solid')), s.process === 'cool' ? 1 : 0)
    await tap(s.process === 'cool' ? 'heat' : 'cool')
    await checkFrame(987)
    assert.equal(+(await attr('solid')), s.process === 'cool' ? 0 : 1)
    if (id === 7) await tap('cool')
    if (id !== 14) {
      await tap('none')
      const before = await checkFrame(382)
      assert.equal(await attr('stage'), 'super')
      assert.equal(await attr('solid'), '0.000000')
      const c = await at('.mw-photo').boundingBox(),
        k = Math.min(c.width, c.height)
      await p.mouse.click(c.x + c.width * 0.5 + k * 0.159, c.y + c.height * 0.5 + k * 0.071)
      await checkFrame(416)
      assert.equal(await attr('stage'), 'flash')
      const a = await checkFrame(600)
      assert.ok(+(await attr('solid')) > 0)
      assert.notEqual(before[0], a[0])
      await tap('three')
      const b = await checkFrame(601)
      assert.notEqual(a[0], b[0])
      await tap('one')
      replay(await checkFrame(600), a, 'reset seed')
      await at('.mc-barrier summary').click()
      await input('radius', 135)
      assert.match(await at('.mc-barrier input+p').innerText(), /长大/)
      await at('.mc-barrier summary').click()
    }
    if (id === 7) {
      await tap('rose')
      assert.match(await at('.mw-deck .mw-legend').innerText(), /玫瑰/)
      await at('.mc-film summary').click()
      const duration = await at('.mc-film video').evaluate(async (e) => {
        await e.play()
        e.pause()
        return e.duration
      })
      assert.equal(duration, 5.75)
      await at('.mc-film summary').click()
      await tap('pool')
    }
    assert.deepEqual(errors, [])
    console.log(id, '3 lenses, thermal hold, pixel replay, temperature, phase, lab return and pick', tag)
  }
  await tap('rewind')
  await tap('play')
  await p.waitForFunction(() => Number(document.querySelector('.mw-panel').dataset.phase) > 99)
  await tap('play')
  await wait()
  const q = await attr('phase')
  await at('.mw-lang').click()
  await at('.mw-panel[data-phase="' + q + '"]').waitFor()
  await at('.mw-theme').click()
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [812, 375],
  ]) {
    await p.setViewportSize({ width, height })
    if (width === 390) await at('.mw-lang').click()
    for (const id of [7, 14, 31]) {
      await fast(id)
      await wait()
      const bad = await p.evaluate(() =>
        [
          '.mw-body',
          '.mw-lower',
          '.mw-panel',
          '.mc-quick',
          '.mc-readout',
          '.mw-wide',
          '.mc-play',
          '.mc-mode',
          '.mw-stage',
        ].filter((q) => {
          const e = document.querySelector(q)
          return (
            e.scrollWidth > e.clientWidth + 1 ||
            e.clientHeight < (q === '.mc-readout' ? 12 : 25) ||
            e.clientWidth < 95
          )
        }),
      )
      assert.deepEqual(bad, [], width + 'px ' + id + ' ' + bad)
    }
  }
  assert.deepEqual(errors, [])
  console.log('Ice film, timeline playback, no seed, three sites, language, theme, 320/390/812 px passed')
} finally {
  await browser.close()
}
