// Defaults to the standalone release. Set MW_URL to test an absolute development URL instead.
import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
import { linked, entry, titles, windows } from '../src/micro/moments.js'

const url = museumUrl('micro/reaction/12')
const browser = await launchMuseumBrowser()
try {
  const desktop = { width: 1280, height: 800 }
  const page = await browser.newPage({ viewport: desktop, locale: 'en-US', reducedMotion: 'reduce' })
  page.setDefaultTimeout(process.env.CI ? 60000 : 15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && /THREE|WebGL|shader/i.test(m.text())) errors.push(m.text().slice(0, 500))
  })
  if (url.protocol === 'file:') {
    await page.route(/^https?:/, (r) => {
      errors.push('Unexpected request ' + r.request().url())
      return r.abort()
    })
  }

  const at = (s) => page.locator(s)
  const mx = (name) => at('[data-mx="' + name + '"]')
  const tick = (t) => Math.round(t * 10000)
  const phase = async () => Number(await mx('time').inputValue())
  const paint = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))))
  const input = (target, n) =>
    target.evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, n)
  const waitPhase = async (n) => {
    await at('.mw-panel[data-phase="' + n + '"]').waitFor()
    assert.equal(await phase(), n)
  }
  const ahead = (n) => page.waitForFunction((v) => +document.querySelector('.mw-panel').dataset.phase > v, n)
  const paused = async () => {
    assert.equal(await mx('play').getAttribute('aria-pressed'), 'false')
    const n = await phase()
    await paint()
    await waitPhase(n)
  }
  async function select(id, lang) {
    const target = at('[data-link-id="' + id + '"]')
    if ((await target.getAttribute('aria-pressed')) !== 'true') await target.click()
    await at('#micro-world.mx-linked .mw-panel[data-phase]').waitFor()
    assert.equal(new URL(page.url()).hash, '#micro/reaction/' + id)
    assert.equal(await target.getAttribute('aria-pressed'), 'true')
    assert.equal(await at('.mx-header h3').innerText(), titles[id][lang === 'en' ? 1 : 0])
  }

  // Read both canvases on the draw frame, before WebGL releases its back buffer.
  // No labels, screenshots or DOM placeholders can stand in for either image.
  async function sample(n, mode) {
    const pair = await mx(mode || 'time').evaluate(async (control, value) => {
      if (control.type === 'range') {
        control.value = value
        control.dispatchEvent(new Event('input', { bubbles: true }))
      } else control.click()
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const probe = document.createElement('canvas')
      probe.width = probe.height = 40
      const ctx = probe.getContext('2d', { willReadFrequently: true })
      return ['.mw-photo', '.mw-canvas'].map((key) => {
        const canvas = document.querySelector(key)
        ctx.clearRect(0, 0, 40, 40)
        ctx.drawImage(canvas, 0, 0, 40, 40)
        const bytes = ctx.getImageData(0, 0, 40, 40).data
        return {
          key,
          colors: new Set(new Uint32Array(bytes.buffer)).size,
          sum: bytes.reduce((sum, x, i) => sum + x * (i + 1), 0),
        }
      })
    }, n)
    await waitPhase(n)
    for (const { key, colors } of pair)
      assert.ok(colors > 16, [page.url(), n, key, 'blank or flat frame', colors].join(' '))
    return pair.map((image) => image.sum)
  }

  // Independent known landmarks in the shipped cuts. The output counter starts at one.
  const films = {
    12: [1960, 65, 145],
    19: [4460, 178, 220],
    82: [4460, 54, 258],
  }
  async function reference(id) {
    await mx('real').click()
    await at('.mx-media:visible').waitFor()
    assert.ok(await at('.mw-photo').evaluate((el) => el.inert))
    assert.ok(await at('.mx-lens').evaluate((el) => el.inert))
    if (films[id]) {
      const [landmark, index, total] = films[id]
      await input(mx('time'), landmark)
      await waitPhase(landmark)
      await page.waitForFunction(() => {
        const v = document.querySelector('.mx-media video')
        return v?.videoWidth > 0 && v.readyState >= 2 && !v.seeking && v.paused
      })
      assert.equal(await at('.mx-media output').innerText(), index + ' / ' + total)
      if (id !== 82) {
        const trace = at('.mx-meter input')
        await input(trace, id === 19 ? 21 : 70)
        await paint()
        assert.ok((await at('.mx-meter b').first().innerText()).includes(id === 19 ? '3125' : '21632'))
        await input(trace, index - 1)
        await waitPhase(landmark)
      }
      await mx('nextFrame').click()
      await paint()
      assert.equal(await at('.mx-media output').innerText(), index + 1 + ' / ' + total)
      await mx('prevFrame').click()
      await waitPhase(landmark)
      if (id === 19) {
        await mx('frame21').click()
        await at('.mw-panel[data-event="1"]').waitFor()
        assert.equal(await at('.mx-media output').innerText(), '22 / 220')
        await mx('frame177').click()
        await waitPhase(4460)
      }
      await page.waitForFunction(() => !document.querySelector('.mx-media video').seeking)
      // K has only 1.7 s left at its sound peak. A single software WebGL
      // frame plus a Playwright round trip can outlast that entire tail.
      // Sample real playback and click Pause in the playing event itself.
      const video = at('.mx-media video')
      const sample = await video.evaluateHandle((v) => {
        const result = {}
        v.addEventListener(
          'playing',
          () => {
            result.state = [v.paused, v.muted, v.playbackRate]
            document.querySelector('[data-mx="film"]').click()
          },
          { once: true },
        )
        return result
      })
      await mx('film').click()
      await page.waitForFunction((result) => !!result.state, sample)
      assert.deepEqual(await sample.evaluate((result) => result.state), [false, id === 82, 1])
      await sample.dispose()
      assert.ok(await video.evaluate((v) => v.paused))
      await paused()
      // Resume and verify the model clock follows the film. Rewind is safe
      // whether the short film is still running or has just reached its end.
      await mx('film').click()
      await ahead(landmark)
      await mx('rewind').click()
      assert.ok(await video.evaluate((v) => v.paused))
      await waitPhase(0)
      assert.ok((await at('.mx-media output').innerText()).endsWith('1 / ' + total))
    } else {
      const stops = id === 83 ? [390, 5060, 8920] : [4030]
      const photos = new Set()
      for (const [i, n] of stops.entries()) {
        await input(mx('time'), n)
        await waitPhase(n)
        const image = await at('.mx-media img').evaluate(async (img) => {
          await img.decode()
          return [img.naturalWidth, img.naturalHeight, img.currentSrc.slice(-120)]
        })
        assert.ok(image[0] > 0 && image[1] > 0)
        photos.add(image[2])
        if (id === 83)
          assert.ok(
            (await at('.mx-source a').first().getAttribute('href')).includes(
              '.' + ['001', '002', '101'][i] + '_',
            ),
          )
        assert.equal(await at('.mx-media output').innerText(), 'Still ' + (i + 1) + ' / ' + stops.length)
      }
      assert.equal(photos.size, stops.length)
    }
    await mx('real').click()
    assert.ok(await at('.mx-media').isHidden())
    assert.ok(await at('.mw-photo').evaluate((el) => !el.inert))
  }

  await page.goto(url.href, { waitUntil: 'commit' })
  await at('.mx-gallery').waitFor()
  assert.equal(await at('[data-link-id]').count(), 27)
  assert.deepEqual(linked, [12, 19, 82, 51, 83])
  for (const id of linked) {
    await select(id, 'en')
    const start = tick(entry[id])
    await waitPhase(start)
    const earlier = await sample(900)
    const featured = await sample(start)
    const later = await sample(9750)
    const replay = await sample(start)
    assert.deepEqual(replay, featured, titles[id][1] + ' changed on reverse seek')
    for (const i of [0, 1]) assert.notEqual(earlier[i], later[i], titles[id][1] + ' static scene ' + i)
    const story = await at('.mx-story b').innerText()
    assert.equal(await at('.mx-chapters [aria-pressed=true]').getAttribute('aria-label'), story)
    const views = new Set()
    for (const mode of ['charge', 'matter', 'all']) {
      const [macro, model] = await sample(start, mode)
      assert.equal(macro, featured[0], titles[id][1] + ' lost macro frame in ' + mode)
      views.add(model)
      assert.equal(await mx(mode).getAttribute('aria-pressed'), 'true')
    }
    assert.equal(views.size, 3, titles[id][1] + ' focus controls did not produce distinct views')
    if (id === 19) {
      const [macro, bubble] = await sample(start, 'bubbles')
      assert.equal(macro, featured[0])
      assert.ok(!views.has(bubble))
      const crown = await sample(5050)
      assert.notEqual(crown[1], bubble)
      assert.deepEqual(await sample(start), [macro, bubble])
      assert.deepEqual(await sample(start, 'all'), featured)
    }
    if (id === 12 || id === 19) {
      await mx('transfer').click()
      await paint()
      assert.equal(await mx('charge').getAttribute('aria-pressed'), 'true')
      assert.equal(await mx('transfer').getAttribute('aria-pressed'), 'true')
      assert.ok((await phase()) < start)
      await mx('transfer').click()
      await paused()
      await mx('all').click()
      await input(mx('time'), start)
      await waitPhase(start)
    }
    if (id === 82 || id === 51) {
      const c = at('.mw-canvas')
      const box = await c.boundingBox()
      const picked = at('.pp-caption[data-particle]')
      for (const [x, y] of [
        [0.5, 0.5],
        [0.48, 0.42],
        [0.54, 0.55],
        [0.34, 0.58],
        [0.6, 0.48],
        [0.42, 0.5],
      ]) {
        await c.click({ position: { x: box.width * x, y: box.height * y } })
        await paint()
        if (await picked.count()) break
      }
      assert.equal(await mx('matter').getAttribute('aria-pressed'), 'true')
      const ident = await picked.getAttribute('data-particle')
      await paused()
      await input(mx('time'), 1043)
      await paint()
      assert.equal(await picked.getAttribute('data-particle'), ident)
      await c.click()
      await paint()
      assert.equal(await picked.count(), 0)
      assert.equal(await mx('all').getAttribute('aria-pressed'), 'true')
      await input(mx('time'), start)
      await waitPhase(start)
    }
    if (id === 83) {
      await input(mx('angle'), 45)
      await input(mx('filmDepth'), 100)
      await paint()
      assert.equal(await mx('charge').getAttribute('aria-pressed'), 'true')
      const delay = (200 * Math.sqrt(2.1 ** 2 - 0.5)).toFixed(1)
      assert.deepEqual(await at('.mx-optics output').allTextContents(), [
        '45°',
        '100 nm',
        'Δ = ' + delay + ' nm',
      ])
      const [changed] = await sample(start, 'all')
      assert.notEqual(changed, featured[0], 'Bi optical slider did not change macro reflection')
      await mx('natural').click()
      await paint()
      assert.equal(await mx('natural').getAttribute('aria-pressed'), 'true')
      const [restored] = await sample(start, 'matter')
      assert.equal(restored, featured[0], 'Bi automatic colour did not restore')
    }
    await mx('play').click()
    await ahead(start)
    await mx('play').click()
    await paused()
    const [lo, hi] = windows[id]
    await mx('rewind').click()
    await waitPhase(0)
    await mx('slow').click()
    await page.waitForFunction(
      ([low, high]) => {
        const current = +document.querySelector('.mw-panel').dataset.phase
        return current > low && current < high
      },
      [tick(lo), tick(hi)],
    )
    assert.equal(await mx('slow').getAttribute('aria-pressed'), 'true')
    assert.ok((await phase()) < tick(hi))
    await mx('slow').click()
    await paused()
    await reference(id)
    console.log(titles[id][1], '· paired frames, reverse seek, focus, playback and references passed')
  }

  await page.setViewportSize({ width: 320, height: 640 })
  for (const id of linked) {
    await select(id, 'en')
    await paint()
    assert.equal(
      await at('.mw-body').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      true,
      '320px overflow ' + id,
    )
    if (id === 12 || id === 19) {
      await mx('real').click()
      await paint()
      const clip = await at('.mx-media video').boundingBox()
      assert.ok(clip.height > 68 && clip.width > 120, 'Compressed video ' + id)
      await mx('real').click()
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await at('.mw-lang').click()
  assert.equal(await at('html').getAttribute('lang'), 'zh-CN')
  for (const id of linked) {
    await select(id, 'zh')
    await mx('m0').click()
    await at('.mw-panel[data-event="0"]').waitFor()
    await sample(tick(entry[id]))
    for (const name of ['.mw-body', '.mw-bar', '.mw-panel', '.mw-lower', '.mw-stage', '.mw-deck']) {
      const fits = await at(name).evaluate((el) => el.clientHeight > 0 && el.scrollWidth <= el.clientWidth + 1)
      assert.ok(fits, id + ' ' + name + ' overflowed at 390 px')
    }
  }
  await mx('wide').click()
  assert.ok(await at('.mw-deck').isHidden())
  await mx('wide').click()
  await at('.mw-deck').waitFor()
  await at('.mw-close').click()

  await page.setViewportSize(desktop)
  await page.goto(new URL('#lab/K', page.url()).href)
  await at('#intro h1 span').filter({ hasText: /^K$/ }).waitFor()
  for (const n of [451, 0]) {
    await input(at('#scrub'), n)
    await at('#micro-open').click()
    await waitPhase(n * 10)
    assert.equal(new URL(page.url()).hash, '#micro/reaction/19')
    await paused()
    await mx('m2').click()
    await at('.mw-panel[data-event="2"]').waitFor()
    await at('.mw-close').click()
    assert.equal(new URL(page.url()).hash, '#lab/K')
    assert.equal(await at('#scrub').inputValue(), String(n))
  }
  assert.deepEqual(errors, [])
  console.log('Chinese 390 px layout and paused #lab/K round trips passed')
} finally {
  await browser.close()
}
