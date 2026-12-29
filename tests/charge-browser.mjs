import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
import { conductionSample } from '../src/micro/conduction155-model.js'
import { capacitorSample } from '../src/micro/capacitor155-model.js'
import { seleniumSample } from '../src/micro/selenium155-model.js'
const browser = await launchMuseumBrowser()
const url = museumUrl('micro/reaction/49', 'zh')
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
  const ctrl = (k) => at('[data-ec="' + k + '"]')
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
  assert.equal(await at('[data-link-id]').count(), 34)
  const dirs = () => p.locator('.ec-directions b').evaluateAll((els) => els.map((el) => Number(el.dataset.dir)))
  const current = async () => Number(await at('.mc-readout strong').first().innerText())
  for (const [id, alt, sample, q] of [
    [49, 'drift', 380, 523],
    [34, 'hole', 482, 428],
    [73, 'field', 150, 585],
  ]) {
    const se = id === 34,
      ta = id === 73,
      ito = id === 49
    const f = { 49: conductionSample, 34: seleniumSample, 73: capacitorSample }[id]
    await fast(id)
    await wait()
    for (const mode of ['all', alt, 'trace']) {
      await tap(mode)
      const a = await checkFrame(45),
        b = await checkFrame(q)
      assert.notEqual(a[0], b[0], id + ' macro')
      assert.notEqual(a[1], b[1], id + ' micro')
      await checkFrame(898)
      replay(await checkFrame(q), b, id + ' ' + mode)
      assert.ok(Math.abs((await current()) - f({ t: q / 1000 }).current) < 0.00051)
    }
    const initial = await attr('selected')
    await tap('next')
    await wait()
    assert.notEqual(await attr('selected'), initial)
    await tap('prev')
    await tap('pin')
    await wait()
    const dir = await dirs()
    assert.deepEqual(dir, ta ? [1, 1, -1] : se ? [1, -1, 1, 1] : [1, -1, 1])
    await at('.ec-old').waitFor({ state: 'attached' })
    const before = await current()
    if (ta) {
      await input('drive', 160)
      await wait()
      assert.ok((await current()) > before)
      await input('time', 470)
      await wait()
      assert.deepEqual(await dirs(), [1, 0, 0])
      assert.equal(await current(), 0)
      await input('time', sample)
      await wait()
      assert.deepEqual(await dirs(), [1, -1, 1])
    } else {
      await tap('reverse')
      await wait()
      assert.deepEqual(
        await dirs(),
        dir.map((n) => -n),
      )
      assert.equal(await current(), -before)
      await tap('zero')
      await wait()
      assert.deepEqual(
        await dirs(),
        dir.map(() => 0),
      )
      if (se) {
        assert.ok(+(await at('.mc-read output').first().innerText()) > 0.8)
        await input('drive', 0)
        await wait()
        assert.equal(+(await at('.mc-read output').first().innerText()), 0)
      } else {
        await tap('again')
        await wait()
        assert.equal(+(await at('.mc-read output').nth(1).innerText()), 0)
      }
    }
    await tap('restore')
    await input('time', q)
    await wait()
    assert.equal(await current(), before)
    assert.equal(await at('.ec-old').count(), 0)
    const drive = ito ? 130 : se ? 85 : 80
    await input('drive', drive)
    if (se) await input('spot', 44)
    await input('time', sample)
    await wait()
    assert.ok(
      Math.abs(
        (await current()) -
          f({ t: sample / 1000, [ito ? 'scatter' : se ? 'intensity' : 'resistance']: drive / 100 }).current,
      ) < 0.00051,
    )
    await input('time', 151)
    await tap('all')
    await wait()
    await checkFrame(q)
    const box = await at('.mw-canvas').boundingBox()
    for (const [x, y] of [
      [0.24, 0.5],
      [0.17, 0.47],
      [0.8, 0.51],
      [0.9, 0.45],
      [0.1, 0.53],
      [0.43, 0.4],
      [0.51, 0.46],
      [0.55, 0.42],
      [0.41, 0.45],
      [0.5, 0.54],
      [0.39, 0.54],
      [0.49, 0.37],
      [0.5, 0.52],
      [0.42, 0.57],
      [0.47, 0.47],
      [0.54, 0.35],
      [0.52, 0.51],
    ]) {
      if ((await ctrl('trace').getAttribute('aria-pressed')) === 'true') break
      await p.mouse.click(box.x + x * box.width, box.y + y * box.height)
      await wait()
    }
    assert.equal(await ctrl('trace').getAttribute('aria-pressed'), 'true', id + ' particle selection')
    const tag = await attr('selected')
    await tap('wide')
    await wait()
    assert.ok(!(await at('.mw-deck').isVisible()))
    await tap('wide')
    await tap('reset')
    await tap('apply')
    await at('#scrub').waitFor()
    assert.equal(+(await at('#scrub').inputValue()), q)
    await at('#micro-open').click()
    await at('.mw-panel[data-phase="' + q * 10 + '"]').waitFor()
    assert.equal(await attr('selected'), tag)
    assert.equal(await ctrl('drive').inputValue(), String(drive))
    if (se) assert.equal(await ctrl('spot').inputValue(), '44')
    assert.deepEqual(errors, [])
    console.log(id, '3 modes, macro & micro replay, counts, settings, physical pick, lab handoff', tag)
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
    for (const id of [49, 34, 73]) {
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
  console.log('Photo, film, RC clock, language, theme, 320/390/812 px passed')
} finally {
  await browser.close()
}
