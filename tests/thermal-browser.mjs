import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
import { generatorSample } from '../src/micro/generator156-model.js'
import { coupleSample, tapVoltage } from '../src/micro/couple156-model.js'

const url = museumUrl('micro/reaction/52', 'zh')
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
  const ctrl = (k) => at('[data-th="' + k + '"]')
  const pressed = (k) => ctrl(k).getAttribute('aria-pressed')
  const wait = () =>
    p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
  const tap = async (k) => {
    await ctrl(k).click()
    await wait()
  }
  const phase = (k) => at('.mw-panel').getAttribute('data-' + k)
  const input = async (k, v) => {
    await ctrl(k).evaluate((e, v) => {
      e.value = v
      e.dispatchEvent(new Event('input', { bubbles: true }))
    }, v)
    await wait()
  }
  const fast = async (id) => {
    await at('[data-fast="' + id + '"]').click()
    await at('[data-fast="' + id + '"][aria-pressed=true]').waitFor()
    await wait()
  }
  const near = (actual, expected, eps = 0.0051) =>
    assert(Math.abs(actual - expected) <= eps, actual + ' vs ' + expected)
  const num = (txt) => parseFloat(txt.replace('−', '-'))
  async function reading(f, te) {
    const [V, amount] = await at('.mc-readout strong').allTextContents()
    const [delta, aux, last] = await at('.th-stat b').allTextContents()
    const details = await at('.mc-read output').allTextContents()
    near(num(V), f.voltage, te ? 0.0051 : 0.00051)
    near(num(amount), te ? f.power : f.emfA, te ? 0.0051 : 0.00051)
    near(num(delta), f.delta, 0.51)
    near(num(aux), te ? f.current : f.emfB)
    near(num(last), te ? f.power : f.voltage)
    assert.equal(await phase('stage'), f.stage)
    assert.equal(await phase('phase'), String(Math.round(f.t * 10000)))
    assert((await ctrl('time').getAttribute('aria-valuetext')).includes(V))
    if (te) {
      near(num(details[0]), f.voc)
      const [heatIn, heatOut] = details[1].split('/').map(num)
      near(heatIn - heatOut, f.power, 0.011)
      near(num(details[2]), 100 * f.efficiency)
      const [heat, current] = await at('.th-energy span').allTextContents()
      assert(heat.endsWith(f.delta > 0 ? 'A → B' : f.delta < 0 ? 'B → A' : '0 W'), heat)
      assert(current.endsWith(f.current > 0 ? 'p → n' : f.current < 0 ? 'n → p' : '0 A'), current)
      const [share, limit] = await at('.th-ribbon').evaluate((el) => [
        parseFloat(el.firstChild.style.width),
        parseFloat(el.lastChild.style.left),
      ])
      near(share, 100 * f.efficiency)
      near(limit, 100 * f.limit)
      assert(share <= limit)
    } else {
      near(num(details[0]) - num(details[1]), f.voltage, 0.0011)
      assert.equal(details[2], '0 A')
    }
  }
  // Read both WebGL buffers in the same frame as a seek, before the compositor
  // discards them. Pixel sums are weighted by position to detect moving parts.
  const frame = (q) =>
    ctrl('time').evaluate(async (el, q) => {
      el.value = q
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
        '.mw-lower',
        '.mw-panel',
        '.mc-quick',
        '.mc-readout',
        '.mw-wide',
        '.mc-play',
        '.mc-mode',
        '.mw-stage',
        '.th-stat',
        '.th-pair',
        '.th-options',
        '.th-act',
        '.th-chart',
        '.mc-plot',
      ]) {
        const box = document.querySelector(name)
        if (
          box.scrollWidth > box.clientWidth + 1 ||
          box.clientHeight < (name === '.mc-readout' ? 12 : 25) ||
          box.clientWidth < 95
        )
          issues.push([name, box.clientWidth, box.scrollWidth, box.clientHeight])
      }
      for (const selector of ['.th-chart', '.mc-plot']) {
        const box = document.querySelector(selector)
        const svg = box.querySelector('svg')
        if (
          Math.abs(svg.clientWidth - box.clientWidth) > 1 ||
          Math.abs(svg.clientHeight - box.clientHeight) > 1 ||
          box.clientWidth < box.parentElement.clientWidth * 0.65
        )
          issues.push([selector, box.clientWidth, svg.clientWidth])
      }
      return issues
    })
    assert.deepEqual(bad, [], width + 'px ' + id + ' ' + JSON.stringify(bad))
  }
  await p.goto(url.href)
  await at('.mc-readout').waitFor()
  await wait()
  assert.equal(await at('[data-link-id]').count(), 36)
  for (const id of [52, 75]) {
    const te = id === 52
    const q = te ? 460 : 710
    const sample = te ? generatorSample : coupleSample
    const atQ = (s) => sample({ ...s, t: q / 1000 })
    await fast(id)
    await layout(id, 1440)
    await reading(atQ(), te)
    for (const mode of ['all', 'balance', 'trace']) {
      await tap(mode)
      const cold = await frame(25)
      const first = await frame(q)
      await frame(905)
      const replay = await frame(q)
      for (const i of [0, 1]) {
        assert.notEqual(cold[i], first[i], id + ' ' + mode + ' static ' + i)
        near(replay[i], first[i], first[i] * 0.00005)
      }
      await reading(atQ(), te)
    }
    const count = te ? 160 : 144
    const initial = +(await phase('selected'))
    await tap('next')
    assert.equal(+(await phase('selected')), (initial + 1) % count)
    await tap('prev')
    await tap('leg')
    assert.equal(+(await phase('selected')), (initial + count / 2) % count)
    await tap('pin')
    await at('.ec-old').waitFor({ state: 'attached' })
    await tap('swap')
    await reading(atQ(te ? { a: 30, b: 130 } : { a: 100, b: 1400 }), te)
    await tap('equal')
    await reading(atQ(te ? { a: 80, b: 80 } : { a: 750, b: 750 }), te)
    await tap('restore')
    assert.equal(await at('.ec-old').count(), 0)
    await reading(atQ(), te)

    if (te) {
      for (const [cue, t] of [
        [3, 0.7],
        [4, 0.905],
        [2, 0.46],
      ]) {
        await tap('cue' + cue)
        await reading(generatorSample({ t }), true)
      }
      for (const [button, load] of [
        ['short', 0],
        ['open', -1],
        ['match', 1],
      ]) {
        await tap(button)
        assert.equal(await pressed(button), 'true')
        await reading(atQ({ load }), true)
        assert.equal(await at('.th-chart i').first().isVisible(), load !== -1)
      }
      const box = await ctrl('load').boundingBox()
      await p.mouse.click(box.x + 0.65 * box.width, box.y + box.height * 0.5)
      await wait()
      const load = +(await ctrl('load').inputValue()) / 100
      assert(load > 3 && load < 3.5)
      await reading(atQ({ load }), true)
      assert(atQ({ load }).power < atQ().power)
      await tap('go')
      await at('.mc-film summary').click()
      await at('[data-th=play][aria-pressed=false]').waitFor()
      const video = at('.mc-film video')
      const film = await video.evaluate(async (el) => {
        if (!el.canPlayType('video/mp4; codecs="avc1.42E01E"')) return 'unsupported'
        await el.play()
        return el.muted && !el.paused && el.duration > 0 && el.videoWidth > 0
      })
      if (film !== 'unsupported') assert.equal(film, true)
      else console.log('No AVC decoder, skipped video playback')
      await at('.mc-film summary').click()
      await wait()
      assert(await video.evaluate((e) => e.paused))
      await input('time', q)
      await input('load', 250)
    } else {
      await tap('same')
      await reading(atQ({ same: true }), false)
      assert((await at('.ec-focus output').innerText()).includes('W–5Re'))
      await tap('alloy')
      await tap('offset')
      await reading(atQ({ a: 1300, b: 0 }), false)
      assert.notEqual(atQ().voltage, atQ({ a: 1300, b: 0 }).voltage)
      await input('a', 1600)
      assert(await ctrl('offset').isDisabled())
      await tap('balance')
      const probe = at('.re156-key[role=slider]')
      await probe.press('Home')
      await wait()
      assert((await probe.textContent()).endsWith('0 mV'))
      await probe.press('End')
      await wait()
      assert((await probe.textContent()).endsWith('28.243 mV'))
      const box = await at('.mw-canvas').boundingBox()
      await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
      await p.mouse.down()
      await p.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.5)
      await p.mouse.up()
      await wait()
      const u = +(await probe.getAttribute('aria-valuenow')) / 100
      assert(u > 0.6 && u < 0.9)
      const value = tapVoltage(atQ({ a: 1600, b: 0 }), u)
      assert((await probe.textContent()).endsWith(value.toFixed(3) + ' mV'))
    }
    const a = te ? 135 : 1200,
      b = te ? 45 : 290
    await input('a', a)
    await input('b', b)
    await reading(atQ({ a, b, load: 2.5 }), te)
    await tap('all')
    const box = await at('.mw-canvas').boundingBox()
    for (const [x, y] of te
      ? [
          [0.28, 0.5],
          [0.7, 0.48],
          [0.35, 0.55],
        ]
      : [
          [0.46, 0.37],
          [0.5, 0.38],
          [0.53, 0.4],
        ]) {
      await p.mouse.click(box.x + x * box.width, box.y + y * box.height)
      await wait()
      if ((await pressed('trace')) === 'true') break
    }
    assert.equal(await pressed('trace'), 'true')
    const selected = await phase('selected')
    await tap('wide')
    assert(!(await at('.mw-deck').isVisible()))
    await tap('wide')
    await tap('reset')
    await ctrl('apply').click()
    await at('#scrub').waitFor()
    assert.equal(+(await at('#scrub').inputValue()), q)
    await at('#micro-open').click()
    await at('.mw-panel[data-phase="' + q * 10 + '"]').waitFor()
    assert.equal(await phase('selected'), selected)
    assert.equal(await pressed('trace'), 'true')
    assert.equal(await ctrl('a').inputValue(), String(a))
    assert.equal(await ctrl('b').inputValue(), String(b))
    if (te) assert.equal(await ctrl('load').inputValue(), '250')
    await reading(atQ({ a, b, load: 2.5 }), te)
    assert.deepEqual(errors, [])
    console.log(id, 'linked replay, instrument, polarity, pick and lab round trip passed')
  }
  await tap('rewind')
  await tap('play')
  await p.waitForFunction(() => Number(document.querySelector('.mw-panel').dataset.phase) > 100)
  await tap('play')
  const paused = await phase('phase')
  await at('.mw-lang').click()
  await at('.mw-panel[data-phase="' + paused + '"]').waitFor()
  assert.equal(await at('html').getAttribute('lang'), 'en')
  assert.equal(await at('html').getAttribute('data-theme'), 'dark')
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
    }
    for (const id of [52, 75]) {
      await fast(id)
      await layout(id, width)
    }
  }
  assert.deepEqual(errors, [])
  console.log('Te/Re, power and EMF charts, language, theme and 320/390/812 px passed')
} finally {
  await browser.close()
}
