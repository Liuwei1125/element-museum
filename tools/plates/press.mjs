// Re-render the editorial artboards from live application screenshots and our own WebGL plates.
import { chromium } from 'playwright'
import { readFileSync as read, mkdirSync } from 'node:fs'
const root = process.env.PREVIEW || 'http://127.0.0.1:5398/'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-crashpad-for-testing', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const base = (path) => read(path).toString('base64')
const media = (id) => 'data:image/webp;base64,' + base('site/media/' + id + '.webp')
const logo = 'data:image/svg+xml;base64,' + base('site/mark.svg')
const frame = (name, zh) => 'press/kit/' + (zh ? 'zh/' : '') + name + '.jpg'
mkdirSync('press/kit/zh', { recursive: true })
const css = `*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 78% 42%,#2e3440 0,#171b20 34%,#0a0c0e 70%);font:23px/1.45 'Helvetica Neue',Arial,sans-serif;color:#f6f3e9;overflow:hidden;-webkit-font-smoothing:antialiased}
main{height:100vh;width:100vw;position:relative;isolation:isolate}
h1,h2{font:normal 128px/.91 'Iowan Old Style','Times New Roman',Songti SC,serif;letter-spacing:-.052em;margin:0}
p{margin:0;text-wrap:balance;color:#c8cacc}.metal{position:absolute;top:50%;right:-3.2%;width:63%;transform:translateY(-50%);filter:drop-shadow(0 24px 22px #0008)}
.eyebrow,footer,header{font:500 14px/1.3 Menlo,monospace;color:#ffcb80;text-transform:uppercase;letter-spacing:.13em}
header,footer{position:absolute;display:flex;align-items:center;justify-content:space-between;left:5.6%;right:5.6%;top:6%;z-index:4}
header span{display:flex;gap:14px;align-items:center}header img{width:35px}
footer{top:auto;bottom:6%;color:#c4c4c4;font-size:13px}
.txt{position:absolute;top:50%;left:5.6%;transform:translateY(-50%);z-index:3}.txt p{margin-top:29px;max-width:475px}
.circle{position:absolute;top:50%;left:71%;border-radius:50%;width:87vh;aspect-ratio:1;transform:translate(-50%,-50%);outline:1px solid #ffcc7833;background:repeating-conic-gradient(#ffdc9863 0deg .17deg,transparent .18deg 3deg);mask-image:radial-gradient(closest-side,transparent 97%,black 98%)}
small{font-size:14px;font-family:Menlo,monospace;letter-spacing:1px}.note{color:#ffcb80}.zh h1{line-height:1.1;letter-spacing:.018em;font-size:110px}.zh h2{letter-spacing:.01em!important;line-height:1.16!important}
.strip{position:absolute;right:5.6%;left:5.6%;top:24%;display:grid;gap:14px;grid-template-columns:repeat(3,1fr)}
figure{margin:0}figure img{width:100%;height:387px;border-radius:4px;object-fit:cover}
figcaption{margin-top:8px;font:28px 'Iowan Old Style','Times New Roman',Songti SC,serif}
h2{font-size:68px;line-height:1.05}
.wide{position:absolute;left:5.6%;top:11.7%}
.screen{width:72%;height:auto;position:absolute;top:19%;left:36%;border:1px solid #ffffff38;border-radius:13px;box-shadow:0 26px 46px #0009}
.left{width:30%;top:48%}.left p{font-size:21px;max-width:320px;margin-top:30px}.left h2{font-size:63px}
.solo{position:absolute;height:100%;width:63%;object-fit:cover;right:0;mask-image:linear-gradient(90deg,transparent,black 30%)}
.portrait h1{font-size:131px;line-height:1}.portrait .txt{top:18%}.portrait .metal{width:112%;top:61%;right:-5%}.portrait p{font-size:32px;max-width:850px}
.six{background:linear-gradient(110deg,#101614 48%,#37352b)}
.overview{width:93%;display:grid;grid-template-columns:repeat(3,1fr);position:absolute;top:19%;left:3.5%;gap:0}
.shelf{text-align:center;font:15px Menlo;color:#ccc}.shelf img{height:217px;display:block;margin:auto;max-width:100%;object-fit:contain}
`
const page = await b.newPage()
const art = async (name, w, h, body, zh) => {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(
    `<meta charset="utf-8"><style>${css}</style><body class="${zh ? 'zh' : ''}">${body}</body>`,
  )
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  await page.screenshot({ path: name, quality: 94 })
}
try {
  for (const zh of [false, true]) {
    const t = (a, b) => (zh ? b : a)
    const nav = (sub, i = '') => `<header><span><img src="${logo}">${sub}</span><small>${i}</small></header>`
    const footer = (desc) =>
      `<footer><span>${desc}</span><span>${t('3D SIMULATION', '三维模拟')}</span></footer>`
    const brand = t('Element Museum', '元素博物馆')
    const name = t('Element<br>Museum', '元素<br>博物馆')
    const cover = `<main>${nav(t('Interactive periodic table', '交互式三维元素周期表'))}<div class="circle"></div><img class="metal" src="${media('bi')}"><div class="txt"><h1>${name}</h1><p>${t('118 elements. One virtual museum.', '118 种元素，一座数字博物馆。')}</p></div>${footer(t('83   /   Bi     ·     Bismuth', '83   /   Bi     ·     铋'))}</main>`
    await art('press/kit/' + (zh ? 'zh' : 'github') + '.jpg', 1280, 640, cover, zh)
    await art(frame('01-museum', zh), 1270, 760, cover, zh)
    await art(
      frame('poster', zh),
      1080,
      1350,
      `<main class="portrait">${nav(t('Interactive periodic table', '交互式三维元素周期表'))}<img class="metal" src="${media('bi')}"><div class="txt"><h1>${brand}</h1><p>${t('All 118 elements in your browser.', '在浏览器里，探索全部 118 种元素。')}</p></div>${footer('LIUWEI1125.GITHUB.IO/ELEMENT-MUSEUM/')}</main>`,
      zh,
    )
    const lab = [
      ['iron', 'Fe', 'Copper on iron', '铁片析铜'],
      ['silver', 'Ag', 'Silver tree', '银树'],
      ['potassium', 'K', 'Potassium on water', '钾遇水'],
    ]
    await art(
      frame('03-reactions', zh),
      1270,
      760,
      `<main>${nav(brand, '03 / 06')}<div class="wide"><h2>${t('A closer look at chemistry', '近看化学反应')}</h2></div><div class="strip" style="top:27%">${lab.map(([f, sy, a, b]) => `<figure><img src="${media(f)}"><figcaption><small class="note">${sy}　</small>${t(a, b)}</figcaption></figure>`).join('')}</div>${footer(t('Macro studies', '微距观察'))}</main>`,
      zh,
    )
    await art(
      frame('04-splash', zh),
      1270,
      760,
      `<main style="background:#111417"><img class="solo" src="${media('splash')}">${nav(brand, '04 / 06')}<div class="txt left" style="width:41%"><h2>${t('Pause a splash<br>in midair.', '把水花<br>停在半空。')}</h2><p>${t('Move the timeline. Turn the camera. Follow a droplet back to the water.', '回拖时间轴，转动视角。跟着一颗水滴，回到它落下的地方。')}</p></div>${footer(t('19 / K    POTASSIUM', '19 / K    钾'))}</main>`,
      zh,
    )
    await art(
      frame('06-gallery', zh),
      1270,
      760,
      `<main class="six">${nav(brand, '06 / 06')}<div class="overview">${[
        ['au', '79   Au'],
        ['s', '16   S'],
        ['cu', '29   Cu'],
        ['ag', '47   Ag'],
        ['c', '06   C'],
        ['ne', '10   Ne'],
      ]
        .map(([f, z]) => `<div class="shelf"><img src="${media(f)}"><span>${z}</span></div>`)
        .join('')}</div>${footer(t('Metals, crystals and light', '金属、晶体与辉光'))}</main>`,
      zh,
    )
    if (process.argv.includes('--art-only')) continue
    const p = await b.newPage({ viewport: { width: 1360, height: 904 }, reducedMotion: 'reduce' })
    p.on('pageerror', (e) => console.error(e))
    for (const [route, file, heading, body, n] of [
      [
        'Bi',
        '02-collection',
        t('Start with<br>a crystal.', '从一块铋晶<br>开始。'),
        t(
          'Drag to rotate. Change the light and watch the colors travel across the terraces.',
          '拖动旋转，改变光照方向，看虹彩沿着晶阶流动。',
        ),
        '02',
      ],
      [
        'studio/C',
        '05-studio',
        t('Keep a<br>photograph.', '拍下眼前的<br>这一面。'),
        t(
          'Choose the light, set the focus and take a portrait of your specimen.',
          '选择布光，找准焦点，为标本拍一张肖像。',
        ),
        '05',
      ],
    ]) {
      await p.goto(root + 'museum/?lang=' + t('en', 'zh') + '&from=home#' + route)
      await p.waitForSelector(route === 'Bi' ? '#scene' : '#studio[open]')
      await p.waitForTimeout(1500)
      const screen = await p.screenshot({ type: 'jpeg', quality: 96 })
      await art(
        frame(file, zh),
        1270,
        760,
        `<main>${nav(brand, n + ' / 06')}<div class="txt left"><h2>${heading}</h2><p>${body}</p></div><img class="screen" style="width:63%;top:15%;left:35.5%" src="data:image/jpeg;base64,${screen.toString('base64')}">${footer(t('Made with Three.js', '使用 Three.js 渲染'))}</main>`,
        zh,
      )
    }
    await p.close()
  }
  await page.setViewportSize({ width: 240, height: 240 })
  await page.setContent(
    `<body style="background:#0c0e10;margin:0;display:grid;place-items:center"><img width="166" src="${logo}"></body>`,
  )
  await page.screenshot({ path: 'press/kit/logo.png' })
} finally {
  await b.close()
}
