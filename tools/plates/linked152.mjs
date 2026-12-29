// Capture just the two simulated canvases and bilingual UI. No third-party footage.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const browser = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dir = 'press/linked152/' + lang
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
      at('[data-sp="' + s + '"]').evaluate((el, v) => {
        el.value = v
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, value)
    await page.goto(museumUrl('micro/spectra/he', lang).href)
    const shots = [
      ['he', 'helium', 163],
      ['he', 'states', 163, 'charge'],
      ['h', 'hydrogen', 104, 'all'],
      ['h', 'balmer', 163, 'charge'],
      ['ne', 'neon', 156, 'matter'],
      ['mix', 'globe', 166, 'all'],
      ['rb', 'rubidium', 167, 'charge', true],
      ['cs', 'caesium', 162, 'all', true],
      ['li', 'lithium', 165, 'all', true],
      ['na', 'sodium', 163, 'charge', true],
      ['k', 'potassium', 153, 'matter'],
      ['b', 'boron', 161],
      ['ca', 'calcium', 151, 'matter'],
      ['cu', 'copper', 155, 'charge'],
    ]
    for (const [id, title, t, focus = 'all', zoom = false] of shots) {
      await at('[data-gas="' + id + '"]').evaluate((e) => e.click())
      await at('[data-sp="' + focus + '"]').evaluate((e) => e.click())
      if (zoom) await at('[data-sp="zoom"]').evaluate((e) => e.click())
      await set('time', t)
      await at('.mw-panel[data-phase="' + Math.round((t * 10000) / 240) + '"]').waitFor()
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
