// Run against the self-contained release, or MW_URL=http://127.0.0.1:5173/ during development.
import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
const url = museumUrl('micro/cloud')
const browser = await launchMuseumBrowser()
try {
  const desktop = { width: 1280, height: 800 }
  const page = await browser.newPage({ viewport: desktop, locale: 'en-US', reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && /THREE|WebGL|shader/i.test(m.text())) errors.push(m.text().slice(0, 500))
  })
  page.setDefaultTimeout(process.env.CI ? 60000 : 12000)
  const at = (s) => page.locator(s)
  const click = (s) => at(s).click()
  const text = (s) => at(s).innerText()
  const sp = (id) => at('[data-sp="' + id + '"]')
  const power = () => sp('power').click()
  const pixels = () =>
    at('.mw-photo').evaluate((source) => {
      const dest = document.createElement('canvas')
      dest.width = dest.height = 100
      const c = dest.getContext('2d')
      c.drawImage(source, 0, 0, 100, 100)
      return c.getImageData(0, 0, 100, 100).data.reduce((s, v, i) => s + (i % 4 === 3 ? 0 : v), 0)
    })
  const redraw = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))))
  if (url.protocol === 'file:') {
    await page.route(/^https?:/, (r) => {
      errors.push('Unexpected network request: ' + r.request().url())
      return r.abort()
    })
  }
  await page.goto(url.href, { waitUntil: 'commit' })
  await click('[data-hc="spectra"]')
  await at('.sp-strip').waitFor()
  await redraw()
  assert.equal(await text('.sp-read strong'), '656.29')
  assert.equal(await at('.sp-strip i').count(), 4)
  const lit = await pixels()
  await power()
  await at('.sp-strip.sp-dark').waitFor()
  await redraw()
  assert.ok(lit > (await pixels()), 'Hydrogen tube did not dim')
  assert.ok(await sp('emit').isDisabled())
  await power()
  await sp('save').click()
  await click('[data-gas="ne"]')
  assert.equal(await at('.sp-under i').count(), 4)
  assert.equal(await at('.sp-strip i').count(), 15)
  assert.equal(await text('.sp-read strong'), '640.22')
  assert.match(await text('.sp-detail'), /149657.04.*134041.84/)
  await at('.sp-strip').press('ArrowLeft')
  assert.equal(await text('.sp-read strong'), '638.30')
  await at('.sp-strip').press('ArrowRight')
  assert.equal(await text('.sp-read strong'), '640.22')
  await sp('emit').click()
  await page.waitForFunction(() => Number(document.querySelector('[data-sp="time"]').value) > 4)
  await sp('time').evaluate((el) => {
    el.value = 144
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await redraw()
  assert.equal(await sp('time').inputValue(), '144')
  assert.ok(await at('.sp-wave').evaluate((el) => Number(el.style.opacity) > 0.9))
  await click('[data-mw="atom"]')
  await click('[data-mw="spectra"]')
  await redraw()
  assert.equal(await sp('time').inputValue(), '144')
  await sp('loop').click()
  await page.waitForFunction(() => Number(document.querySelector('[data-sp="time"]').value) > 146)
  await sp('loop').click()
  await sp('clear').click()
  const neon = await pixels()
  await power()
  await redraw()
  assert.ok(neon > (await pixels()), 'Neon tube did not dim')
  await page.setViewportSize({ width: 390, height: 844 })
  await click('[data-gas="mix"]')
  await redraw()
  const globe = await at('.mw-photo').boundingBox()
  await page.mouse.move(globe.x + globe.width * 0.5, globe.y + globe.height * 0.4)
  await page.mouse.down()
  const p = await pixels()
  await page.mouse.move(globe.x + globe.width * 0.76, globe.y + globe.height * 0.55, { steps: 5 })
  await redraw()
  assert.notEqual(await pixels(), p, 'Globe did not respond to touch')
  await page.mouse.up()
  for (const name of ['.mw-panel', '.mw-lower', '.mw-body', '.mw-bar'])
    assert.ok(await at(name).evaluate((e) => e.scrollWidth <= e.clientWidth + 1), name + ' overflowed')
  await click('.mw-lang')
  assert.match(await text('.sp-note'), /点击/)
  await sp('atom').click()
  assert.deepEqual((await at('.atom-counts b').allTextContents()).map(Number), [10, 10, 10])
  assert.equal(new URL(page.url()).hash, '#micro/atom/Ne')
  assert.deepEqual(errors, [])
  console.log(
    'Spectrum browser checks passed · emission, comparison, power, touch, keyboard, language and atom',
  )
} finally {
  await browser.close()
}
