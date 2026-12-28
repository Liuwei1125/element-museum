// Check the exact generated Pages tree. Set PREVIEW to repeat against a live site.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const server = process.env.PREVIEW
  ? null
  : await preview({ configFile: false, build: { outDir: 'publish' }, preview: { host: '127.0.0.1', port: 0 } })
const base = process.env.PREVIEW || 'http://127.0.0.1:' + server.httpServer.address().port + '/'
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
const engine = executablePath
  ? { executablePath }
  : existsSync(chromium.executablePath())
    ? { channel: 'chromium' }
    : { channel: 'chrome' }
const browser = await chromium.launch({
  ...engine,
  args: [
    '--ignore-gpu-blocklist',
    '--mute-audio',
    ...(process.platform === 'darwin' ? ['--disable-crashpad-for-testing'] : ['--use-angle=swiftshader']),
    '--enable-unsafe-swiftshader',
  ],
})
const errors = [],
  report = {}
mkdirSync('.work', { recursive: true })
try {
  for (const width of [1440, 390, 320]) {
    const mobile = width < 500
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 960 },
      locale: mobile ? 'zh-CN' : 'en-US',
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
    })
    const hit = (s) => (mobile ? page.tap(s) : page.click(s))
    const requests = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url() + ' ' + r.status())
    })
    page.on('request', (r) => {
      requests.push(r.url())
      if (r.method() !== 'GET') errors.push(r.method() + ' ' + r.url())
    })
    console.log('Visiting', base, 'in Chrome', browser.version(), width)
    page.on('requestfailed', (r) => console.warn(r.url().slice(0, 140), r.failure()?.errorText))
    await page.goto(base, { waitUntil: 'commit' })
    if (mobile) await page.waitForURL('**/zh/')
    await page.waitForSelector('#mineral')
    await page.evaluate(() => document.querySelector('#mineral').decode())
    assert.equal(await page.locator('html').getAttribute('lang'), mobile ? 'zh-CN' : 'en')
    const dimensions = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      bytes: [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ].reduce((n, r) => n + r.encodedBodySize, 0),
    }))
    report[width] = dimensions
    console.log(width, dimensions)
    assert(dimensions.overflow <= 1)
    assert(dimensions.bytes < 3000000)
    assert(!requests.some((x) => x.endsWith('.mp4') || x.includes('/museum/assets/')))
    await hit('#next')
    await page.waitForFunction(() => document.querySelector('.tile strong').textContent === 'Au')
    assert.match(await page.locator('.actions .enter').getAttribute('href'), /element\/gold\//)
    await hit('.toggle')
    assert.equal(await page.locator('.card:visible').count(), 8)
    await hit('#respond')
    await page.fill('[name=exhibit]', 'Au')
    await page.selectOption('[name=outcome]', 'success')
    const [download] = await Promise.all([page.waitForEvent('download'), hit('#response button')])
    const record = JSON.parse(readFileSync(await download.path(), 'utf8'))
    assert.equal(record.exhibit, 'Au')
    assert.equal(record.outcome, 'success')
    await hit('#notes .close')
    await hit('.filmopen')
    assert(await page.locator('video').evaluate((v) => v.paused))
    if (width !== 320) {
      await page.locator('video').evaluate(async (v) => {
        v.textTracks[0].mode = 'hidden'
        await v.play()
      })
      await page.waitForFunction(() => {
        const v = document.querySelector('video')
        return v.currentTime > 0 && v.videoWidth === 1920 && v.textTracks[0].cues?.length === 7
      })
    }
    await hit('#film .close')
    await page.waitForFunction(() => document.querySelector('video').paused)
    if (mobile) await hit('header .search')
    else await page.keyboard.press('/')
    assert.equal(await page.locator('#results a:visible').count(), 118)
    await page.fill('#query', '118')
    assert.equal(await page.locator('#results a:visible strong').innerText(), 'Og')
    await page.fill('#query', '金')
    if (width !== 320) {
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => document.querySelector('#intro h1 span')?.textContent === 'Au')
      assert.equal(await page.locator('#board .cell').count(), 118)
      await hit('#theme')
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light')
      await hit('#home')
      await page.waitForSelector('.lang')
    } else await hit('#find .close')
    await hit('.lang')
    await page.waitForSelector(mobile ? 'html[lang="en"] .lang' : 'html[lang="zh-CN"] .lang')
    await page.close()
  }
  for (const [route, sym] of [
    ['zh/experiment/copper-on-iron/', 'Fe'],
    ['experiment/burning-magnesium/', 'Mg'],
    ['zh/experiment/potassium-water/', 'K'],
  ]) {
    const p = await browser.newPage({ viewport: { width: 1400, height: 940 }, reducedMotion: 'reduce' })
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(base + route, { waitUntil: 'commit' })
    await p.waitForFunction((s) => document.querySelector('#intro h1 span')?.textContent === s, sym)
    assert.equal(await p.locator('html').getAttribute('lang'), route.startsWith('zh') ? 'zh-CN' : 'en')
    if (sym === 'Fe') assert.match(p.url(), /CuSO4$/i)
    await p.click('#speed')
    assert.equal(await p.locator('#speed').innerText(), '0.5×')
    await p.click('#play')
    await p.waitForFunction(() => Number(document.querySelector('#scrub').value) > 2)
    console.log(sym, p.url())
    await p.close()
  }
  assert.deepEqual(errors, [])
  writeFileSync('.work/home-test.json', JSON.stringify(report, null, 2))
} finally {
  await browser.close()
  await server?.close()
}
