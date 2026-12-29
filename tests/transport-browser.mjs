import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
import { bromineFrame } from '../src/micro/bromine154-model.js'
import { palladiumFrame } from '../src/micro/palladium154-model.js'
const browser = await launchMuseumBrowser()
const url = museumUrl('micro/reaction/35', 'zh')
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
  const ctrl = (k) => at('[data-mt="' + k + '"]')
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
  assert.equal(await at('[data-link-id]').count(), 36)
  const amounts = async () => (await p.locator('.mt-strip b').allTextContents()).map(Number)
  for (const id of [35, 46]) {
    const br = id === 35
    await fast(id)
    const q = br ? 213 : 540
    for (const mode of ['all', br ? 'origin' : 'sites', 'trace']) {
      await tap(mode)
      const a = await checkFrame(12),
        b = await checkFrame(q)
      assert.notEqual(a[0], b[0], id + ' macro')
      assert.notEqual(a[1], b[1], id + ' micro')
      await checkFrame(861)
      replay(await checkFrame(q), b, id + ' ' + mode)
      const f = br ? bromineFrame({ t: q / 1000 }) : palladiumFrame({ t: q / 1000 })
      assert.deepEqual(
        await amounts(),
        br ? [f.recentLR, f.recentRL, f.recentNet] : [f.gas, f.adsorbed, f.absorbed],
      )
    }
    const selected = await attr('selected')
    await tap('next')
    await wait()
    assert.notEqual(await attr('selected'), selected)
    await tap('prev')
    if (br) {
      const atNet = async () => Number(await at('.mc-readout strong').first().innerText())
      assert.ok((await atNet()) > 0)
      await tap('reverse')
      await wait()
      assert.ok((await atNet()) < 0)
      await tap('equal')
      await input('time', 102)
      await wait()
      const a = await checkFrame(q)
      assert.equal(+(await at('.mc-readout strong').last().innerText()), 0)
      const [lr, rl, net] = await amounts()
      assert.ok(lr > 0 && rl > 0 && net === lr - rl)
      await input('time', 113)
      await tap('again')
      const b = await checkFrame(q)
      replay([a[0]], [b[0]], 'continuum')
      assert.notEqual(a[1], b[1])
      await input('left', 82)
      await input('drive', 55)
      await at('.mc-film summary').click()
      assert.ok(
        await at('.mc-film video').evaluate(async (el) => {
          await el.play()
          el.pause()
          return el.duration > 2
        }),
      )
      await at('.mc-film summary').click()
    } else {
      await input('time', 324)
      await input('drive', 60)
      await wait()
      await checkFrame(q)
      assert.deepEqual(await amounts(), [4, 0, 12])
      await checkFrame(1000)
      assert.deepEqual(await amounts(), [10, 0, 0])
      await tap('out')
      await wait()
      assert.ok(+(await attr('phase')) >= 6200)
    }
    await input('time', 151)
    await tap('all')
    await wait()
    await checkFrame(q)
    const box = await at('.mw-canvas').boundingBox()
    for (const [x, y] of [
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
    assert.equal(await ctrl('drive').inputValue(), br ? '55' : '60')
    if (br) assert.equal(await ctrl('left').inputValue(), '82')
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
    for (const id of [35, 46]) {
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
  console.log('Wuppertal film and transport clock, language, theme, 320/390/812 px passed')
} finally {
  await browser.close()
}
