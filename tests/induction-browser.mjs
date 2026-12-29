import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
import { defaults157, inductionFrame, landmarks157 } from '../src/micro/induction157-model.js'
import { read157 } from '../src/micro/scope157.js'

const url = museumUrl('micro/reaction/60', 'zh')
const browser = await launchMuseumBrowser()
try {
  const offline = url.protocol === 'file:'
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    offline,
    reducedMotion: 'reduce',
    colorScheme: 'dark',
  })
  p.setDefaultTimeout(process.env.CI ? 60000 : 15000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320))
  })
  if (offline)
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
  const at = (q) => p.locator(q)
  const ctrl = (k) => at('[data-em="' + k + '"]')
  const pressed = (k) => ctrl(k).getAttribute('aria-pressed')
  const wait = () =>
    p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
  async function tap(k) {
    await ctrl(k).click()
    await wait()
  }
  async function fast(id) {
    await at('[data-fast="' + id + '"]').click()
    await at('[data-fast="' + id + '"][aria-pressed=true]').waitFor()
    await wait()
  }
  async function input(k, v) {
    await ctrl(k).evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, v)
    await wait()
  }
  const phase = (k) => at('.mw-panel').getAttribute('data-' + k)
  const arrow = (x, plus, minus) => (Math.abs(x) < 1e-10 ? '—' : x > 0 ? plus : minus)
  // Compare the instrument, both clocks and the conventional/electron arrows
  // against the model at the unrounded time (important at centre and apex).
  async function reading(id, settings) {
    const nd = id === 60
    const f = inductionFrame(id, { ...defaults157(id), ...settings }, false)
    const current = read157(f.current, nd ? 2 : 1) + ' A',
      force = read157(f.force, 3) + ' N'
    const ms = (1000 * f.seconds).toFixed(nd ? 1 : 2) + ' ms'
    assert.equal(await phase('stage'), f.stage)
    assert.equal(+(await phase('phase')), Math.round(f.t * 10000))
    assert.equal(+(await ctrl('time').inputValue()), Math.round(f.t * 1000))
    assert.equal(+(await ctrl('scope').inputValue()), Math.round(f.t * 10000))
    assert.equal(await ctrl('scope').getAttribute('aria-valuetext'), ms)
    assert((await ctrl('time').getAttribute('aria-valuetext')).includes(current))
    assert.deepEqual(await at('.mc-readout strong').allTextContents(), [current, force])
    assert.equal(await at('.mc-readout small').textContent(), ms)
    assert.deepEqual(await at('.im-scope b').allTextContents(), [
      read157(1e6 * f.flux, 1) + ' µWb',
      read157(1e3 * f.emf, nd ? 3 : 1) + ' mV',
      arrow(f.current, '↺', '↻'),
      arrow(f.current, '↻', '↺'),
      arrow(f.force, '↑', '↓'),
    ])
    assert.deepEqual(await at('.mc-read output').allTextContents(), [
      nd ? (1000 * f.z).toFixed(1) + ' mm' : read157(f.primary) + ' A',
      read157(f.v, 3) + ' m/s',
      read157(nd ? f.probeForce : f.mean, 3) + ' N',
      nd ? (1000 * f.heat).toFixed(2) + ' mJ' : (1000 * f.apex).toFixed(2) + ' mm',
    ])
    for (const k of nd ? ['probe'] : ['amplitude', 'resistance'])
      assert.equal(+(await ctrl(k).inputValue()), f[k])
    const extra = await at('.im-extra').textContent()
    if (nd) {
      assert.equal(await pressed(f.motion), 'true')
      assert(extra.includes(f.probe + 1 + '/50'))
      assert(extra.endsWith(f.polarity < 0 ? '南极在上' : '北极在上'))
    } else assert(extra.endsWith(f.split || !f.amplitude ? '—' : f.phase.toFixed(1) + '°'))
    assert.equal(await pressed('flip'), String(f.polarity < 0))
    assert.equal(await pressed('split'), String(f.split))
    return f
  }
  // Read both WebGL buffers in the same frame as the seek. A position-weighted
  // checksum catches stale views as well as non-deterministic reverse scrubbing.
  const frame = (q) =>
    ctrl('time').evaluate(async (el, q) => {
      el.value = q
      el.dispatchEvent(new Event('input', { bubbles: true }))
      // Allow ResizeObserver to settle before sampling the newly drawn frame.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      el.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise(requestAnimationFrame)
      const dst = document.createElement('canvas')
      dst.width = dst.height = 91
      const ctx = dst.getContext('2d', { willReadFrequently: true })
      return ['.mw-photo', '.mw-canvas'].map((sel) => {
        ctx.clearRect(0, 0, 91, 91)
        ctx.drawImage(document.querySelector(sel), 0, 0, 91, 91)
        const px = ctx.getImageData(0, 0, 91, 91).data
        if (new Set(new Uint32Array(px.buffer)).size < 40) throw Error('Blank ' + sel + ' at ' + q)
        return px.reduce((sum, v, i) => sum + (i + 1) * v, 0)
      })
    }, q)
  async function layout(id, width) {
    const bad = await p.evaluate(() => {
      const issues = []
      for (const name of [
        '.mw-body',
        '.mw-stage',
        '.mw-lower',
        '.mw-panel',
        '.mc-quick',
        '.mc-readout',
        '.mc-play',
        '.mc-mode',
        '.im-scope',
        '.im-vectors',
        '.im-range',
        '.im-buttons',
        '.im-pair',
        '.im-wave',
        '.mc-plot',
      ]) {
        const box = document.querySelector(name)
        if (box.scrollWidth > box.clientWidth + 1 || box.clientWidth < 95 || box.clientHeight < 12)
          issues.push([name, box.clientWidth, box.scrollWidth, box.clientHeight])
        if (name === '.im-wave' || name === '.mc-plot') {
          const svg = box.querySelector('svg')
          if (
            Math.abs(svg.clientWidth - box.clientWidth) > 1 ||
            Math.abs(svg.clientHeight - box.clientHeight) > 1
          )
            issues.push([name, box.clientWidth, svg.clientWidth, box.clientHeight, svg.clientHeight])
        }
      }
      return issues
    })
    assert.deepEqual(bad, [], id + ' at ' + width + ' px ' + JSON.stringify(bad))
  }
  async function film(id) {
    await tap('go')
    await p.waitForFunction(() => +document.querySelector('.mw-panel').dataset.phase > 30)
    await at('.mc-film summary').click()
    await at('[data-em=play][aria-pressed=false]').waitFor()
    const frozen = await phase('phase')
    const video = at('.mc-film video')
    if (await video.evaluate((v) => !!v.canPlayType('video/mp4; codecs="avc1.42E01E"'))) {
      for (const n of id === 60 ? [54, 62, 72, 90] : [69, 74, 79, 87]) {
        await tap('film' + n)
        await p.waitForFunction((n) => {
          const v = document.querySelector('.mc-film video')
          return !v.seeking && v.readyState >= 2 && Math.floor(v.currentTime * 24) === n
        }, n)
        assert(await video.evaluate((v) => v.videoWidth > 0 && v.videoHeight > 0 && v.muted && v.paused))
        assert.equal(await phase('phase'), frozen)
      }
      await video.evaluate((v) => v.play())
      console.log(id, 'film playback and four silent key frames passed')
    } else console.log(id, 'AVC unavailable, skipping playback and key frames')
    await at('.mc-film summary').click()
    await wait()
    assert(await video.evaluate((v) => v.paused))
  }
  async function handoff(id, settings) {
    const selected = await phase('selected')
    const speed = await ctrl('speed').textContent()
    await reading(id, settings)
    await ctrl('apply').click()
    await at('#scrub').waitFor()
    assert.equal(+(await at('#scrub').inputValue()), Math.round(settings.t * 1000))
    await at('#micro-open').click()
    await at('.mw-panel[data-phase]').waitFor()
    await wait()
    assert.equal(await phase('selected'), selected)
    assert.equal(await pressed('trace'), 'true')
    assert.equal(await ctrl('speed').textContent(), speed)
    await reading(id, settings)
  }
  await p.goto(url.href)
  await at('.mc-readout').waitFor()
  await wait()
  assert.equal(await at('[data-link-id]').count(), 36)
  assert.equal(await at('html').getAttribute('data-theme'), 'dark')
  for (const id of [60, 13]) {
    const nd = id === 60
    const q = nd ? 513 : 225
    const read = (s = {}) => reading(id, s)
    async function cue(k, s = {}) {
      await tap('cue' + k)
      assert(await ctrl('cue' + k).evaluate((el) => el.classList.contains('active')))
      return read({ ...s, t: landmarks157(id, s)[k] })
    }
    await fast(id)
    await layout(id, 1440)
    const base = await read()
    for (const mode of ['all', 'balance', 'trace']) {
      await tap(mode)
      const pre = await frame(25)
      const first = await frame(q)
      const height = () => at('.mw-canvas').evaluate((el) => el.clientHeight)
      const before = await height()
      await frame(905)
      assert.equal(await height(), before, 'Readout changed the viewport height')
      const again = await frame(q)
      for (const [i, name] of ['bench', 'field'].entries()) {
        const label = id + ' ' + mode + ' ' + name
        assert.notEqual(first[i], pre[i], label + ' static')
        assert(
          Math.abs(again[i] - first[i]) <= first[i] * 0.00005,
          label + ' replay ' + first[i] + ' vs ' + again[i],
        )
      }
      await read()
    }
    // Start a magnified pass/AC cycle, then interrupt it via the real scope.
    await tap('slow')
    assert.equal(await pressed('slow'), 'true')
    assert.equal(await pressed('play'), 'true')
    const start = +(await phase('phase'))
    await p.waitForFunction((start) => +document.querySelector('.mw-panel').dataset.phase > start, start)
    await ctrl('scope').scrollIntoViewIfNeeded()
    const scope = await ctrl('scope').boundingBox()
    await p.mouse.click(scope.x + scope.width * 0.36, scope.y + scope.height * 0.5)
    await wait()
    assert.equal(await pressed('slow'), 'false')
    assert.equal(await pressed('play'), 'false')
    const position = +(await ctrl('scope').inputValue()) / 10000
    assert(Math.abs(position - 0.36) < 0.02)
    await read({ t: position })
    await input('time', q)
    await tap('pin')
    assert.equal(await at('.ec-old').count(), 1)
    await tap('flip')
    const inverted = await read({ polarity: -1 })
    assert.equal(inverted.current, -base.current)
    assert.equal(inverted.force, base.force)
    await tap('restore')
    assert.equal(await at('.ec-old').count(), 0)
    await read()
    const a = await cue(1),
      b = await cue(2),
      c = await cue(3)
    if (nd) {
      assert(a.current < 0 && b.current === 0 && c.current > 0)
      assert(a.force > 0 && b.force > 0 && c.force > 0)
      await tap('hold')
      const held = await read({ motion: 'hold', t: c.t })
      assert(held.flux > 0 && held.current === 0 && held.force === 0)
      assert(await ctrl('cue2').isDisabled())
      assert(await ctrl('slow').isDisabled())
      await tap('lift')
      const lifted = await cue(1, { motion: 'lift' })
      assert(lifted.v > 0 && lifted.force < 0 && lifted.heat > 0)
      await tap('drop')
    } else {
      assert(a.force < 0 && a.v > 0 && b.force > 0 && c.force === 0 && c.current !== 0)
      const peak = await cue(4)
      assert(Math.abs(peak.v) < 1e-7 && peak.z > 0)
      await input('scope', 1700)
      const zero = await read({ t: 0.17 })
      assert(zero.current !== 0 && zero.force === 0)
      await input('amplitude', 12)
      const weak = await read({ t: 0.17, amplitude: 12 })
      assert(weak.apex < base.apex)
      await input('amplitude', 0)
      assert.equal((await read({ t: 0.17, amplitude: 0 })).apex, 0)
      assert(await ctrl('cue4').isDisabled())
      assert(await ctrl('slow').isDisabled())
      await input('amplitude', 30)
      await input('resistance', 220)
      const resistive = await read({ t: 0.17, resistance: 220 })
      assert(resistive.apex < base.apex)
    }
    await tap('default')
    await tap('split')
    const split = await cue(nd ? 1 : 2, { split: true })
    assert(Math.abs(split.emf) > 0 && split.current === 0 && split.force === 0)
    if (!nd) assert(await ctrl('cue4').isDisabled())
    await film(id)
    await tap('default')
    // Exercise actual pointer hit testing on a front-facing electron.
    const box = await at('.mw-canvas').boundingBox()
    await p.mouse.click(box.x + box.width * (nd ? 0.43 : 0.49), box.y + box.height * (nd ? 0.53 : 0.66))
    await wait()
    assert.equal(await pressed('trace'), 'true')
    const selected = +(await phase('selected'))
    assert(selected > 0 && selected < 80)
    await tap('next')
    assert.equal(+(await phase('selected')), (selected + 1) % 80)
    await tap('prev')
    await tap('wide')
    assert(!(await at('.mw-deck').isVisible()))
    await tap('wide')
    await tap('speed')
    await tap('flip')
    const options = nd
      ? { motion: 'lift', probe: 23, polarity: -1 }
      : { amplitude: 26, resistance: 180, polarity: -1 }
    if (nd) {
      await tap('lift')
      await ctrl('probe').press('ArrowLeft')
    } else {
      await input('amplitude', 26)
      await input('resistance', 180)
    }
    const exact = await cue(nd ? 2 : 1, options)
    await handoff(id, { ...options, t: exact.t })
    await tap('split')
    const gap = await cue(nd ? 3 : 2, { ...options, split: true })
    await handoff(id, { ...options, split: true, t: gap.t })
    assert.deepEqual(errors, [])
    console.log(id, 'replay, landmarks, reversal, gap, electron pick and two theatre hand-offs passed')
  }
  await tap('rewind')
  await tap('play')
  await p.waitForFunction(() => +document.querySelector('.mw-panel').dataset.phase > 100)
  await tap('play')
  const paused = await phase('phase')
  await at('.mw-lang').click()
  await at('.mw-panel[data-phase="' + paused + '"]').waitFor()
  assert.equal(await at('html').getAttribute('lang'), 'en')
  assert.equal(await pressed('flip'), 'true')
  assert.equal(await pressed('split'), 'true')
  assert.equal(await ctrl('resistance').inputValue(), '180')
  assert.equal(await ctrl('amplitude').inputValue(), '26')
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [812, 375],
  ]) {
    await p.setViewportSize({ width, height })
    if (width === 390) {
      await at('.mw-theme').click()
      assert.equal(await at('html').getAttribute('data-theme'), 'light')
      await at('.mw-lang').click()
      assert.match(await at('html').getAttribute('lang'), /^zh/)
    }
    for (const id of [60, 13]) {
      await fast(id)
      await layout(id, width)
    }
  }
  assert.deepEqual(errors, [])
  console.log('Nd/Al, language, dark and light themes, 320/390/812 px passed')
} finally {
  await browser.close()
}
