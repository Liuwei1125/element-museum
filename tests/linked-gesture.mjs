// Real throws from the main theatre plus sub-slider precision on return.
import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'

const url = museumUrl('lab/K')
const browser = await launchMuseumBrowser()
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 810 },
    reducedMotion: 'reduce',
    offline: url.protocol === 'file:',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && /THREE|WebGL|shader/i.test(m.text())) errors.push(m.text().slice(0, 500))
  })
  page.setDefaultTimeout(process.env.CI ? 60000 : 12000)
  const at = (s) => page.locator(s)
  const mx = (name) => at('[data-mx="' + name + '"]')
  const labTick = async () => Number(await at('#scrub').inputValue())
  const modelTick = async () => Number(await mx('time').inputValue())
  const paint = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
    )
  async function enter(id) {
    await at('#micro-open').click()
    await at('.mx-linked .mw-panel[data-phase]').waitFor()
    assert.equal(new URL(page.url()).hash, '#micro/reaction/' + id)
    assert.equal(await mx('play').getAttribute('aria-pressed'), 'false')
    return modelTick()
  }

  // The labels switch from Approach to Contact at the actual landing, before Gas.
  // Find the first wet tick without reading the scene or assuming a default throw.
  async function contact() {
    return mx('time').evaluate(async (el) => {
      const { dataset } = document.querySelector('.mw-panel')
      let dry = 0
      let wet = 2000
      while (wet - dry > 1) {
        const t = Math.floor((wet + dry) / 2)
        el.value = t
        el.dispatchEvent(new Event('input', { bubbles: true }))
        await new Promise((resolve) => requestAnimationFrame(resolve))
        if (+dataset.phase !== t || !['0', '1'].includes(dataset.event)) throw Error('Unexpected phase at ' + t)
        if (dataset.event === '0') dry = t
        else wet = t
      }
      return wet
    })
  }

  async function toss(height) {
    const center = async (selector) => {
      const el = at('.hotspots.throw ' + selector)
      await el.waitFor()
      const { x, y, width, height } = await el.boundingBox()
      return [x + width / 2, y + height / 2]
    }
    await at('body.armed .hotspots.throw').waitFor()
    await paint()
    const grip = await center('.grip')
    const [x, surface] = await center('.goal')
    const canvas = await at('#scene').boundingBox()
    await page.mouse.move(...grip)
    await page.mouse.down()
    await page.mouse.move(x, surface - height * canvas.height, { steps: 8 })
    await at('.hotspots.throw.grabbing.ready').waitFor()
    // hands.js discards release velocity after 119 ms of rest. Isolate height from machine speed.
    await page.waitForTimeout(160)
    await page.mouse.up()
    await page.waitForFunction(() => +document.querySelector('#scrub').value > 24)
    await at('#play').click()
    assert.equal(await at('body.armed').count(), 0)
    const coarse = await labTick()
    const exact = await enter(19)
    assert.ok(coarse > 0 && Math.abs(exact - 10 * coarse) <= 5, 'Throw progress was lost')
    await at('.mw-close').click()
    assert.equal(await labTick(), coarse)
    assert.equal(await enter(19), exact)
    return contact()
  }

  async function roundTrip(symbol, id, n, label) {
    // Step across a boundary by a single model tick, finer than the theatre slider.
    await mx('time').evaluate((el, value) => {
      el.value = value
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, n - 1)
    await at('.mw-panel[data-phase="' + (n - 1) + '"]').waitFor()
    if (symbol === 'Mg') assert.equal(await at('.mx-story b').innerText(), 'Heat')
    await mx('time').press('ArrowRight')
    await at('.mw-panel[data-phase="' + n + '"]').waitFor()
    assert.equal(await at('.mx-story b').innerText(), label)
    await mx('apply').click()
    await at('#micro-world').waitFor({ state: 'detached' })
    await paint()
    assert.equal(new URL(page.url()).hash, '#lab/' + symbol)
    assert.equal(await labTick(), Math.round(n / 10))
    assert.equal(await enter(id), n, symbol + ' phase was rounded to a theatre slider tick')
    assert.equal(await at('.mx-story b').innerText(), label)
  }

  await page.goto(url.href, { waitUntil: 'commit' })
  const hits = []
  for (const [height, label] of [
    [0.064, 'Contact'],
    [0.46, 'Approach'],
  ]) {
    if (hits.length) await at('#perform').click()
    const hit = await toss(height)
    assert.ok(hit >= 240 && hit <= 1700, 'Contact outside the simulated launch interval')
    await roundTrip('K', 19, 961, label)
    assert.equal(await contact(), hit, 'The returned throw used a different landing time')
    await at('.mw-close').click()
    hits.push(hit)
  }
  assert.ok(hits[0] < 961 && hits[1] > 961, 'Both throws used the same contact schedule')
  console.log('K · first contact ticks', hits, '· both retain tick 961 on return')

  await page.goto(new URL('#lab/Mg', page.url()).href)
  await at('#intro h1 span').filter({ hasText: /^Mg$/ }).waitFor()
  assert.equal(await enter(12), 0)
  await roundTrip('Mg', 12, 611, 'Ignite')
  await at('.mw-close').click()
  assert.deepEqual(errors, [])
  console.log('Mg · ignition at 611 survives the theatre round trip')
} finally {
  await browser.close()
}
