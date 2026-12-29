import {
  readFileSync,
  constants,
  writeFileSync,
  mkdirSync,
  copyFileSync as copy,
  existsSync,
  cpSync,
  rmSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { elements } from '../src/data/elements-records.ts'
import { catalog, tint } from '../src/micro/emission152.js'
import { labs, specimens } from '../site/catalog.mjs'
const github = 'https://github.com/Liuwei1125/element-museum'
const origin = (process.env.SITE_URL || 'https://liuwei1125.github.io/element-museum/').replace(/\/?$/, '/')
const version = JSON.parse(readFileSync('package.json')).version
const release = github + '/releases/latest'
const out = 'publish'
const write = (file, content) => {
  mkdirSync(dirname(join(out, file)), { recursive: true })
  writeFileSync(join(out, file), content)
}
const arrow =
  '<svg width="20" height="20" viewBox="0 0 24 24" class="arr" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const search =
  '<svg aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></svg>'
const count = (x) => String(x).padStart(2, '0')
const url = (name) => name.toLowerCase()
const file = (folder) => folder + 'index.html'
const langdir = (ch) => (ch ? 'zh/' : '')
const specLink = (e, ch) => langdir(ch) + 'element/' + url(e.english) + '/'
const expLink = (l, ch) => langdir(ch) + 'experiment/' + l[6] + '/'
function meta(title, descr, path, image, ch) {
  const lang = ch ? 'zh-CN' : 'en'
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title}</title>
<meta name="theme-color" content="#0c0e10"><meta name="description" content="${descr}">
<meta property="og:site_name" content="Element Museum"><meta property="og:title" content="${title}"><meta property="og:type" content="website">
<meta property="og:description" content="${descr}"><meta property="og:image" content="${origin + image}"><meta property="og:url" content="${origin + path}"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${origin + path}"><link rel="alternate" hreflang="en" href="${origin + path.replace(/^zh\//, '')}"><link rel="alternate" hreflang="zh-CN" href="${origin}zh/${path.replace(/^zh\//, '')}">`
}
const dial = `<svg class="scale" viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="282" stroke="currentColor" stroke-opacity=".18" fill="none"/>${Array.from({ length: 180 }, (_, i) => `<path transform="rotate(${i * 2} 300 300)" d="M300 18v${i % 15 === 0 ? 14 : i % 5 === 0 ? 8 : 3}" stroke="currentColor" opacity="${i % 15 === 0 ? 0.62 : 0.32}"/>`).join('')}</svg>`
function home(ch) {
  const t = (a, b) => (ch ? b : a),
    lang = t('en', 'zh'),
    p = ch ? '../' : './',
    here = langdir(ch)
  const title = t('Element Museum — An interactive 3D periodic table', '元素博物馆 · 交互式三维元素周期表')
  const desc = t(
    'Explore 118 elements in a virtual museum. Turn a bismuth crystal, grow silver on copper and photograph your own specimens.',
    '走进 118 种元素的世界。转动铋晶，观察铜丝上生长的银树，拍下你眼中的标本。',
  )
  const entry = p + 'museum/?from=home&amp;lang=' + lang
  const brand = `<a class="brand" href="#top"><img src="${p}mark.svg" width="32" height="32" alt="">${t('Element Museum', '元素博物馆')}</a>`
  const lens = `<button class="icon search" aria-label="${t('Find an element', '搜索元素')}">${search}</button>`
  const name = t('Element<br><span>Museum</span>', '元素<br>博物馆')
  const cover = 'media/bi.webp'
  const pictures = specimens.map(([sym, en, zh, form, cn]) => {
    const e = elements.find((x) => x.symbol === sym)
    return {
      n: e.z,
      sy: sym,
      title: t(en, zh),
      desc: t(form, cn),
      file: p + 'media/' + sym.toLowerCase() + '.webp',
      href: p + specLink(e, ch),
    }
  })
  const first = pictures[0]
  const card = (l, i) =>
    `<a class="card ${l[1]}" href="${p + expLink(l, ch)}"><div class="crop"><img src="${p}media/${l[1]}.webp" width="1160" height="924" loading="lazy" alt=""><span class="index">${l[0].split('/')[0]}</span><span class="go">${arrow}</span></div><h3>${t(l[2], l[3])}</h3><p>${t(l[4], l[5])}</p></a>`
  const stop = ([route, symbol, name, label, question], spectral = false, crystal = false) => {
    const version =
      crystal === 'induction'
        ? 'linked157'
        : crystal === 'thermal'
          ? 'linked156'
          : crystal === 'charge'
            ? 'linked155'
            : crystal === 'transport'
              ? 'linked154'
              : crystal
                ? 'linked153'
                : spectral
                  ? 'linked152'
                  : 'linked151'
    const source = `press/${version}/${lang}/${name}.jpg`
    const dest = `media/${version}-${lang}-${name}.jpg`
    const hasImage = existsSync(source)
    if (hasImage) copy(source, join(out, dest), constants.COPYFILE_FICLONE)
    const cfg = spectral && catalog[route]
    const visual = hasImage
      ? `<img src="${p + dest}" width="1920" height="1128" loading="lazy" decoding="async" fetchpriority="low" alt="">`
      : `<span class="tile"><small>${cfg ? cfg.z : route}</small><strong>${symbol}</strong></span>`
    // Each strip uses the same 380–740 nm interval. Bands use a diffuse marker.
    let strip = ''
    if (cfg) {
      const line = cfg.data[cfg.main]
      const marks = cfg.data
        .filter((l) => l.nm >= 380 && l.nm <= 740)
        .map(
          (l) =>
            `<i class="${l.band ? 'band' : 'line'}" style="left:${((l.nm - 380) / 3.6).toFixed(3)}%;color:${tint(l.nm)}"></i>`,
        )
        .join('')
      strip = `<span class="emission-strip" aria-hidden="true">${marks}</span>`
      label += `<em>≈ ${line.nm.toFixed(1)} nm</em>`
    }
    return `<a class="linked-stop" href="${entry}#micro/${spectral ? 'spectra' : 'reaction'}/${route}"><span class="linked-view" aria-hidden="true">${visual}${strip}</span>
<span class="linked-title"><span>${symbol}</span><b>${label}</b>${arrow}</span><small>${question}</small></a>`
  }
  const induction = [
    [
      60,
      'Nd',
      'brake',
      t('The copper brake', '钕磁铁慢落铜管'),
      t('Flip the poles. The current reverses. What about the force?', '翻转磁极，环流反向了。制动力呢？'),
    ],
    [
      13,
      'Al',
      'jump',
      t('The jumping ring', '汤姆孙跳环'),
      t('Cut the ring. Can a changing flux still induce an emf?', '给铝环留一道缺口，还有感应电动势吗？'),
    ],
  ]
    .map((row) => stop(row, false, 'induction'))
    .join('')
  const thermal = [
    [
      52,
      'Te',
      'generator',
      t('Power from heat', '碲化铋温差发电'),
      t(
        'Which load delivers the most power? Watch the wheel and trace the curve.',
        '从短路到开路，哪一刻负载功率最大？对照风轮转速和功率曲线。',
      ),
    ],
    [
      75,
      'Re',
      'thermocouple',
      t('A voltage thermometer', '钨铼热电偶'),
      t(
        'Move the reference point along the wires. What changes if both wires use the same alloy?',
        '沿导线移动参考点，观察毫伏表。两根线换成同一种合金，读数还在吗？',
      ),
    ],
  ]
    .map((row) => stop(row, false, 'thermal'))
    .join('')
  const charge = [
    [
      49,
      'In',
      'drift',
      t('Through the mist', '透明导电膜'),
      t(
        'Reverse the bias. The electron drift flips. Does the window clear?',
        '对调电极，电子的漂移方向反转。雾气仍然会散去吗？',
      ),
    ],
    [
      34,
      'Se',
      'selenium',
      t('A pulse of light', '硒的光电导'),
      t(
        'Follow an electron and a hole from one flash. Why do their currents add?',
        '追踪同一次吸光产生的电子与空穴。为什么分开漂移却贡献同向电流？',
      ),
    ],
    [
      73,
      'Ta',
      'discharge',
      t('A field in the dark', '钽电容的余光'),
      t(
        'Open the switch and find the stored energy. Watch which arrow flips as the lamp lights.',
        '断开回路，找到能量储存的位置。灯泡亮起时，哪支箭头掉转了方向？',
      ),
    ],
  ]
    .map((row) => stop(row, false, 'charge'))
    .join('')
  const transport = [
    [
      35,
      'Br₂',
      'bromine',
      t('Vapour in motion', '溴蒸气扩散'),
      t(
        'Reverse the gradient, then try equal concentrations. Does exchange stop?',
        '反转梯度，再把两边调成一样浓。分子还会穿过中面吗？',
      ),
    ],
    [
      46,
      'Pd',
      'octahedron',
      t('Hydrogen inside palladium', '钯吸氢'),
      t(
        'Follow one hydrogen atom from the surface into a cage of six Pd atoms. Watch the laser spot move.',
        '跟随氢原子进入六个钯原子围成的间隙，同时留意反射光斑。',
      ),
    ],
  ]
    .map((row) => stop(row, false, 'transport'))
    .join('')
  const crystals = [
    [
      7,
      'H₂O',
      'ice',
      t('Ice from a seed', '从一颗晶种到一片冰'),
      t(
        'Tap supercooled water to place a seed. Why does the temperature rise?',
        '在过冷的水中放入晶种。开始结冰时，水温为什么反而升高？',
      ),
    ],
    [
      14,
      'Si',
      'silicon',
      t('Silicon growth', '直拉硅单晶'),
      t(
        'Trace a silicon atom from the melt to a tetrahedral neighbourhood.',
        '追踪一个硅原子，看它如何从熔体进入四面体结构。',
      ),
    ],
    [
      31,
      'Ga',
      'gallium',
      t('A melting spoon', '消失的镓匙'),
      t(
        'Watch the spoon melt, then cool a separate droplet with three seeds.',
        '先看金属匙熔化，再给独立的液滴放入三颗晶种。',
      ),
    ],
  ]
    .map((row) => stop(row, false, true))
    .join('')
  const lightCards = [
    [
      'he',
      'He',
      'helium',
      t('Helium', '氦放电'),
      t(
        'Start on yellow, then pick blue. Which photon carries more energy?',
        '从氦的黄线切到蓝线。哪一种光子的能量更高？',
      ),
    ],
    [
      'li',
      'Li',
      'lithium',
      t('Lithium', '锂焰'),
      t(
        'Narrow the instrument bandwidth until the red line splits in two.',
        '逐渐调小仪器带宽。红焰里那条细线，何时分成了两条？',
      ),
    ],
    [
      'b',
      'B',
      'boron',
      t('Boron', '硼焰'),
      t(
        'Compare a green BO₂ band with a sharp atomic line. What fills the band?',
        '把 BO₂ 的绿色分子带和原子线并排看。光带里藏着什么？',
      ),
    ],
  ]
    .map((row) => stop(row, true))
    .join('')
  const otherSources = ['mix', 'h', 'ne', 'na', 'k', 'rb', 'cs', 'ca', 'cu']
    .map((key) => {
      const { title, symbol } = catalog[key]
      return `<a href="${entry}#micro/spectra/${key}"><span>${key === 'mix' ? t('Mix', '混合') : symbol}</span>${t(title[1], title[0])}</a>`
    })
    .join('')
  const linked = [
    [
      1,
      'H',
      'hydrogen',
      t('Hydrogen balloon', '氢气球爆燃'),
      t(
        'Rewind the flash. Where do the four marked hydrogen nuclei end up?',
        '倒回闪光前，追踪四个标记的氢核。它们最后去了哪里？',
      ),
    ],
    [
      39,
      'Y',
      'pinning',
      t('Flux pinning', '超导磁悬浮'),
      t(
        'Nudge the magnet. What holds the vortices in place inside the ceramic?',
        '轻推磁体。陶瓷内部，是什么限制了磁通涡旋的移动？',
      ),
    ],
    [
      48,
      'Cd',
      'dots',
      t('Quantum dots', '量子点彩虹'),
      t(
        'Five vials, one material. Which dot size gives the reddest glow?',
        '五瓶样品，同一种材料。哪种尺寸的量子点发出的光最红？',
      ),
    ],
  ]
    .map((row) => stop(row))
    .join('')
  const moreLinked = [
    [26, 'Fe', t('Burning steel wool', '铁丝绒的星火')],
    [44, 'Ru', t('Chemical waves', '钌催化化学波')],
    [53, 'I', t('Iodine vapour', '碘的紫色旅程')],
    [79, 'Au', t('Colloidal gold', '金溶胶变色')],
    [12, 'Mg', t('Burning magnesium', '镁带燃烧')],
    [19, 'K', t('Potassium on water', '钾遇水')],
  ]
    .map(([z, symbol, label]) => `<a href="${entry}#micro/reaction/${z}"><span>${symbol}</span>${label}</a>`)
    .join('')
  const web = `${meta(title, desc, here, 'social' + (ch ? '-zh' : '') + '.jpg', ch)}
<link rel="icon" href="${p}mark.svg"><link rel="stylesheet" href="${p}style.css">
<link rel="preload" href="${p + cover}" as="image" fetchpriority="high">
<script>try{const s=new URLSearchParams(location.search).get('lang');const choose=s||localStorage.getItem('element-museum-lang')||navigator.language;if(s)localStorage.setItem('element-museum-lang',s==='zh'?'zh-CN':'en');if(${!ch}&&/^zh/i.test(choose)&&s!=='en')location.replace('./zh/'+location.hash)}catch{}</script>
</head><body id="top"><a class="skip" href="#collection">${t('Skip to collection', '到馆藏')}</a>
<header><div class="wrap bar">${brand}
<nav><a href="#collection">${t('Collection', '馆藏')}</a><a href="#experiments">${t('Experiments', '实验')}</a><a href="#atomic">${t('Atomic world', '微观世界')}</a><a href="#visit">${t('About', '关于')}</a></nav>
<div class="menu">${lens}<a lang="${t('zh-CN', 'en')}" class="lang" href="${t('./zh/?lang=zh', '../?lang=en')}">${t('中文', 'EN')}</a>
<a class="git" href="${github}">GitHub ${arrow}</a></div></div></header>
<main>
<section class="wrap hero" id="collection">
<div class="intro"><div class="tag">${t('Interactive periodic table', '交互式三维元素周期表')}</div><h1>${name}</h1>
<p>${t('Explore all 118 elements in 3D. Turn a crystal in the light, grow silver on copper, and step inside a chemical reaction.', '转动晶体，看光沿着棱角游走。亲手让银枝在铜丝上生长，探索 118 种元素背后的故事。')}</p>
<div class="actions"><a class="enter" href="${entry}#Bi">${t('Enter museum', '进入博物馆')} ${arrow}</a>
<button class="filmopen"><span class="play"></span>${t('Watch film', '观看短片')}</button></div></div>
<div class="exhibit"><div class="unit">${dial}<a id="piece" href="${first.href}" aria-label="${first.title}"><img id="mineral" src="${p + cover}" width="1512" height="1280" fetchpriority="high" alt="${first.desc}"></a>
<i class="tick t1"></i><i class="tick t2"></i>
</div>
<div class="plaque"><button id="prev" class="circle" aria-label="${t('Previous specimen', '上一件')}">${arrow}</button>
<a id="caption" href="${first.href}" aria-live="polite"><span class="tile"><small class="number">83</small><strong>Bi</strong></span><span><b>${first.title}</b><small class="cut">${first.desc}</small></span></a>
<button id="next" class="circle" aria-label="${t('Next specimen', '下一件')}">${arrow}</button></div></div>
</section>
<section class="labs wrap" id="experiments">
<div class="row"><div><div class="tag">${t('Inside the laboratory', '实验剧场')}</div><h2>${t('Experiments in focus', '微距精选')}</h2></div><a class="more" href="${entry}#lab/Ag">${t('Explore all 119', '浏览 119 项演示')} ${arrow}</a></div>
<div class="grid">${labs.slice(0, 4).map(card).join('')}</div>
<div class="grid" id="other" hidden>${labs.slice(4).map(card).join('')}</div>
<button class="toggle" aria-expanded="false" aria-controls="other" data-less="${t('Show fewer', '收起')}" data-more="${t('Four more experiments', '再看四项实验')}"><span>${t('Four more experiments', '再看四项实验')}</span> <i></i></button>
</section>
<section class="feature atomic" id="atomic"><div class="wrap atomic-inner">
<div><div class="tag">${t('Atomic world', '微观世界')}</div><h2>${t('Where is the electron?', '电子在哪里？')}</h2>
<p>${t('Take one measurement of a hydrogen atom. Now repeat it thousands of times. Watch two lobes emerge, separated by a plane where the electron density vanishes.', '在氢原子里测一次电子的位置，再对同样的状态重复采样数千次。两瓣云逐渐显现，中间却始终隔着一片密度为零的平面。')}</p>
<a class="enter" href="${entry}#micro/cloud">${t('Explore the electron cloud', '走进电子云')} ${arrow}</a>
<div class="bottom"><a class="more" href="${entry}#micro/protons">${t('Proton relay', '质子接力')} ${arrow}</a><a class="more" href="${entry}#micro/reaction/119">${t('Copper on iron', '铁片析铜')} ${arrow}</a><a class="more" href="${entry}#micro/spectra/ne">${t('Neon lines', '氖的谱线')} ${arrow}</a></div></div>
<a class="orbital" href="${entry}#micro/cloud"><img src="${p}media/hydrogen-cloud.jpg" width="1407" height="1236" loading="lazy" alt="${t('Blue and amber lobes of the hydrogen 2p orbital', '氢原子 2p 轨道的两瓣电子云')}">
<small>H　2p<sub>z</sub>　 /　${t('Color shows wavefunction sign', '颜色区分波函数正负')}</small></a>
</div>
<div class="wrap linked-lab" id="induction">
<div class="tag">${t('36 linked experiments · Electromagnetic induction', '36 组宏微联动 · 电磁感应')}</div>
<h3>${t('One magnet slows. One ring flies.', '一枚磁铁慢落，一只铝环跃起')}</h3>
<p>${t('Stop at a single copper loop. Follow an electron as the magnet passes. Then slow down the first cycle of a jumping ring and catch the instant when force and motion point opposite ways.', '选定一圈铜管，跟着一颗电子看磁铁穿过。再慢放跳环的第一个周期，找出磁力朝下、铝环仍在上升的瞬间。')}</p>
<div class="linked-primary">${induction}</div></div>
<div class="wrap linked-lab" id="thermal">
<div class="tag">${t('Thermoelectricity', '热电效应')}</div>
<h3>${t('Can a temperature difference turn a wheel?', '一冷一热，风轮为什么会转？')}</h3>
<p>${t('Follow an electron and a hole towards the cold side. Swap the plates and watch the current reverse. Then try measuring temperature with two alloy wires.', '沿着两条半导体腿，追踪电子与空穴。交换冷热端，看电流反向，再试试用两根合金丝读出温差。')}</p>
<div class="linked-primary">${thermal}</div></div>
<div class="wrap linked-lab" id="charge">
<div class="tag">${t('Charge transport', '电荷输运')}</div>
<h3>${t('Which way does a current flow?', '电子向左，电流向哪边？')}</h3>
<p>${t('Pick a carrier. Pin its circuit’s current curve, then reverse the bias or change the light. Compare both runs at the same instant.', '选一颗载流子，锁定电流曲线。反接偏压或调暗光源，在同一时刻对照两次实验。')}</p>
<div class="linked-primary">${charge}</div></div>
<div class="wrap linked-lab" id="transport">
<div class="tag">${t('Diffusion and sorption', '扩散与吸附')}</div>
<h3>${t('How can random steps lead in one direction?', '分子随机走，为什么扩散有方向？')}</h3>
<p>${t('Trace one of 400 molecules. Count crossings in both directions, then compare the difference with the prediction from Fick’s law.', '从 400 个分子里选一颗追踪。数一数穿过中面的分子，再把两个方向的差值与菲克模型的预期对照。')}</p>
<div class="linked-primary">${transport}</div></div>
<div class="wrap linked-lab" id="crystals">
<div class="tag">${t('Crystal growth and phase changes', '晶体生长与相变')}</div>
<h3>${t('Where does a crystal begin?', '晶体从哪里开始生长？')}</h3>
<p>${t('Set the bath temperature. Watch a crystal grow, then hold the sample at one temperature to follow a single particle.', '调节热浴温度，观察固液界面移动。定住温度和固相比例，再追踪一个粒子的运动。')}</p>
<div class="linked-primary">${crystals}</div></div>
<div class="wrap linked-lab" id="emission">
<div class="tag">${t('Emission spectra · 12 light sources', '发射光谱 · 12 种光源')}</div>
<h3>${t('Why do elements glow in different colours?', '不同元素为什么发出不同颜色的光？')}</h3>
<p>${t('Follow a photon back to the transition that produced it. Compare 62 lines from 10 neutral atomic species and 8 molecular band reference positions.', '选中一条谱线，回看发出光子时的能级变化。对照 10 种中性原子的 62 条谱线和 8 个分子带参考位置。')}</p>
<div class="linked-primary">${lightCards}</div>
<div class="linked-more">${otherSources}</div>
</div>
<div class="wrap linked-lab" id="linked">
<h3 class="tag">${t('More experiments · Two scales', '更多实验 · 两种尺度')}</h3>
<p>${t('Drag one timeline to watch the experiment and its microscopic model side by side.', '拖动同一条时间轴，并排看实验现象和对应的微观模型。')}</p>
<div class="linked-primary">${linked}</div>
<div class="linked-more">${moreLinked}</div>
</div></section>
<section class="feature" id="visit"><div class="wrap feature-inner"><div class="photo"><img src="${p}media/c.webp" alt="${t('Rendered brilliant-cut diamond', '三维渲染的明亮式切割钻石')}" width="1512" height="1280" loading="lazy"></div><div>
<div class="tag">${t('The photography studio', '科学摄影室')}</div>
<h2>${t('Find your angle', '从你的角度看')}</h2>
<p>${t('Move the light. Set the focus on a single facet. Take your own photograph of a virtual specimen, right in the browser.', '移动光源，对焦到一块微小的刻面。打开摄影台，拍下属于你的三维标本照片。')}</p>
<a href="${entry}#studio/C" class="more">${t('Open the studio', '打开摄影台')} ${arrow}</a></div></div></section>
<section class="wrap notes"><div><h2>${t('Explore the collection', '参观指南')}</h2><div class="bottom"><button class="more search">${search} ${t('Find an element', '查找元素')}</button><a class="more" href="${entry}#hall">${t('Visit the rotunda', '漫游圆厅')} ${arrow}</a></div></div>
<div><p>${t('These are interactive 3D interpretations. Selected exhibits include reference photos and recordings. Where no visible sample exists, we show instruments or research evidence.', '展品均为三维模拟。部分展项可查阅照片与实拍记录。无法获得宏观样品时，我们展示相关仪器或研究证据。')}</p>
<p>${t('Use a WebGL 2 browser for the full museum. Some experiments include flashes and sound. Observe virtually only.', '完整展馆需要支持 WebGL 2 的浏览器。部分演示有闪光和声音，仅供虚拟观察。')}</p><div class="bottom"><a class="more" href="${release}">${t('Offline edition', '离线版')} ↓</a><button class="more" id="respond">${t('Visitor notes', '试用反馈')} ${arrow}</button></div></div></section>
</main><footer><div class="wrap">${brand}<span>© Liuwei1125</span><a href="${github}/blob/main/docs/ASSETS.md">${t('Sources & credits', '来源与署名')}</a><a href="#top">${t('Back to top', '回到顶部')} ↑</a></div></footer>
<dialog id="find" aria-labelledby="lookup"><form method="dialog"><label id="lookup" for="query">${t('Find an element', '查找元素')}</label><button class="close" aria-label="${t('Close', '关闭')}">×</button></form><input type="search" id="query" autocomplete="off" placeholder="${t('Name, symbol or atomic number', '名称、符号或原子序数')}"><div id="results">${elements.map((e) => `<a data-match="${e.z} ${e.name} ${e.symbol.toLowerCase()} ${url(e.english)}" href="${p + specLink(e, ch)}"><small>${e.z}</small><strong>${e.symbol}</strong>${ch ? e.name : e.english}</a>`).join('')}<p hidden>${t('No matching elements', '没有匹配的元素')}</p></div></dialog>
<dialog id="film" aria-label="${t('Museum film', '博物馆短片')}"><form method="dialog"><span>${t('3D simulation · Brief flashes · Silent', '三维模拟 · 含短暂闪光 · 无声')}</span><button class="close" aria-label="${t('Close', '关闭')}">×</button></form><video preload="none" controls playsinline muted data-poster="${p}film${ch ? '-zh' : ''}.jpg" data-file="${p}film${ch ? '-zh' : ''}.mp4"><track kind="captions" srclang="en" label="English" src="${p}film${ch ? '-zh' : ''}.en.vtt"><track kind="captions" srclang="zh-CN" label="简体中文" src="${p}film${ch ? '-zh' : ''}.zh-CN.vtt"></video></dialog>
<dialog id="notes" aria-labelledby="note-title">
<form method="dialog"><h2 id="note-title">${t('Visitor notes', '记录这次参观')}</h2><button class="close" aria-label="${t('Close', '关闭')}">×</button></form>
<p>${t('Your answers stay on this device. Download a copy or share it yourself in a public issue. Omit personal details.', '回答仅保留在当前页面。可以下载后自行选择是否附在公开 Issue 中。请省略个人信息。')}</p>
<form id="response" data-version="${version}">
<label>${t('What did you try?', '你试了哪个展项？')}<input required name="exhibit" maxlength="120" placeholder="${t('e.g. Moving the light on bismuth', '例如，调整铋晶的灯光')}"></label>
<label>${t('How did it go?', '操作顺利吗？')}<select name="outcome" required><option value="">${t('Select one', '请选择')}</option><option value="success">${t('I finished on my own', '独立完成')}</option><option value="help">${t('I needed a hint', '需要提示')}</option><option value="blocked">${t('I got stuck', '操作受阻')}</option></select></label>
<label>${t('What caught your eye or felt off?', '什么细节让你印象深刻或感到不对劲？')}<textarea name="observation" maxlength="2000" rows="3"></textarea></label>
<label>${t('Device and browser (optional)', '设备与浏览器（选填）')}<input name="device" maxlength="100"></label>
<div class="bottom"><button class="enter">${t('Save .json', '保存 .json')} ↓</button><a class="more" href="${github}/issues/new/choose" target="_blank" rel="noreferrer">${t('Open GitHub', '前往 GitHub')} ${arrow}</a></div><small role="status"></small></form></dialog>
<script type="application/json" id="data">${JSON.stringify(pictures)}</script><script src="${p}home.js"></script></body></html>`
  write(file(here), web)
}
function share(ch, path, target, label, desc, poster) {
  const root = ch ? '../../../' : '../../',
    dest = root + 'museum/?from=home&lang=' + (ch ? 'zh' : 'en') + '#' + target
  const title = label + ' · ' + (ch ? '元素博物馆' : 'Element Museum')
  write(
    file(path),
    meta(title, desc, path, poster, ch) +
      `<link rel="icon" href="${root}mark.svg"><link rel="stylesheet" href="${root}style.css"></head><body class="direct"><main><img alt="" width="280" src="${root + poster}"><h1>${label}</h1><a class="enter" href="${dest.replace('&', '&amp;')}">${ch ? '进入博物馆' : 'Open exhibit'} ${arrow}</a></main><script>location.replace(${JSON.stringify(dest)})</script></body></html>`,
  )
}
rmSync(out, { recursive: true, force: true })
mkdirSync(out)
if (existsSync('dist/index.html'))
  cpSync('dist', out + '/museum', { recursive: true, mode: constants.COPYFILE_FICLONE })
else if (!process.env.PROOF) throw Error('Run npm run build:web first')
for (const f of ['style.css', 'home.js', 'mark.svg', 'media'])
  cpSync('site/' + f, out + '/' + f, { recursive: true })
for (const [from, to] of [
  ['src/data/elements-glyphs.woff2', 'elements-glyphs.woff2'],
  ...['', 'zh/'].flatMap((k) =>
    ['mp4', 'zh-CN.vtt', 'en.vtt', 'jpg'].map((ext) => [
      'press/video/' + k + 'element-museum.' + ext,
      (k ? 'film-zh.' : 'film.') + ext,
    ]),
  ),
  ['press/kit/github.jpg', 'social.jpg'],
  ['press/kit/zh.jpg', 'social-zh.jpg'],
]) {
  if (existsSync(from)) copy(from, out + '/' + to, constants.COPYFILE_FICLONE)
  else if (!process.env.PROOF) throw Error('Missing release artwork ' + from)
}
for (const ch of [false, true]) {
  home(ch)
  for (const e of elements) {
    const present = specimens.some((s) => s[0] === e.symbol)
    const photo = present ? 'media/' + url(e.symbol) + '.webp' : 'media/entry/' + e.z + '.webp'
    if (!present) {
      const f = 'src/thumbs/' + e.z + '.webp'
      mkdirSync(out + '/media/entry', { recursive: true })
      copy(f, out + '/' + photo)
    }
    share(
      ch,
      specLink(e, ch),
      e.symbol,
      ch ? e.name : e.english,
      ch
        ? '在元素博物馆观察' + e.name + '的三维展品。'
        : 'Explore ' + e.english + ' in the interactive periodic table.',
      photo,
    )
  }
  for (const l of labs)
    share(ch, expLink(l, ch), 'lab/' + l[0], l[ch ? 3 : 2], l[ch ? 5 : 4], 'media/' + l[1] + '.webp')
}
write('.nojekyll', '')
console.log('Bilingual home and ' + (elements.length + labs.length) * 2 + ' exhibit links')
