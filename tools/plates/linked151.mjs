// Capture just the two simulated canvases and bilingual UI. No third-party footage.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const browser = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dir = 'press/linked151/' + lang
    await mkdir(dir, { recursive: true })
    const page = await browser.newPage({
      viewport: { width: 1600, height: 940 },
      deviceScaleFactor: 1.2,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.stack))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 150))
    })
    const at = (s) => page.locator(s)
    const set = async (s, value) =>
      at('[data-mx="' + s + '"]').evaluate((el, v) => {
        el.value = v
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, value)
    await page.goto(museumUrl('micro/reaction/1', lang).href)
    const shots = [
      [1, 'hydrogen', 2180],
      [1, 'water', 2620, 'matter'],
      [26, 'steel', 4850],
      [26, 'iron-surface', 5140, 'charge'],
      [39, 'pinning', 5750],
      [39, 'vortices', 5750, 'matter'],
      [44, 'waves', 4960],
      [44, 'ruthenium', 4940, 'charge'],
      [48, 'dots', 6430],
      [48, 'spectra', 6590, 'matter'],
      [53, 'iodine', 5790],
      [53, 'pair', 4360, 'matter'],
      [79, 'gold', 8620],
      [79, 'dipoles', 7850, 'charge'],
    ]
    for (const [id, title, t, focus = 'all'] of shots) {
      await at('[data-link-id="' + id + '"]').click()
      await at('[data-mx="' + focus + '"]').click()
      await set('time', t)
      await at('.mw-panel[data-phase="' + t + '"]').waitFor()
      await page.mouse.move(0, 0)
      await page.evaluate(() => {
        document.activeElement?.blur()
        document.querySelector('.mw-panel').scrollTop = 0
      })
      await page.waitForTimeout(340)
      await page.screenshot({ path: dir + '/' + title + '.jpg', type: 'jpeg', quality: 94 })
      console.log(lang, title)
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
