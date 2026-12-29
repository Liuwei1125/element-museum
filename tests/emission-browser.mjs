// Default to the offline museum. MW_URL can point at the development or production web app.
import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
import { catalog, keys, format, phaseAt, mixLight } from '../src/micro/emission152.js'
import { lightLabs, luminous, symbols } from '../src/micro/moments.js'

const url = museumUrl('micro/spectra/he')
const browser = await launchMuseumBrowser()
let page
try {
  const desktop = { width: 1280, height: 810 }
  page = await browser.newPage({ viewport: desktop, locale: 'en-US', reducedMotion: 'reduce' })
  page.setDefaultTimeout(process.env.CI ? 60000 : 12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && /THREE|WebGL|shader/i.test(m.text())) errors.push(m.text().slice(0, 500))
  })
  if (url.protocol === 'file:')
    await page.route(/^https?:/, (r) => {
      errors.push('Network request during offline playback ' + r.request().url())
      return r.abort()
    })
  const at = (selector) => page.locator(selector)
  const sp = (name) => at('[data-sp="' + name + '"]')
  const strip = at('.sp-strip')
  const line = (i) => at('[data-line="' + i + '"]')
  const tick = () => sp('time').inputValue().then(Number)
  const hash = () => new URL(page.url()).hash
  const paint = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
    )
  const seek = (key, value) =>
    sp(key).evaluate((e, n) => {
      e.value = n
      e.dispatchEvent(new Event('input', { bubbles: true }))
    }, value)

  // Read both canvases in the render frame, before the drawing buffer is discarded.
  // A new DOM label on an unchanged or empty scene should not pass.
  async function frame(value, mode) {
    const result = await sp('time').evaluate(
      async (el, { value, mode }) => {
        if (mode) document.querySelector('[data-sp="' + mode + '"]').click()
        el.value = value
        el.dispatchEvent(new Event('input', { bubbles: true }))
        await new Promise(requestAnimationFrame)
        const dst = document.createElement('canvas')
        dst.width = dst.height = 64
        const ctx = dst.getContext('2d', { willReadFrequently: true })
        return ['.mw-photo', '.mw-canvas'].map((selector) => {
          const canvas = document.querySelector(selector)
          ctx.clearRect(0, 0, 64, 64)
          ctx.drawImage(canvas, 0, 0, 64, 64)
          const pixels = ctx.getImageData(0, 0, 64, 64).data
          return {
            colors: new Set(new Uint32Array(pixels.buffer)).size,
            sum: pixels.reduce((a, v, i) => a + (i + 1) * v, 0),
          }
        })
      },
      { value, mode },
    )
    assert.equal(await tick(), value, hash())
    for (const [i, q] of result.entries())
      assert.ok(q.colors > 12, [hash(), i, mode, value, q.colors, 'flat image'].join(' '))
    return result.map((q) => q.sum)
  }
  async function source(k) {
    const key = at('button[data-gas="' + k + '"]')
    if ((await key.getAttribute('aria-pressed')) !== 'true') await key.click()
    await strip.waitFor()
    assert.equal(hash(), '#micro/spectra/' + k)
    assert.equal(await key.getAttribute('aria-pressed'), 'true')
    assert.equal(await at('.sp-strip i').count(), catalog[k].data.length)
    await paint()
  }
  async function reading(k, i, zoom = false) {
    const item = catalog[k].data[i]
    assert.equal(await strip.getAttribute('aria-valuenow'), String(i), k + ' selected index')
    assert.equal(await at('.sp-read strong').innerText(), format(item, zoom), k + ' readout')
    assert.equal(await strip.getAttribute('aria-valuetext'), format(item, zoom) + ' nm')
    const detail = await at('.sp-detail').textContent()
    assert.doesNotMatch(detail, /undefined|NaN|Infinity/)
    if (item.band) {
      assert.ok((await at('.sp-species').innerText()).includes(item.label), k + ' ' + detail)
      assert.ok(!detail.includes('cm⁻¹'), k + ' molecular feature assigned a single atomic level')
    } else {
      assert.ok(detail.includes(item.upper.toFixed(2) + ' → ' + item.lower.toFixed(2)), k + ' ' + detail)
      assert.equal(await at('.sp-top .sp-term').textContent(), item.from)
      assert.equal(await at('.sp-bottom .sp-term').textContent(), item.to)
      assert.equal(await at('.sp-energy').textContent(), item.energy.toFixed(zoom ? 5 : 3) + ' eV')
      if (item.nm >= 780) assert.match(await at('.sp-species').innerText(), /NIR|近红外/i)
    }
    assert.equal(await line(i).getAttribute('aria-pressed'), 'true')
  }
  async function sweep(k) {
    await source(k)
    await reading(k, catalog[k].main)
    const peak = await frame(163, 'all')
    const early = await frame(23)
    const end = await frame(223)
    for (const i of [0, 1])
      assert.ok(new Set([peak[i], early[i], end[i]]).size > 1, k + ' unchanged canvas ' + i)
    assert.deepEqual(await frame(163), peak, k + ' reverse seek')
    const views = [peak[1]]
    for (const name of ['charge', 'matter']) {
      const [left, right] = await frame(163, name)
      assert.equal(await sp(name).getAttribute('aria-pressed'), 'true')
      assert.equal(left, peak[0], k + ' changed macro while changing micro lens')
      views.push(right)
    }
    assert.equal(new Set(views).size, 3, k + ' all three views should differ')
    await sp('all').click()
    for (const i of [0, catalog[k].data.length - 1, catalog[k].main]) {
      await line(i).click()
      await reading(k, i)
    }
    if (['he', 'rb', 'cs'].includes(k)) {
      await paint()
      const spot = await at('.sp-pointer').boundingBox()
      assert.ok(spot, k + ' missing projected spectrum marker')
      await line(1).click()
      await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2)
      await reading(k, catalog[k].main)
    }
    assert.deepEqual(errors, [])
    console.log(k, '· both canvases, 3 lenses, line controls and backward seek passed')
  }
  async function graph() {
    await paint()
    return at('.sp-graph').evaluate((c) => {
      const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      return pixels.reduce((a, v, i) => a + v * (i % 151), 0)
    })
  }
  async function doublet(k) {
    await source(k)
    const i = catalog[k].main
    await line(i).click()
    await sp('zoom').click()
    await reading(k, i, true)
    await sp('width').waitFor()
    await seek('width', 0)
    const narrow = await graph()
    await seek('width', 1000)
    assert.notEqual(await graph(), narrow, k + ' same response at both slit widths')
    await strip.press('ArrowRight')
    await reading(k, i + 1, true)
    await strip.press('ArrowLeft')
    await reading(k, i, true)
    await sp('zoom').click()
    await reading(k, i)
  }
  async function selectLab(id) {
    const b = at('[data-link-id="' + id + '"]')
    if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click()
    await strip.waitFor()
    assert.equal(hash(), '#micro/reaction/' + id)
    assert.equal(await at('button[data-gas]').count(), 0)
    assert.equal(await at('.sp-strip i').count(), catalog[lightLabs[id]].data.length)
    assert.ok(await sp('apply').isVisible())
    await paint()
  }
  async function fits(width, label) {
    // At 894.347 nm the arrowhead straddles the rounded 900 nm frame.
    // Check that the picked line and cursor stay centred inside the visible range.
    const aligned = await strip.evaluate((el) => {
      const frame = el.getBoundingClientRect()
      const cursor = el.querySelector('b').getBoundingClientRect().left
      const picked = el.querySelector('i.picked').getBoundingClientRect()
      return (
        frame.width > 0 &&
        cursor >= frame.left &&
        cursor <= frame.right &&
        Math.abs(picked.left + picked.width / 2 - cursor) < 1
      )
    })
    assert.ok(aligned, width + ' ' + label + ' spectrum cursor misaligned')
    for (const selector of [
      '.mw-bar',
      '.mw-body',
      '.mw-stage',
      '.mw-deck',
      '.mw-panel',
      '.mw-lower',
      '.sp-play',
      '.sp-modes',
      '.sp-linebar',
      '.sp-lines',
    ]) {
      const dims = await at(selector).evaluate((e) => [e.clientWidth, e.scrollWidth, e.clientHeight])
      assert.ok(
        dims[0] > 0 && dims[1] <= dims[0] + 1 && dims[2] > 0,
        [width, label, selector, dims.join('/'), 'overflow'].join(' '),
      )
    }
  }

  await page.goto(url.href, { waitUntil: 'commit' })
  await strip.waitFor()
  assert.equal(await at('button[data-gas]').count(), 12)
  assert.equal(await tick(), 163)
  assert.equal(await sp('time').getAttribute('max'), '240')
  for (const k of ['he', ...keys.filter((k) => k !== 'he')]) await sweep(k)
  for (const k of ['li', 'na', 'rb', 'cs']) await doublet(k)
  await source('ca')
  await line(catalog.ca.main).click()
  await at('.sp-branch summary').click()
  assert.deepEqual(await at('.sp-branch b').allTextContents(), ['13.1%', '39.0%', '47.9%'])
  await line(0).click()
  assert.ok(!(await at('.sp-branch').isVisible()))
  await source('he')
  await line(2).click()
  await sp('save').click()
  await source('na')
  assert.equal(await at('.sp-under i').count(), 7)
  const sample = () => at('.sp-mixture').evaluate((e) => e.style.getPropertyValue('--sample'))
  const current = catalog.na.data[0].nm,
    reference = catalog.he.data[2].nm
  for (const w of [0, 50, 100]) {
    await seek('ratio', w)
    assert.equal(await sample(), mixLight(reference, current, w / 100))
  }
  await line(2).click()
  assert.ok(!(await at('.sp-mix').isVisible()), 'Do not mix a near-IR false colour')
  await line(0).click()
  await sp('clear').click()
  assert.equal(await at('.sp-under i').count(), 0)
  await sp('power').click()
  await at('.sp-strip.sp-dark').waitFor()
  assert.ok(await sp('emit').isDisabled())
  await sp('power').click()
  await sp('emit').click()
  await page.waitForFunction(() => +document.querySelector('[data-sp="time"]').value > 4)
  await seek('time', 120)
  await sp('loop').click()
  await page.waitForFunction(() => +document.querySelector('[data-sp="time"]').value > 122)
  await sp('loop').click()

  // Re-enter with an independent URL so a previous source's zoom/phase cannot mask routing bugs.
  await page.goto(museumUrl('micro/reaction/2').href, { waitUntil: 'commit' })
  await at('[data-link-id="2"]').waitFor()
  assert.equal(await at('[data-link-id]').count(), 29)
  assert.deepEqual(luminous, [2, 3, 5, 10, 11, 20, 29, 37, 55])
  for (const id of luminous) {
    await selectLab(id)
    const k = lightLabs[id]
    const selected = catalog[k].data.length - 1
    await line(selected).click()
    await reading(k, selected)
    await frame(157, 'charge')
    await sp('apply').click()
    await at('#intro h1 span')
      .filter({ hasText: new RegExp('^' + symbols[id] + '$') })
      .waitFor()
    assert.equal(hash(), '#lab/' + symbols[id])
    const target = phaseAt(157 / 240, k) * 1000
    assert.ok(Math.abs(+(await at('#scrub').inputValue()) - target) < 1, id + ' theatre phase')
    await at('#micro-open').click()
    await at('.sp-strip').waitFor()
    assert.equal(hash(), '#micro/reaction/' + id)
    assert.equal(await tick(), 157, id + ' lost phase on return')
    await reading(k, selected)
    assert.equal(await sp('charge').getAttribute('aria-pressed'), 'true')
  }
  console.log('Nine lab routes · linked phase round trips passed')
  for (const [width, height, lang] of [
    [320, 640, 'en'],
    [390, 844, 'zh'],
  ]) {
    await page.setViewportSize({ width, height })
    if (lang === 'zh') await at('.mw-lang').click()
    for (const id of [2, 3, 10, 20, 29, 55]) {
      await selectLab(id)
      // Different ticks force a fresh draw after the previous pane has been composited.
      await frame(width === 320 ? 155 : 161)
      await fits(width, id)
    }
    await at('[data-mw="spectra"]').click()
    for (const k of ['he', 'ne', 'na', 'ca', 'b', 'cu', 'cs']) {
      await source(k)
      await frame(width === 320 ? 165 : 171)
      await fits(width, k)
    }
    await sp('zoom').click()
    await paint()
    await fits(width, 'cs zoom')
    await sp('zoom').click()
    await at('[data-mw="reaction"]').click()
  }
  assert.deepEqual(errors, [])
  console.log('Emission · comparison, optical resolution, emission, 320 px EN and 390 px ZH passed')
} catch (e) {
  console.error('Failed emission scene', page?.url(), e.message)
  throw e
} finally {
  await browser.close()
}
