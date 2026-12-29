// Run against the self-contained release, or MW_URL=http://127.0.0.1:5173/ during development.
import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
const url = museumUrl('micro/reaction/119')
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
  const rx = (name) => click('[data-rx="' + name + '"]')
  const range = (selector, value) =>
    at(selector).evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, value)
  const time = '[data-rx="time"]'
  const frame = async (n) => {
    await at('#micro-world[data-screen="reaction"] .mw-panel[data-frame="' + n + '"]').waitFor()
    assert.equal(await at(time).inputValue(), String(n))
  }
  const seek = async (n) => {
    await range(time, n)
    await frame(n)
  }
  const labels = () => at('.rx-label:visible:not(.rx-charge)').allTextContents()
  const probes = () => at('[data-rx-site]').allTextContents()
  const counts = async (...expected) =>
    assert.deepEqual((await at('.atom-counts b').allTextContents()).map(Number), expected)
  const layout = async () => {
    for (const selector of ['.mw-body', '.mw-bar', '.mw-panel', '.mw-stage']) {
      const fits = await at(selector).evaluate((el) => {
        const { left, right, height } = el.getBoundingClientRect()
        return height > 0 && left >= -1 && right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1
      })
      assert.ok(fits, selector + ' does not fit the narrow viewport')
    }
  }
  // The macro view is copied from WebGL onto a 2D canvas. Check the actual image, not just the HUD.
  const checkMacro = async () => {
    const colors = await at('.mw-photo').evaluate((canvas) => {
      const preview = document.createElement('canvas')
      preview.width = preview.height = 24
      const ctx = preview.getContext('2d')
      ctx.drawImage(canvas, 0, 0, 24, 24)
      return new Set(new Uint32Array(ctx.getImageData(0, 0, 24, 24).data.buffer)).size
    })
    assert.ok(colors > 16, 'Macro view appears blank')
  }

  await page.goto(url.href, { waitUntil: 'commit' })
  await frame(94)
  await checkMacro()
  assert.equal(await at('html').getAttribute('lang'), 'en')
  const original = await probes()
  assert.match(original[0], /^AIn[1-9]\d*%$/)
  assert.equal(original[1], 'BOut0%')
  assert.deepEqual(await labels(), ['Fe', 'Cu²⁺'])
  await click('[data-rx-site="1"]')
  await at('.mw-panel[data-in-liquid="false"]').waitFor()
  assert.deepEqual(await labels(), ['Fe'])
  await click('[data-rx-site="0"]')
  await seek(110)
  assert.match(await text('.rx-charge:visible'), /2 e⁻/)
  await seek(340)
  assert.deepEqual(await labels(), ['Fe²⁺', 'Cu'])
  assert.notEqual(await text('[data-rx-site="1"] strong'), '0%')
  await seek(94)
  assert.deepEqual(await probes(), original)

  // Take over a paused recording, replay the shorter branch and restore the original.
  await rx('up')
  await page.waitForFunction(() => +document.querySelector('.mw-panel').dataset.frame >= 104)
  await rx('play')
  await at('[data-rx="play"][aria-label="Resume recording"]').waitFor()
  const stopped = Number(await at(time).inputValue())
  await rx('play')
  await page.waitForFunction((n) => +document.querySelector('.mw-panel').dataset.frame >= n + 2, stopped)
  await rx('play')
  const cut = Number(await at(time).inputValue())
  assert.ok(cut > stopped)
  const branch = await probes()
  assert.match(branch[0], /^AWet/)
  await seek(0)
  assert.equal(await at(time).getAttribute('max'), String(cut))
  await seek(cut)
  assert.deepEqual(await probes(), branch)
  await rx('load')
  await frame(94)
  assert.deepEqual(await probes(), original)
  assert.equal(await at(time).getAttribute('max'), '435')
  console.log('Fe/Cu probes, transfer labels and branch replay passed')

  for (const [id, ratio, ions, products] of [
    [47, 2, ['Cu', '2 Ag⁺'], ['Cu²⁺', '2 Ag']],
    [50, 1, ['Zn', 'Sn²⁺'], ['Zn²⁺', 'Sn']],
  ]) {
    await click('[data-rx-id="' + id + '"]')
    await seek(80)
    assert.deepEqual(await labels(), ions)
    await seek(300)
    await checkMacro()
    assert.deepEqual(await labels(), products)
    assert.equal(await text('.rx-equations small'), '1 ∶ ' + ratio)
    await rx('guess' + (3 - ratio))
    assert.equal(await at('.rx-test output.balanced').count(), 0)
    await rx('guess' + ratio)
    assert.match(await text('.rx-test output.balanced'), /Balanced/)
  }

  await click('[data-rx-id="119"]')
  await frame(94)
  await rx('donor')
  await counts(26, 30, 24)
  await click('[data-mw="reaction"]')
  await frame(94)
  await rx('atom')
  assert.equal(await at('[data-at="element"] option').count(), 118)
  await counts(29, 34, 27)
  await click('[data-at="a65"]')
  await counts(29, 36, 27)
  await click('[data-at="q0"]')
  await counts(29, 36, 29)
  await click('[data-at="wheel"]')
  assert.match(await at('.at-wheel svg').getAttribute('aria-label'), /2, 8, 18, 1/)
  assert.equal(await at('[data-shell] > g').count(), 29)
  // The transparent hit ring sits above its SVG label.
  const ring = await at('[data-shell="3"] text').boundingBox()
  await page.mouse.click(ring.x + ring.width / 2, ring.y + ring.height / 2)
  assert.equal(await at('[data-at="n3"]').getAttribute('aria-pressed'), 'true')
  await click('[data-at="q2"]')
  assert.equal(await at('[data-shell="3"] > g').count(), 17)
  assert.equal(await text('[data-at="3d"] b'), '3d⁹')
  await click('[data-at="wheel"]')
  await click('[data-at="rhoH2"]')
  await counts(1, 1, 1)
  assert.equal(await at('.atom-quantile').count(), 2)
  assert.match(await text('.atom-density'), /1\.32 fm/)
  await click('[data-at="section"]')
  const samples = async () => Number((await text('[data-layer-count]')).split(' ')[0].replace(',', ''))
  const middle = await samples()
  assert.ok(middle > 1000 && middle < 42000)
  await range('[data-layer]', 2.4)
  assert.ok((await samples()) < middle)
  await click('[data-at="centre"]')
  assert.equal(await samples(), middle)
  await click('[data-at="type1"]')
  assert.ok((await samples()) < middle)
  await click('[data-at="return"]')
  await counts(29, 36, 27)
  console.log('Ag/Sn ratios, Cu isotopes, ions, shell counts and nuclear density passed')

  await page.setViewportSize({ width: 390, height: 844 })
  await click('.mw-lang')
  assert.equal(await at('html').getAttribute('lang'), 'zh-CN')
  await counts(29, 36, 27)
  await layout()
  await click('[data-mw="cloud"]')
  assert.match(await text('.hc > h3:first-child'), /氢原子/)
  await click('[data-cloud-orbital="1s"]')
  await range('[data-hc="radius"]', 1)
  assert.match(await text('[data-hc-value="radius"]'), /32\.3%/)
  await click('[data-cloud-view="slice"]')
  await range('[data-hc="plane"]', 2.5)
  assert.equal(await text('[data-hc-value="plane"]'), '2.50 a₀')
  await click('[data-cloud-orbital="mix"]')
  await range('[data-hc="phase"]', 90)
  assert.match(await text('[data-hc-value="upper"]'), /50\.0%/)
  await click('[data-cloud-view="samples"]')
  await click('[data-hc="n1000"]')
  assert.match(await text('.hc-label span'), /1 个电子.*1,000/)
  await layout()

  await click('[data-mw="protons"]')
  // Grab the rendered hydrogen nucleus and pull it towards the next labelled oxygen.
  await at('.pr-mint').waitFor({ state: 'attached' })
  await page.waitForFunction(() => document.querySelector('.pr-mint').style.getPropertyValue('--pr-gap'))
  const point = async (selector) =>
    at(selector).evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.x, y: r.y }
    })
  const start = await point('.pr-mint'),
    finish = await point('.pr-o:nth-child(2)')
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(finish.x, finish.y, { steps: 8 })
  await page.mouse.up()
  await page.waitForFunction(() => document.querySelector('.pr-time').value === '1000')
  await click('[data-pr-seek="0"]')
  await click('.pr-share')
  assert.equal(await at('.pr-time').inputValue(), '500')
  assert.match(await text('.pr-story'), /共享 H₁/)
  await click('[data-pr-seek="3"]')
  await at('.pr-charge output').filter({ hasText: /^O₄$/ }).waitFor()
  assert.equal(await text('.pr-atom output'), 'O₂')
  await click('[data-pr-layer="2"]')
  assert.ok(await at('.pr-atom').isHidden())
  await click('[data-pr-pick="2"]')
  await at('.pr-atom output').filter({ hasText: /^O₄$/ }).waitFor()
  await layout()
  console.log('Chinese narrow layout, cloud and proton relay passed')

  await page.setViewportSize(desktop)
  await click('.mw-close')
  assert.match(page.url(), /#lab\/Fe\/CuSO4$/i)
  await click('#open-dip')
  await click('[data-place="500"]')
  await page.waitForFunction(() => +document.querySelector('#dip').dataset.frame >= 12)
  await click('[data-dip="pause"]')
  const imported = Number(await at('#dip').getAttribute('data-frame'))
  await click('[data-dip="micro"]')
  await frame(imported)
  assert.equal(await at('#rx-depth').inputValue(), '500')
  await rx('step')
  await click('.mw-close')
  assert.equal(await at('#dip').getAttribute('data-frame'), String(imported))
  await click('[data-dip="micro"]')
  await frame(imported)
  assert.equal(await at(time).getAttribute('max'), String(imported))
  await seek(5)
  await rx('apply')
  assert.equal(await at('#dip').getAttribute('data-frame'), '5')
  await click('[data-dip="close"]')

  await page.goto(new URL('#lab/Ag', page.url()).href)
  await at('#intro h1 span').filter({ hasText: /^Ag$/ }).waitFor()
  for (const value of [470, 0]) {
    await range('#scrub', value)
    await click('#micro-open')
    await frame(value * 0.3)
    assert.equal(await at('[data-rx="play"]').getAttribute('aria-pressed'), 'false')
    await click('.mw-close')
    assert.equal(await at('#scrub').inputValue(), String(value))
  }
  assert.deepEqual(errors, [])
  console.log('Free immersion preview, explicit handoff and paused theatre frames passed')
} finally {
  await browser.close()
}
