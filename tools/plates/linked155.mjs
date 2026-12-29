// Reproducible plates directly from the simulator, without archive imagery.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const shots = [
  [49, 'random', 65, 'all', 'zero'],
  [49, 'film', 354, 'all', 'forward'],
  [49, 'drift', 405, 'drift'],
  [49, 'scattering', 334, 'trace'],
  [49, 'reverse', 545, 'drift', 'reverse'],
  [34, 'selenium', 453, 'all'],
  [34, 'hole', 475, 'hole'],
  [34, 'pair', 518, 'trace'],
  [34, 'unbiased', 394, 'all', 'zero'],
  [34, 'recombination', 727, 'all', 'forward'],
  [73, 'plates', 195, 'all'],
  [73, 'hold', 474, 'field'],
  [73, 'discharge', 585, 'field'],
  [73, 'lead', 589, 'trace'],
]
const b = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dest = 'press/linked155/' + lang
    await mkdir(dest, { recursive: true })
    const p = await b.newPage({
      viewport: { width: 1600, height: 940 },
      deviceScaleFactor: 1.2,
      reducedMotion: 'reduce',
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.stack))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 240))
    })
    await p.goto(museumUrl('micro/reaction/49', lang).href)
    await p.locator('[data-ec=time]').waitFor()
    await p.evaluate(() => document.fonts.ready)
    await p.mouse.move(1, 1)
    for (const [id, name, t, mode, option] of shots) {
      await p.locator('[data-fast="' + id + '"]').evaluate((e) => e.click())
      await p.evaluate(
        ({ t, mode, option }) => {
          const el = (k) => document.querySelector('[data-ec="' + k + '"]')
          if (option) el(option).click()
          el(mode).click()
          el('time').value = t
          el('time').dispatchEvent(new Event('input', { bubbles: true }))
          document.querySelector('.mw-panel').scrollTop = 0
          document.activeElement?.blur()
        },
        { t, mode, option },
      )
      await p.locator('.mw-panel[data-phase="' + t * 10 + '"]').waitFor()
      await p.waitForTimeout(180)
      await p.screenshot({ path: dest + '/' + name + '.jpg', type: 'jpeg', quality: 94 })
      assert.deepEqual(errors, [])
      console.log(lang, name, t)
    }
    await p.close()
  }
} finally {
  await b.close()
}
