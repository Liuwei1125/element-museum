// Reproducible plates directly from the simulator, without archive imagery.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const shots = [
  [52, 'generator', 460, 'all', 'match'],
  [52, 'equal', 25, 'all'],
  [52, 'balance', 480, 'balance', 'open'],
  [52, 'short', 441, 'balance', 'short'],
  [52, 'electron', 470, 'trace', 'match'],
  [52, 'hole', 471, 'trace', 'leg'],
  [52, 'zero', 700, 'all'],
  [52, 'reverse', 905, 'all'],
  [75, 'thermocouple', 710, 'all'],
  [75, 'heating', 405, 'all'],
  [75, 'profile', 790, 'balance'],
  [75, 'wire', 820, 'trace'],
  [75, 'invert', 763, 'all', 'swap'],
  [75, 'same', 785, 'all', 'same'],
]
const b = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dest = 'press/linked156/' + lang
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
    await p.goto(museumUrl('micro/reaction/52', lang).href)
    await p.locator('[data-th=time]').waitFor()
    await p.evaluate(() => document.fonts.ready)
    await p.mouse.move(1, 1)
    for (const [id, name, t, mode, option] of shots) {
      await p.locator('[data-fast="' + id + '"]').evaluate((e) => e.click())
      await p.evaluate(
        ({ t, mode, option }) => {
          const el = (k) => document.querySelector('[data-th="' + k + '"]')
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
