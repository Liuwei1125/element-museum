// Record the museum renders and their live controls. Silent, offline and deterministic by phase.
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
import { mkdir, rename, stat } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const fps = 24,
  frames = fps * 4
// Four seconds per shot, with explicit settings on the same teaching clock.
const chapters = [
  [60, null, 'all', 0.03, 0.504],
  [60, null, 'balance', 0.444, 0.566],
  [60, null, 'trace', 0.445, 0.56],
  [60, 'lift', 'all', 0.345, 0.605],
  [13, null, 'all', 0.025, 0.288],
  [13, null, 'balance', 0.09, 0.211],
  [13, null, 'all', 0.216, 0.93],
]
const browser = await launchMuseumBrowser()
try {
  for (const lang of process.argv.slice(2).length ? process.argv.slice(2) : ['zh', 'en']) {
    assert.ok(['zh', 'en'].includes(lang))
    const dir = 'press/linked157/' + lang
    await mkdir(dir, { recursive: true })
    const url = museumUrl('micro/reaction/60', lang)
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
        '21',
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
      for (const [id, setting, mode, begin, end] of chapters) {
        await page.locator('[data-fast="' + id + '"]').evaluate((el) => el.click())
        await page.evaluate(
          ({ setting, mode }) => {
            const get = (k) => document.querySelector('[data-em="' + k + '"]')
            get('default').click()
            if (setting) get(setting).click()
            get(mode).click()
            document.querySelector('.mw-panel').scrollTop = 0
            document.activeElement?.blur()
          },
          { setting, mode },
        )
        for (let frame = 0; frame < frames; frame++) {
          const u = frame / (frames - 1),
            t = Math.round(1000 * (begin + (end - begin) * u))
          const tick = await page.evaluate(async (v) => {
            const clock = document.querySelector('[data-em=time]')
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
