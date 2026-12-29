import assert from 'node:assert/strict'
import { launchMuseumBrowser, museumUrl } from './micro-harness.mjs'
const b = await launchMuseumBrowser(),
  url = museumUrl('micro/spectra/h', 'zh')
try {
  const page = await b.newPage({
    viewport: { width: 1440, height: 870 },
    offline: url.protocol === 'file:',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(process.env.CI ? 60000 : 12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  await page.goto(url.href)
  const at = (k) => page.locator(k),
    sp = (k) => at('[data-sp="' + k + '"]')
  const change = (k, x) =>
    sp(k).evaluate((a, x) => {
      a.value = x
      a.dispatchEvent(new Event('input', { bubbles: true }))
    }, x)
  const wait = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
    )
  const sample = async (n) => {
    await change('time', n)
    await wait()
    return page.evaluate(() => ({
      level: document.querySelector('.sp-pair').dataset.level,
      wave: document.querySelector('.sp-wave').style.opacity,
      kinetic: document.querySelector('.sp-report span+span').textContent,
      number: document.querySelector('.sp-read strong').textContent,
      packet: [...document.querySelectorAll('.ray152-tag')].some(
        (a) => !a.hidden && a.innerText.includes('nm'),
      ),
      pixels: document.querySelector('.mw-photo').toDataURL('image/jpeg').slice(-6500),
    }))
  }
  await sp('blue').click()
  let q = await sample(102)
  assert.equal(q.level, 'lower')
  assert.equal(q.number, '486.14')
  assert.match(q.kinetic, /0.350/)
  const dim = await sample(163)
  assert.equal(dim.wave, '0')
  assert.equal(dim.packet, false)
  await sp('red').click()
  q = await sample(102)
  assert.equal(q.level, 'upper')
  assert.equal(q.number, '656.29')
  assert.match(q.kinetic, /0.311/)
  const bright = await sample(163)
  assert.equal(bright.level, 'lower')
  assert.equal(bright.wave, '1')
  assert.ok(bright.packet)
  assert.equal(
    bright.pixels,
    dim.pixels,
    'The ensemble source must not follow the energy of a single collision',
  )
  await change('impact', 1800)
  assert.equal((await sample(105)).level, 'lower')
  await at('.mw-lang').click()
  await sp('impact').waitFor()
  assert.equal(await sp('impact').inputValue(), '1800')
  assert.equal((await sample(163)).wave, '0')
  await change('impact', 3000)
  assert.equal((await sample(163)).wave, '1')
  await sp('power').click()
  await wait()
  assert.equal(await at('.sp-pair').getAttribute('data-level'), 'off')
  assert.deepEqual(errors, [])
  console.log('H I · 2.20 eV probe gated Hβ and excited Hα, switched languages and toggled power')
} finally {
  await b.close()
}
