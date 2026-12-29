// Reproducible plates directly from the simulator, without archive imagery.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
const shots = [
  [14, 'silicon', 552, 'all'],
  [14, 'tetrahedron', 690, 'lattice'],
  [14, 'vibration', 788, 'trace'],
  [14, 'retreat', 573, 'all', 'heat'],
  [31, 'gallium', 451, 'all'],
  [31, 'pairs', 238, 'lattice'],
  [31, 'trail', 926, 'trace'],
  [31, 'metal', 510, 'all', 'cool', 'three'],
  [7, 'ice', 525, 'all'],
  [7, 'nuclei', 437, 'all', 'cool', 'three'],
  [7, 'rings', 740, 'lattice', 'cool', 'one'],
  [7, 'water', 923, 'trace', 'heat'],
  [7, 'rose', 589, 'all', 'cool', 'rose'],
  [7, 'supercooled', 550, 'all', 'cool', 'none'],
]
const b = await launchMuseumBrowser()
try {
  for (const lang of ['zh', 'en']) {
    const dest = 'press/linked153/' + lang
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
    await p.goto(museumUrl('micro/reaction/14', lang).href)
    await p.locator('[data-cr=time]').waitFor()
    await p.evaluate(() => document.fonts.ready)
    await p.mouse.move(1, 1)
    for (const [id, name, t, mode, process, option] of shots) {
      await p.locator('[data-fast="' + id + '"]').evaluate((e) => e.click())
      await p.evaluate(
        ({ t, mode, process, option }) => {
          const el = (k) => document.querySelector('[data-cr="' + k + '"]')
          if (process) el(process).click()
          if (option) el(option).click()
          el(mode).click()
          el('time').value = t
          el('time').dispatchEvent(new Event('input', { bubbles: true }))
          document.querySelector('.mw-panel').scrollTop = 0
          document.activeElement?.blur()
        },
        { t, mode, process, option },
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
