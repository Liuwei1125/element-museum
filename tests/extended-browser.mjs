// Run against the standalone museum by default. Set MW_URL to a local development server for iteration.
import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl, playAndPauseFilm } from './micro-harness.mjs'
import { extended, symbols, titles } from '../src/micro/moments.js'
import { exhibits } from '../src/micro/exhibits151.js'

const url = museumUrl('micro/reaction/1')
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
  if (url.protocol === 'file:')
    await page.route(/^https?:/, (r) => {
      errors.push('Unexpected request ' + r.request().url())
      return r.abort()
    })
  const at = (selector) => page.locator(selector)
  const mx = (key) => at('[data-mx="' + key + '"]')
  const tick = (t) => Math.round(t * 10000)
  const paint = () =>
    page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))),
    )
  const seek = (key, n) =>
    mx(key).evaluate((e, n) => {
      e.value = n
      e.dispatchEvent(new Event('input', { bubbles: true }))
    }, n)
  async function phase(n) {
    await at('.mw-panel[data-phase="' + n + '"]').waitFor()
    assert.equal(await mx('time').inputValue(), String(n))
  }
  async function select(id, lang = 'en') {
    const b = at('[data-link-id="' + id + '"]')
    if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click()
    await at('#micro-world.mx-linked .mw-panel[data-phase]').waitFor()
    assert.equal(new URL(page.url()).hash, '#micro/reaction/' + id)
    assert.equal(await b.getAttribute('aria-pressed'), 'true')
    assert.equal(await at('.mx-header h3').innerText(), titles[id][lang === 'en' ? 1 : 0])
    assert.equal(await mx('probe').getAttribute('step'), id === 48 ? '250' : '1')
    await paint()
  }
  // Capture each WebGL buffer at the end of the first draw after a change.
  // Sampling both prevents a moving DOM label from hiding an empty/unchanged model.
  async function sample(action, n) {
    const [macro, micro] = await mx(action).evaluate(async (control, n) => {
      if (control.type === 'range') {
        control.value = n
        control.dispatchEvent(new Event('input', { bubbles: true }))
      } else control.click()
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const ctx = c.getContext('2d', { willReadFrequently: true })
      return ['.mw-photo', '.mw-canvas'].map((selector) => {
        ctx.clearRect(0, 0, 64, 64)
        ctx.drawImage(document.querySelector(selector), 0, 0, 64, 64)
        const bytes = ctx.getImageData(0, 0, 64, 64).data
        return {
          selector,
          colors: new Set(new Uint32Array(bytes.buffer)).size,
          sum: bytes.reduce((total, x, i) => total + x * (i + 1), 0),
        }
      })
    }, n)
    for (const { selector, colors } of [macro, micro])
      assert.ok(colors > 16, [page.url(), action, n, selector, 'flat frame', colors].join(' '))
    if (action === 'time') await phase(n)
    return [macro.sum, micro.sum]
  }

  async function film(id) {
    if (id === 44 || id === 79) {
      assert.equal(await mx('real').count(), 0, 'No matching witness film for ' + id)
      return
    }
    const independent = [39, 48, 53].includes(id)
    const before = await mx('time').inputValue()
    await mx('real').click()
    await at('.mx-media:visible').waitFor()
    const frame = async (i) => {
      await page.waitForFunction((i) => {
        const v = document.querySelector('.mx-media video')
        return (
          v?.videoWidth > 0 &&
          v.readyState >= 2 &&
          !v.seeking &&
          v.paused &&
          v.muted &&
          Math.floor(v.currentTime * 24) === i
        )
      }, i)
      assert.equal(await at('.mx-media output').innerText(), i + 1 + ' / 144')
    }
    assert.equal(await mx('clipTime').count(), Number(independent))
    await mx('frame17').click()
    await frame(17)
    const first = await mx('time').inputValue()
    await mx('nextFrame').click()
    await frame(18)
    if (independent) {
      assert.equal(first, before)
      await seek('clipTime', 94)
      await frame(94)
      await phase(+before)
      await seek('time', 6780)
      await phase(6780)
      await frame(94)
    } else {
      assert.notEqual(first, before)
      assert.ok(+(await mx('time').inputValue()) > +first, 'film should move model ' + id)
      await mx('prevFrame').click()
      await phase(+first)
      await frame(17)
    }
    const time = await mx('time').inputValue()
    const video = at('.mx-media video')
    const [paused] = await playAndPauseFilm(page, video, mx('film'))
    assert.equal(paused, false)
    assert.ok(await video.evaluate((v) => v.paused && v.muted))
    // Observe the resumed clip and, for linked films, the next model frame.
    // Close is unconditional even if the clip has already run to completion.
    await mx('film').click()
    await page.waitForFunction(
      ({ threshold, independent, time }) =>
        document.querySelector('.mx-media video').currentTime > threshold &&
        (independent || document.querySelector('[data-mx="time"]').value !== time),
      { threshold: independent ? 4.1 : 0.94, independent, time },
    )
    await mx('real').click()
    assert.equal((await mx('time').inputValue()) === time, independent)
    assert.ok(await video.evaluate((v) => v.paused && v.muted))
    assert.ok(await at('.mx-media').isHidden())
  }

  async function exercise(id) {
    const cfg = exhibits[id],
      start = tick(cfg.start)
    await select(id)
    await phase(start)
    assert.equal(await mx('probe').inputValue(), String(Math.round(cfg.value * 1000)))
    const early = await sample('time', 320)
    const featured = await sample('time', start)
    const late = await sample('time', 9510)
    for (const i of [0, 1]) assert.notEqual(early[i], late[i], id + ' static view ' + i)
    assert.deepEqual(await sample('time', start), featured, id + ' reverse seek')
    const focus = new Set()
    for (const mode of ['charge', 'matter', 'all']) {
      const [photo, model] = await sample(mode)
      assert.equal(photo, featured[0], id + ' unexpected macro change on ' + mode)
      assert.equal(await mx(mode).getAttribute('aria-pressed'), 'true')
      if (mode === 'matter' && [48, 79].includes(id)) {
        const bounds = await at('.nl-chart svg').boundingBox()
        assert.ok(bounds?.width > 220 && bounds.height > 25, 'Spectrum collapsed to icon size ' + id)
      }
      focus.add(model)
    }
    assert.equal(focus.size, 3, id + ' focus controls do not select three distinct views')
    const hasMarker = [1, 26, 44, 48].includes(id)
    const initialMark = hasMarker ? await at('.mx-target').boundingBox() : null
    const picks = []
    for (const v of [0, 1000]) {
      const [photo, model] = await sample('probe', v)
      await phase(start)
      assert.equal(await mx('probe').inputValue(), String(v))
      assert.equal(await mx('probe').getAttribute('aria-valuetext'), await mx('setting').innerText())
      assert.equal(await mx('play').getAttribute('aria-pressed'), 'false')
      const metric = await mx('metric').innerText()
      const mark = await at('.mx-target').evaluateAll((a) => a[0]?.style.left)
      picks.push({ photo, model, metric, mark })
    }
    for (const k of [
      'metric',
      'model',
      ...(hasMarker ? ['mark'] : []),
      ...([39, 48, 53, 79].includes(id) ? ['photo'] : []),
    ])
      assert.notEqual(picks[0][k], picks[1][k], id + ' static ' + k + ' after moving probe')
    // Real pointer events exercise the 3D pickers in both panes.
    if (hasMarker) {
      assert.ok(initialMark, id + ' marker outside the specimen')
      await page.mouse.click(initialMark.x + initialMark.width / 2, initialMark.y + initialMark.height / 2)
      await paint()
      if (id === 44) {
        await phase(700)
        const moved = await sample('time', start)
        for (const i of [0, 1])
          assert.notEqual(
            moved[i],
            [picks[1].photo, picks[1].model][i],
            'wave source did not move in view ' + i,
          )
      } else
        assert.ok(
          Math.abs(+(await mx('probe').inputValue()) - 500) <= 20,
          id + ' macro tap missed the selected position',
        )
    }
    if ([1, 26, 39, 48, 79].includes(id)) {
      const box = await at('.mw-canvas').boundingBox()
      await page.mouse.click(box.x + box.width * (id === 48 ? 0.5 : 0.33), box.y + box.height * 0.5)
      await paint()
      const selected = +(await mx('probe').inputValue())
      if (id === 48) assert.equal(selected, 750)
      else if (id === 79) assert.equal(selected, 0)
      else if (id === 39) assert.ok(Math.abs(selected - 330) < 10)
      else assert.ok(Math.abs(selected - 500) > 50, id + ' micro tap did not move probe')
    }
    if (id === 48) {
      for (const [i, nm] of [480, 530, 570, 605, 640].entries()) {
        const button = at('[data-dot="' + i + '"]')
        await button.click()
        await paint()
        assert.equal(await button.getAttribute('aria-pressed'), 'true')
        assert.equal(await mx('probe').inputValue(), String(i * 250))
        assert.equal(await at('.mx-target span').innerText(), nm + ' nm')
        assert.ok((await mx('metric').innerText()).startsWith(nm + ' nm'))
      }
    }
    if (id === 53) {
      for (const { metric } of picks)
        assert.equal(
          metric
            .split(' · ')
            .map(Number)
            .reduce((a, b) => a + b),
          288,
        )
      assert.equal(+picks[0].metric.split(' · ')[2], 0)
      assert.ok(+picks[1].metric.split(' · ')[2] > 0)
    }
    if (id === 79) assert.ok(+picks[1].metric < +picks[0].metric)
    if (id === 39) assert.ok(picks[0].metric.startsWith('-') && picks[1].metric.startsWith('+'))
    await mx('guide').click()
    await page.waitForFunction((t) => +document.querySelector('.mw-panel').dataset.phase > t, tick(cfg.cue[1]))
    assert.equal(await mx('guide').getAttribute('aria-pressed'), 'true')
    assert.equal(await mx(cfg.cue[0]).getAttribute('aria-pressed'), 'true')
    await mx('guide').click()
    assert.equal(await mx('play').getAttribute('aria-pressed'), 'false')
    assert.ok(+(await mx('time').inputValue()) < tick(cfg.cue[2]))
    await film(id)
    assert.deepEqual(errors, [])
    console.log(titles[id][1], '· paired frames, reverse seek, focus, probe, replay and evidence passed')
  }

  await page.goto(url.href, { waitUntil: 'commit' })
  await at('.mx-gallery').waitFor()
  assert.deepEqual(extended, [1, 26, 39, 44, 48, 53, 79])
  assert.equal(await at('[data-link-id]').count(), 29)
  for (const id of extended) await exercise(id)

  for (const [width, height, lang] of [
    [320, 640, 'en'],
    [390, 844, 'zh'],
  ]) {
    await page.setViewportSize({ width, height })
    if (lang === 'zh') {
      await at('.mw-lang').click()
      assert.equal(await at('html').getAttribute('lang'), 'zh-CN')
    }
    for (const id of extended) {
      await select(id, lang)
      await sample('time', 4210 + width)
      for (const selector of [
        '.mw-body',
        '.mw-bar',
        '.mw-panel',
        '.mw-lower',
        '.mw-stage',
        '.mw-deck',
        '.mx-probe',
      ]) {
        assert.ok(
          await at(selector).evaluate((e) => e.clientHeight > 0 && e.scrollWidth <= e.clientWidth + 1),
          [id, width, selector, 'overflow'].join(' '),
        )
      }
    }
  }
  await page.setViewportSize(desktop)
  for (const id of extended) {
    await select(id, 'zh')
    await seek('probe', 250)
    await seek('time', 6320)
    await phase(6320)
    await mx('apply').click()
    await at('#intro h1 span')
      .filter({ hasText: new RegExp('^' + symbols[id] + '$') })
      .waitFor()
    assert.equal(new URL(page.url()).hash, '#lab/' + symbols[id])
    assert.equal(await at('#scrub').inputValue(), '632')
    await at('#micro-open').click()
    await phase(6320)
    assert.equal(new URL(page.url()).hash, '#micro/reaction/' + id)
    assert.equal(await mx('probe').inputValue(), '250')
    assert.equal(await mx('play').getAttribute('aria-pressed'), 'false')
  }
  assert.deepEqual(errors, [])
  console.log('Seven extended exhibits · 320 px EN, 390 px ZH, lab phase and probe round trips passed')
} catch (e) {
  console.error('Failed extended exhibit', browser.contexts()[0]?.pages()[0]?.url())
  throw e
} finally {
  await browser.close()
}
