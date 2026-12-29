import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
const url = museumUrl('micro/reaction/39', 'zh')
const browser = await launchMuseumBrowser()
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
    offline: url.protocol === 'file:',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.stack))
  p.setDefaultTimeout(process.env.CI ? 60000 : 12000)
  await p.goto(url.href)
  const at = (sel) => p.locator(sel)
  const tick = (k) =>
    at('[data-mx="' + k + '"]')
      .inputValue()
      .then(Number)
  const paint = () =>
    p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
    )
  await at('.mw-panel[data-phase="5750"]').waitFor()
  await paint()
  const box = await at('.mw-deck .mw-photo').boundingBox()
  // Hit the top face of the magnet and move it from right of centre to the left.
  const x = box.x + box.width * 0.555,
    y = box.y + box.height * 0.39
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x - box.width * 0.19, y, { steps: 8 })
  await paint()
  assert.ok((await tick('probe')) < 350, 'magnet did not follow grab')
  assert.equal(await tick('time'), 5750)
  await p.mouse.up()
  await p.waitForFunction(() => Number(document.querySelector('.mw-panel').dataset.phase) > 6200)
  await at('[data-mx="play"][aria-pressed="true"]').click()
  await at('[data-link-id="44"]').click()
  await at('.mw-panel[data-phase="4960"]').waitFor()
  const curve = () => at('.mx-trace svg path').first().getAttribute('d')
  const initial = await curve()
  await p.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.51)
  await at('.mw-panel[data-phase="700"]').waitFor()
  const changed = await curve()
  assert.notEqual(changed, initial)
  await at('[data-mx="apply"]').click()
  await at('#micro-open').click()
  await at('.mw-panel[data-phase="700"]').waitFor()
  assert.equal(await curve(), changed, 'dish wave source lost in main theatre')
  await at('[data-link-id="53"]').click()
  await at('.mw-panel[data-phase="5750"]').waitFor()
  assert.equal(await at('[data-mx="metric"]').innerText(), '62 · 161 · 65')
  assert.deepEqual(errors, [])
  console.log('Macro pointer · magnet drag and release, moved wave origin through lab, iodine inventory passed')
} finally {
  await browser.close()
}
