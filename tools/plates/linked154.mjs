// Reproducible plates directly from the simulator, without archive imagery.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const shots = [
  [35, 'gate', 0, 'all', 'forward'],
  [35, 'bromine', 78, 'all', 'forward'],
  [35, 'trace', 213, 'trace', 'forward'],
  [35, 'origins', 67, 'origin', 'equal'],
  [35, 'reverse', 108, 'all', 'reverse'],
  [35, 'uniform', 917, 'all', 'forward'],
  [35, 'exchange', 736, 'origin', 'equal'],
  [46, 'palladium', 45, 'all'],
  [46, 'adsorption', 186, 'all'],
  [46, 'absorption', 352, 'all'],
  [46, 'octahedron', 540, 'sites'],
  [46, 'hops', 364, 'trace'],
  [46, 'release', 753, 'trace'],
  [46, 'desorption', 905, 'all'],
]
const b = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dest = 'press/linked154/' + lang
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
    await p.goto(museumUrl('micro/reaction/35', lang).href)
    await p.locator('[data-mt=time]').waitFor()
    await p.evaluate(() => document.fonts.ready)
    await p.mouse.move(1, 1)
    for (const [id, name, t, mode, option] of shots) {
      await p.locator('[data-fast="' + id + '"]').evaluate((e) => e.click())
      await p.evaluate(
        ({ t, mode, option }) => {
          const el = (k) => document.querySelector('[data-mt="' + k + '"]')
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
