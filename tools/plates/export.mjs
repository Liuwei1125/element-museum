import { chromium } from 'playwright'
import { writeFileSync as save } from 'node:fs'
const b = await chromium.launch({
  channel: process.env.CHROME || 'chrome',
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-crashpad-for-testing'],
})
const base = process.env.BASE || 'http://127.0.0.1:5482'
const probe = process.argv.includes('--probe')
const shots = probe
  ? {
      a: [83],
      b: [83, -0.24, -0.12, 0.075, 1.04, 0.39],
      c: [83, 0.31, 0.22, -0.12, 1.1, -0.7],
      d: [83, -0.08, 0.09, 0.04, 1.13, -0.48],
      e: [79],
      f: [16],
      g: [6],
      h: [29],
      i: [47],
      j: [80],
      k: [10],
      l: [53],
    }
  : {
      bi: [83, 0.12, -0.32, -0.08, 1.115, 0.35, 0.15],
      au: [79, 0, -0.23, 0.18, 1.03, -0.4],
      s: [16, 0.124, -0.08, 0, 1.05],
      c: [6, 0.28, 0.57, -0.18, 1.02, 0.4],
      ne: [10],
      cu: [29, 0.07, 0, 0.1, 1.35],
      ag: [47, 0.3, 0.1, -0.26, 1.08],
    }
const lab = {
  potassium: [19, 0.369, 0.23],
  splash: [19, 0.5, 0.86],
  silver: [47, 0.8, 0.31],
  iron: [119, 0.936, 0.65],
  tin: [50, 0.61, 0.57],
  magnesium: [12, 0.19, 0.41],
  golden: [82, 0.74, 0.52],
  antimony: [51, 0.405, 0.5],
}
try {
  for (const [kind, shotsForPage] of [
    ['models', shots],
    ['lab', lab],
  ]) {
    const viewport = probe
      ? { width: 480, height: 400 }
      : kind === 'models'
        ? { width: 1512, height: 1280 }
        : { width: 1160, height: 924 }
    const p = await b.newPage({ viewport })
    p.on('pageerror', (e) => console.error(e))
    p.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 144)))
    await p.goto(base + '/tools/plates/' + kind + '.html')
    await p.waitForFunction(() => window.renderPlate || window.still)
    for (const [name, params] of Object.entries(shotsForPage)) {
      const data = await p.evaluate(
        (args) => (window.renderPlate ? window.renderPlate(args) : window.still(...args, 'webp')),
        params,
      )
      save((probe ? '.work/plates/' : 'site/media/') + name + '.webp', Buffer.from(data, 'base64'))
      console.log('Rendered', name)
    }
    await p.close()
  }
} finally {
  await b.close()
}
