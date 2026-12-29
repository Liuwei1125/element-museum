// Record only the two museum renders and their live controls. Silent, offline and deterministic by phase.
import { launchMuseumBrowser, museumUrl } from '../../tests/micro-harness.mjs'
import { mkdir, rename, stat } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const fps = 24,
  frames = fps * 4
const smooth = (x) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
const chapters = [
  // [id, part of the model clock, focus, optional interactive setting]
  [
    39,
    (u) => 0.575 + 0.381 * smooth((u - 0.31) / 0.8),
    (u) => (u < 0.57 ? 'all' : 'matter'),
    (u) => 0.5 - 0.41 * smooth(u / 0.17) + 0.83 * smooth((u - 0.17) / 0.14),
  ],
  [1, (u) => 0.027 + 0.397 * u, (u) => (u < 0.39 ? 'all' : 'matter')],
  [26, (u) => 0.243 + 0.595 * u, (u) => (u < 0.586 ? 'all' : 'matter')],
  [44, (u) => 0.368 + 0.229 * u, (u) => (u < 0.695 ? 'all' : 'charge')],
  [53, (u) => 0.082 + 0.851 * u, (u) => (u < 0.375 ? 'all' : 'matter')],
  [79, (u) => 0.15 + 0.818 * smooth(u * 1.14), (u) => (u < 0.5 ? 'all' : 'charge')],
  [
    48,
    (u) => 0.539 + 0.3 * u,
    (u) => (u < 0.365 ? 'all' : 'matter'),
    (u) => Math.min(1, Math.floor(Math.max(0, u - 0.284) * 7) / 4),
  ],
]
const browser = await launchMuseumBrowser()
try {
  for (const lang of process.argv.slice(2).length ? process.argv.slice(2) : ['zh', 'en']) {
    assert.ok(['zh', 'en'].includes(lang))
    const dir = 'press/linked151/' + lang
    await mkdir(dir, { recursive: true })
    const url = museumUrl('micro/reaction/39', lang)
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
      for (const [id, clock, focus, setting] of chapters) {
        await page.locator('[data-link-id="' + id + '"]').evaluate((e) => e.click())
        await page.locator('[data-mx="guide"]').waitFor()
        for (let frame = 0; frame < frames; frame++) {
          const u = frame / (frames - 1),
            t = Math.round(clock(u) * 10000),
            mode = focus(u),
            probe = setting ? Math.round(setting(u) * 1000) : null
          const tick = await page.evaluate(
            async ({ t, mode, probe }) => {
              const el = (k) => document.querySelector('[data-mx="' + k + '"]')
              const input = (k, v) => {
                const a = el(k)
                a.value = v
                a.dispatchEvent(new Event('input', { bubbles: true }))
              }
              if (el(mode).getAttribute('aria-pressed') !== 'true') el(mode).click()
              if (probe != null && +el('probe').value !== probe) input('probe', probe)
              input('time', t)
              document.activeElement?.blur()
              document.querySelector('.mw-panel').scrollTop = 0
              await new Promise(requestAnimationFrame)
              return +document.querySelector('.mw-panel').dataset.phase
            },
            { t, mode, probe },
          )
          assert.equal(tick, t)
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
