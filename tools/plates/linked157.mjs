// Reproducible plates directly from the simulator, without archive imagery.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const shots = [
  [60, 'brake', 513, 'all'],
  [60, 'release', 94, 'all'],
  [60, 'approach', 485, 'balance'],
  [60, 'retreat', 520, 'balance'],
  [60, 'electron', 486, 'trace'],
  [60, 'lift', 475, 'all', 'lift'],
  [60, 'slit', 126, 'all', 'split'],
  [60, 'static', 490, 'all', 'hold'],
  [13, 'jump', 225, 'all'],
  [13, 'radial', 103, 'balance'],
  [13, 'attract', 150, 'all'],
  [13, 'carrier', 202, 'trace'],
  [13, 'apex', 719, 'all'],
  [13, 'gap', 214, 'all', 'split'],
]
const b = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dest = 'press/linked157/' + lang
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
    await p.goto(museumUrl('micro/reaction/60', lang).href)
    await p.locator('[data-em=time]').waitFor()
    await p.evaluate(() => document.fonts.ready)
    await p.mouse.move(1, 1)
    for (const [id, name, t, mode, option] of shots) {
      await p.locator('[data-fast="' + id + '"]').evaluate((e) => e.click())
      await p.evaluate(
        ({ t, mode, option }) => {
          const el = (k) => document.querySelector('[data-em="' + k + '"]')
          el('default').click()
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
