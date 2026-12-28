// Run after the two builds: node scripts/test-museum.mjs
// Vite serves dist under a subdirectory. Every case has a fresh browser profile.
// The file: case runs in a separate offline context with no network allowances.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { createServer, preview } from 'vite'

const out = '.work/museum-test.json'
const file = pathToFileURL('offline/Element-Museum.html').href
const host = '127.0.0.1'
const base = '/verify/museum/'
const options = { host, port: 0 }
const origin = (s) => 'http://' + host + ':' + s.httpServer.address().port
const report = { passed: false, cases: {} }
const manifest = await readFile('docs/media-manifest.json', 'utf8')
const licences = await readFile('public/licenses.txt', 'utf8')
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
const engine = executablePath
  ? { executablePath }
  : existsSync(chromium.executablePath())
    ? { channel: 'chromium' }
    : { channel: 'chrome' }
const args = [
  '--enable-unsafe-swiftshader',
  ...(process.platform === 'darwin' ? ['--disable-crashpad-for-testing'] : ['--use-angle=swiftshader']),
  '--mute-audio',
]
await mkdir('.work', { recursive: true })
const browser = await chromium.launch({ ...engine, args })
report.browser = browser.version()

async function scenario(name, options, run) {
  console.log('Testing', name)
  const context = await browser.newContext({
    viewport: { width: 1440, height: 920 },
    reducedMotion: 'reduce',
    ...options,
  })
  const page = await context.newPage()
  const issues = []
  const requests = []
  const result = (report.cases[name] = {})
  page.on('pageerror', (e) => issues.push(e.message.slice(0, 160)))
  page.on('request', (r) => {
    if (r.url().startsWith('http')) requests.push(new URL(r.url()).pathname)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.status() + ' ' + r.url().slice(0, 130))
  })
  try {
    await run({ page, requests, result })
    assert.deepEqual(issues, [])
    if (options.offline) assert.deepEqual(requests, [])
    result.passed = true
  } finally {
    if (issues.length) result.errors = issues
    await context.close()
  }
}

const element = (page, symbol) =>
  page.waitForFunction((s) => document.querySelector('#intro h1 span')?.textContent === s, symbol)
async function visit(page, path, symbol) {
  await page.evaluate((path) => {
    location.hash = path
  }, path)
  await element(page, symbol)
}
async function references(page) {
  await page.locator('#help').click()
  await page.waitForSelector('#drawer[open]')
  assert.equal(await page.locator('#drawer a[href^="https://github.com/Bowserinator/"]').count(), 1)
  assert.equal(
    await page.locator('#drawer .references a[href="https://creativecommons.org/licenses/by-sa/3.0/"]').count(),
    1,
  )
  const files = await page.locator('#drawer a[download]').evaluateAll(async (links) => {
    const files = {}
    for (const a of links) files[a.download] = await (await fetch(a.href)).text()
    return files
  })
  assert.ok(files['licenses.txt'].startsWith(licences), 'Missing bundled licence credits')
  assert.ok(files['media-manifest.json'] === manifest, 'Stale media manifest')
  await page.locator('#drawer [data-cmd=close]').click()
}
async function journey({ page, requests, result }, url, offline) {
  // Observe actual Web Audio playback, even when the browser output is muted.
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration === 10) window.museumMixStarted = true
      return start.apply(this, args)
    }
  })
  const home = !offline && new URL('../zh/', url).href
  if (home) await page.route(home, (r) => r.fulfill({ contentType: 'text/html', body: 'home' }))
  await page.goto(url)
  await element(page, 'Bi')
  assert.equal(await page.locator('html').getAttribute('lang'), offline ? 'zh-CN' : 'en')
  assert.equal(await page.locator('#board .cell').count(), 118)
  assert.equal(await page.locator('body.static, #museum-loading').count(), 0)
  assert.equal(requests.filter((s) => /\.mp[34]$|\/review-|media-manifest/.test(s)).length, 0)
  result.initial = await page.evaluate(() => {
    const records = performance.getEntriesByType('resource')
    return {
      documentBytes: performance.getEntriesByType('navigation')[0].encodedBodySize,
      resourceBytes: records.reduce((n, r) => n + r.encodedBodySize, 0),
      resources: records
        .filter((r) => r.name.startsWith('http'))
        .map((r) => [new URL(r.name).pathname.split('/').pop(), r.encodedBodySize]),
    }
  })
  await references(page)
  await visit(page, 'lab/K', 'K')
  await page.locator('#play').click()
  await page.waitForFunction(
    () => window.museumMixStarted && Number(document.querySelector('#scrub').value) > 2,
  )
  assert.equal(await page.locator('body.no-audio').count(), 0)
  assert.ok(
    requests.every((s) => !s.endsWith('.mp4')),
    'Movie eagerly fetched before comparison',
  )
  result.sampleCount = requests.filter((s) => s.endsWith('.mp3')).length
  if (!offline) assert.ok(result.sampleCount > 0 && result.sampleCount < 10)
  await page.locator('.ref-button:visible').first().click()
  await page.waitForFunction(() => document.querySelector('#study video')?.readyState >= 2)
  result.potassium = await page
    .locator('#study video')
    .first()
    .evaluate((v) => ({ width: v.videoWidth, height: v.videoHeight, duration: v.duration }))
  await page.locator('.review-nav button').nth(1).click()
  await page.waitForSelector('.review-panel:visible')
  await page.locator('.review-panel [data-action=next]').click()
  await page.locator('.study-close').click()
  await page.locator('#language').click()
  if (offline) {
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    await page.locator('#home').click()
    await element(page, 'Mg')
    assert.ok(page.url().startsWith('file:'))
  } else {
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN')
    assert.equal(new URL(page.url()).searchParams.get('lang'), 'zh')
    await page.locator('#home').click()
    await page.waitForURL(home)
  }
}

async function staticGallery({ page, result }, web) {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith('webgl') ? null : get.call(this, kind, ...args)
    }
  })
  await page.goto(web + '?lang=invalid#lab/Ar')
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN')
  await page.waitForFunction(() => document.querySelector('.static .fallback img')?.naturalWidth > 0)
  result.measurementsOnly = []
  for (const symbol of ['Ar', 'Ru', 'Tb', 'Ir']) {
    await visit(page, 'lab/' + symbol, symbol)
    await page.locator('.ref-button:visible').first().click()
    await page.waitForSelector('#study .duo.solo')
    assert.equal(await page.locator('#study video[src], #study .listen').count(), 0)
    assert.equal(await page.locator('#study .chart.unpaired path').count(), 2)
    await page.locator('.study-close').click()
    result.measurementsOnly.push(symbol)
  }
  await visit(page, 'lab/Th', 'Th')
  await page.locator('.ref-button:visible').first().click()
  await page.waitForSelector('#study .duo.solo')
  assert.equal(await page.locator('#study .listen').count(), 0)
  await page.locator('.study-close').click()
  await visit(page, 'show/K', 'K')
  await visit(page, 'studio/C', 'C')
  await page.locator('[data-cmd=archive]').first().click()
  assert.equal(await page.locator('a[href^="https://srdata.nist.gov/"]').count(), 1)
  await page.locator('#drawer [data-cmd=close]').click()
  await visit(page, 'H', 'H')
  await page.locator('[data-cmd=plates]').click()
  await page.waitForSelector('#plates a[href="https://images-of-elements.com/hydrogen.php"]')
  await page.locator('#plates .dismiss').click()
  await visit(page, 'not-an-element', 'Bi')
  await visit(page, 'lab/invalid', 'Mg')
  await page.goto(web + '?lang=en&from=home#lab/K')
  await element(page, 'K')
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  const home = new URL('../', web).href
  await page.route(home, (r) => r.fulfill({ contentType: 'text/html', body: 'home' }))
  await page.locator('#home').click()
  await page.waitForURL(home)
}

async function interrupted({ page, result }, web) {
  await page.route('**/assets/index-*.js', (r) => r.abort(), { times: 1 })
  await page.goto(web + '?lang=zh#lab/Mg')
  await page.waitForSelector('#museum-loading.interrupted button')
  await page.route('**/*.mp3', (r) => r.abort(), { times: 1 })
  await page.locator('#museum-loading button').click()
  await page.waitForSelector('body.no-audio #sound')
  await page.locator('#sound').click()
  await page.waitForSelector('body:not(.no-audio) #sound[aria-pressed=true]')
  await page.route('**/*.mp4', (r) => r.abort())
  await page.locator('.ref-button:visible').first().click()
  await page.waitForFunction(() =>
    document.querySelector('#study .timing')?.textContent.includes('暂时无法播放'),
  )
  assert.equal(await page.locator('#study .sync:visible').count(), 0)
  result.recoveries = ['reload', 'sound retry', 'unavailable video']
}

async function audioMatrix({ page, result }) {
  // Exercise the same mixer and Vite URL imports against the source collection.
  const s = await createServer({
    configFile: false,
    cacheDir: '.work/mixer-cache',
    server: {
      ...options,
      hmr: false,
      watch: null,
    },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    await s.listen()
    const fixture = origin(s) + '/audio-harness.html'
    await page.route(fixture, (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }),
    )
    await page.goto(fixture)
    const samples = await page.evaluate(async () => {
      const audio = await import('/src/audio.js')
      const samples = []
      for (let z = 1; z <= 119; z++) {
        await audio.prepareAudio(z)
        const { left, right } = audio.acousticScene(z)
        let peak = 0
        for (let k = 0; k < left.length; k++) peak = Math.max(peak, Math.abs(left[k]), Math.abs(right[k]))
        if (!Number.isFinite(peak) || peak < 0.0005) throw Error('Invalid mix for experiment ' + z)
        samples.push(audio.samplesFor(z).length)
      }
      return samples
    })
    result.mixes = samples.length
    result.maxSamples = Math.max(...samples)
  } finally {
    await s.close()
  }
}

try {
  const server = await preview({ configFile: false, base, preview: options })
  try {
    const web = origin(server) + base
    await scenario('web', { locale: 'de-DE' }, (t) => journey(t, web + '?from=home', false))
    await scenario('static', { locale: 'zh-TW' }, (t) => staticGallery(t, web))
    await scenario('interrupted', { locale: 'fr-FR' }, (t) => interrupted(t, web))
    await scenario('offline', { locale: 'en-US', offline: true }, (t) =>
      journey(t, file + '?lang=zh&from=home', true),
    )
    await scenario('audio', {}, audioMatrix)
    report.passed = true
    console.log('All museum checks passed. Report:', out)
  } finally {
    await server.close()
  }
} finally {
  await writeFile(out, JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
