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
// Each shot drives the same input and click handlers as the visitor.
const chapters = [
  ['he', (u) => 0.1 + 0.708 * u, (u) => (u < 0.76 ? 'all' : 'charge')],
  ['h', (u) => 0.06 + 0.823 * u, () => 'charge'],
  ['mix', (u) => 0.17 + 0.67 * u, (u) => (u < 0.53 ? 'matter' : 'all')],
  ['li', (u) => 0.205 + 0.546 * u, () => 'all', (u) => 0.431 - 0.375 * smooth((u - 0.22) / 0.61)],
  ['b', (u) => 0.074 + 0.805 * u, (u) => (u < 0.43 ? 'matter' : 'all')],
  ['cu', (u) => 0.102 + 0.73 * u, () => 'charge'],
  ['cs', (u) => 0.1 + 0.64 * u, () => 'all', (u) => 0.92 - 0.43 * smooth((u - 0.32) / 0.54)],
]
const browser = await launchMuseumBrowser()
try {
  for (const lang of process.argv.slice(2).length ? process.argv.slice(2) : ['zh', 'en']) {
    assert.ok(['zh', 'en'].includes(lang))
    const dir = 'press/linked152/' + lang
    await mkdir(dir, { recursive: true })
    const url = museumUrl('micro/spectra/he', lang)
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
        await page.locator('[data-gas="' + id + '"]').evaluate((e) => e.click())
        await page.locator('.sp-strip').waitFor()
        if (setting) await page.locator('[data-sp="zoom"]').evaluate((e) => e.click())
        for (let frame = 0; frame < frames; frame++) {
          const u = frame / (frames - 1),
            t = Math.round(clock(u) * 240),
            mode = focus(u),
            probe = setting ? Math.round(setting(u) * 1000) : null
          const tick = await page.evaluate(
            async ({ t, mode, probe }) => {
              const el = (k) => document.querySelector('[data-sp="' + k + '"]')
              const input = (k, v) => {
                const a = el(k)
                a.value = v
                a.dispatchEvent(new Event('input', { bubbles: true }))
              }
              if (el(mode).getAttribute('aria-pressed') !== 'true') el(mode).click()
              if (probe != null && +el('width').value !== probe) input('width', probe)
              input('time', t)
              document.activeElement?.blur()
              document.querySelector('.mw-panel').scrollTop = 0
              await new Promise(requestAnimationFrame)
              return +document.querySelector('.mw-panel').dataset.phase
            },
            { t, mode, probe },
          )
          assert.equal(tick, Math.round((t / 240) * 10000))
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
