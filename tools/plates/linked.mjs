// Capture just the two simulated canvases and bilingual UI. No third-party footage.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const browser = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dir = 'press/linked/' + lang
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
    await page.goto(museumUrl('micro/reaction/12', lang).href)
    const shots = [
      [12, 'magnesium', 3540],
      [12, 'magnesium-charge', 3990, 'charge'],
      [19, 'potassium', 4510],
      [19, 'potassium-contact', 2030, 'charge'],
      [19, 'potassium-crown', 5050, 'bubbles'],
      [82, 'golden-rain', 4490],
      [51, 'antimony', 4030],
      [83, 'bismuth', 8920],
      [83, 'bismuth-film', 8920, 'charge'],
    ]
    for (const [id, title, t, focus = 'all'] of shots) {
      await at('[data-link-id="' + id + '"]').click()
      await at('[data-mx="' + focus + '"]').click()
      if (title === 'bismuth-film') {
        await set('filmDepth', 159)
        await set('angle', 46)
      }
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
