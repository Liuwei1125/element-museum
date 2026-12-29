// Record only the two museum renders and their live controls. Silent, offline and deterministic by phase.
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
import { mkdir, rename, stat } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const fps = 24,
  frames = fps * 4
// Four seconds per view. Every frame seeks the same thermal programme as the visitor.
const chapters = [
  [7, 'cool', 'one', 'all', 0.178, 0.684],
  [7, 'cool', 'one', 'lattice', 0.51, 0.892],
  [14, 'cool', null, 'all', 0.092, 0.714],
  [14, 'cool', null, 'lattice', 0.46, 0.81],
  [31, 'heat', null, 'all', 0.16, 0.718],
  [31, 'heat', null, 'trace', 0.516, 0.987],
  [31, 'cool', 'three', 'all', 0.167, 0.79],
]
const browser = await launchMuseumBrowser()
try {
  for (const lang of process.argv.slice(2).length ? process.argv.slice(2) : ['zh', 'en']) {
    assert.ok(['zh', 'en'].includes(lang))
    const dir = 'press/linked153/' + lang
    await mkdir(dir, { recursive: true })
    const url = museumUrl('micro/reaction/7', lang)
    const page = await browser.newPage({
      viewport: { width: 1440, height: 810 },
      deviceScaleFactor: 4 / 3,
      reducedMotion: 'reduce',
      offline: url.protocol === 'file:',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.stack))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 200))
    })
    await page.goto(url.href)
    await page.locator('.mw-panel[data-phase]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const tmp = dir + '/.render.mp4'
    const proc = spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '19',
        '-pix_fmt',
        'yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709',
        '-movflags',
        '+faststart',
        tmp,
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const done = once(proc, 'close')
    try {
      for (const [id, process, setting, mode, begin, end] of chapters) {
        await page.locator('[data-fast="' + id + '"]').evaluate((el) => el.click())
        await page.evaluate(
          ({ process, setting, mode }) => {
            const get = (k) => document.querySelector('[data-cr="' + k + '"]')
            get(process).click()
            if (setting) get(setting).click()
            get(mode).click()
            document.querySelector('.mw-panel').scrollTop = 0
            document.activeElement?.blur()
          },
          { process, setting, mode },
        )
        for (let frame = 0; frame < frames; frame++) {
          const u = frame / (frames - 1),
            t = Math.round(1000 * (begin + (end - begin) * u))
          const tick = await page.evaluate(async (v) => {
            const clock = document.querySelector('[data-cr=time]')
            clock.value = v
            clock.dispatchEvent(new Event('input', { bubbles: true }))
            await new Promise(requestAnimationFrame)
            return +document.querySelector('.mw-panel').dataset.phase
          }, t)
          assert.equal(tick, t * 10)
          if (!frame) await page.waitForTimeout(150)
          const buf = await page.screenshot({ type: 'jpeg', quality: 95 })
          if (!proc.stdin.write(buf)) await once(proc.stdin, 'drain')
          assert.deepEqual(errors, [])
        }
        console.log(lang, id, frames, new Date().toISOString())
      }
    } finally {
      proc.stdin.end()
    }
    assert.equal((await done)[0], 0)
    const { size } = await stat(tmp)
    assert.ok(size > 200000 && size < 30000000, String(size))
    await rename(tmp, dir + '/tour.mp4')
    console.log(lang, size)
    await page.close()
  }
} finally {
  await browser.close()
}
