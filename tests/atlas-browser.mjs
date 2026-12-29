import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
const url = museumUrl('micro/atom/H', 'zh')
const browser = await launchMuseumBrowser()
try {
  const page = await browser.newPage({
    viewport: { width: 1190, height: 740 },
    reducedMotion: 'no-preference',
    offline: url.protocol === 'file:',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 250))
  })
  await page.goto(url.href)
  const at = (s) => page.locator(s),
    click = (s) => at(s).first().click(),
    tab = (s) => click('[data-mw="' + s + '"]')
  await click('[data-at="wheel"]')
  const issues = await page.evaluate(async () => {
    const reports = []
    for (let z = 1; z <= 118; z++) {
      const sel = document.querySelector('[data-at=element]')
      sel.value = String(z)
      sel.dispatchEvent(new Event('change', { bubbles: true }))
      await new Promise((r) => requestAnimationFrame(r))
      const dots = document.querySelectorAll('[data-shell]>g').length
      const [p, n, e] = [...document.querySelectorAll('.atom-counts b')].map((el) => Number(el.innerText))
      const overflow =
        document.querySelector('.mw-panel').scrollWidth - document.querySelector('.mw-panel').clientWidth
      if (z !== dots || z !== p || e !== z || overflow > 1) reports.push({ z, dots, p, n, e, overflow })
    }
    return reports
  })
  console.log('118 configurations', issues)
  await tab('cloud')
  await click('[data-cloud-orbital="mix"]')
  await at('[data-hc=phase]').waitFor()
  const phase = async () => Number(await at('[data-hc=phase]').inputValue())
  const x = await phase()
  await page.waitForFunction((v) => Number(document.querySelector('[data-hc=phase]').value) !== v, x)
  await click('[data-hc="run"]')
  const y = await phase()
  await page.waitForTimeout(500)
  assert.equal(y, await phase())
  for (const mode of ['iso', 'slice', 'samples', 'volume']) await click('[data-cloud-view="' + mode + '"]')
  await tab('reaction')
  await click('[data-rx=play]')
  await page.waitForFunction(() => Number(document.querySelector('.mw-panel').dataset.frame) > 98)
  await click('[data-rx=play]')
  const frame = await at('.mw-panel').getAttribute('data-frame')
  assert.ok(+frame > 94)
  await tab('spectra')
  await at('[data-sp=time]').waitFor()
  // 15.2 opens on the emission instant so the visitor can inspect it before playback.
  assert.equal(await at('[data-sp=loop]').getAttribute('aria-pressed'), 'false')
  const pos = await at('[data-sp=time]').inputValue()
  await click('[data-sp=loop]')
  assert.equal(await at('[data-sp=loop]').getAttribute('aria-pressed'), 'true')
  await page.waitForFunction((v) => document.querySelector('[data-sp=time]').value !== v, pos)
  await tab('reaction')
  assert.equal(await at('.mw-panel').getAttribute('data-frame'), frame)
  console.log('Motion and frame retention', frame, errors)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
