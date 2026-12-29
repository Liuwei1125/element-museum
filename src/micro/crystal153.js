import { gallery, bindGallery, titles, choices } from './moments.js'
import { thermal153, initial153, materials153, theatre153, inverse153, clamp153 } from './thermal153.js'
import { chart153, chapters153, stage153, caption153, barrierChart153 } from './graph153.js'
import { silicon153 } from './silicon153.js'
import { gallium153 } from './gallium153.js'
import { ice153 } from './ice153.js'
import { cell153 } from './cell153.js'
import rose from '../witness/7.mp4?url'
import rights from '../witness/rights.js'
import './crystal153.css'

const views = { 7: ice153, 14: silicon153, 31: gallium153 }
const modes = ['all', 'lattice', 'trace']
const descriptions = {
  14: [
    '硅 · 金刚石型',
    'Si · Diamond cubic',
    '理想晶体中，每个内部硅原子有 4 个最近邻，键角约 109.47°。液体的配位会改变。此处用局部固相比例对应晶棒生长进度。实际炉内存在温度梯度。',
    'Each bulk lattice site has four nearest neighbours at about 109.47°. Liquid coordination varies. Local solid fraction drives the pull animation. A real furnace has temperature gradients.',
  ],
  31: [
    'α 镓 · 正交晶系',
    'α-Ga · Orthorhombic',
    '晶格采用 90 K 的参考结构。短线标出特别近的原子对。跟踪的是局部样品，比例不代表整把匙的质量分布。冷却观察独立液滴，凝固不会把匙复原。',
    'The crystal uses a 90 K reference. Short links mark close pairs. The sample represents a small region. Cooling uses a separate drop. Freezing cannot restore the spoon.',
  ],
  7: [
    '冰 Ih · 六方晶系',
    'Ice Ih · Hexagonal',
    '虚线示意氢键。液氮冷却花瓣，组织中的水、溶质和冷却速率会影响结冰与脆化。右侧和热学读数均为独立纯水对照，不能推算花瓣的温度或冰含量。',
    'Hydrogen bonds link water molecules. Cooling a petal involves solutes, tissue and heat transport. The model and readouts describe a separate pure-water sample. They cannot measure ice in the petal.',
  ],
}

export function crystal153(env) {
  const { id } = env.state,
    { stage, panel, deck, lower, tr: t, show, icon, returnToLab, close, bench, state: r } = env
  const m = materials153[id],
    ice = id === 7,
    si = id === 14,
    ga = id === 31
  const { c, v, model, draw } = bench.load(id)
  const slots = (r.crystals ??= {})
  const from = r.sourceId === id && r.sourcePhase != null
  if (!slots[id]) {
    const saved = from && r.labOptions?.thermal
    const init = initial153(id)
    if (saved && Math.abs(saved.q - r.sourcePhase) < 0.0011) Object.assign(init, saved.settings)
    else if (from) {
      init.t = inverse153(init, r.sourcePhase)
      init.apparatus = true
    }
    slots[id] = init
  }
  const s = slots[id],
    desc = descriptions[id]
  if (s.pose || (from && r.sourcePose)) v.restorePose(s.pose || r.sourcePose)
  else v.zoom = v.targetZoom = si ? 1.25 : ice ? 1.17 : 1.24
  const cell = si ? null : cell153(ice)
  const apparatus = () => si || (ga && s.process === 'heat') || (ice && s.apparatus && s.process === 'cool')
  const cold = () => s.process === 'cool'
  const add = (root, cls, html = '') => {
    const el = document.createElement('div')
    el.className = cls
    el.innerHTML = html
    root.append(el)
    return el
  }
  const tag = (cls) => add(stage, 'mx-tag ' + cls)
  let playing = false,
    dirty = true,
    program = thermal153(s),
    lastStage,
    wide = false,
    inspection = null
  const view = views[id]({
    ...env,
    state: s,
    tag,
    onPick: (i) => {
      s.selected = i
      s.mode = 'trace'
      pause()
      update()
    },
  })
  const button = (k, txt, label = txt) =>
    '<button type="button" data-cr="' + k + '" aria-label="' + label + '">' + txt + '</button>'
  const at = (q) =>
    panel.querySelector(q) || lower.querySelector(q) || stage.querySelector(q) || deck.querySelector(q)
  const get = (k) => at('[data-cr="' + k + '"]')
  const press = (k, b) => get(k).setAttribute('aria-pressed', String(b))
  const clock = t('教学进度', 'Teaching time')
  const cap = add(deck, 'mw-legend')
  const hint = add(deck, 'mw-hint')
  const lens = add(stage, 'mw-legend')
  add(stage, 'mx-reset', button('reset', icon('RotateCcw'), t('复位视角', 'Reset view')))
  const microHint = add(stage, 'mw-hint')
  const poke = add(deck, 'mc-poke')
  poke.hidden = true
  const names = [
    t('界面', 'Front'),
    si ? t('四面体', 'Tetrahedra') : ice ? t('六元环', 'Rings') : t('原子对', 'Pairs'),
    t('追踪', 'Track'),
  ]
  const simpleTitle = t(...m.name)
  const label = t('热浴温度', 'Bath temperature')
  const scale = t('固相比例', 'Solid fraction')
  const track = t('点击一个粒子 · 查看轨迹', 'Pick a particle to trace')
  const more = t('成核的门槛', 'Nucleation barrier')
  panel.innerHTML = `
    <div class="mc-quick">${[14, 31, 7].map((x) => '<button data-fast="' + x + '" aria-pressed="' + (x === id) + '">' + materials153[x].symbol + ' <small>' + t(...materials153[x].name) + '</small></button>').join('')}</div>
    <div class="mc-header mw-split"><div><div class="mw-kicker">${t(desc[0], desc[1])}</div><h3>${simpleTitle}</h3></div>${button('wide', icon('ScanEye'), t('放大微观', 'Expand model'))}</div>
    <div class="mc-controls">
     ${button('cool', t('降温凝固', 'Freeze'))}${button('heat', t('升温熔化', 'Melt'))}
    </div>
    <div class="mc-range"><label for="mc-bath">${label}</label><output></output></div>
    <input id="mc-bath" data-cr="drive" type="range" step="0.1" aria-label="${label}">
    <div class="mc-end"><span></span><span></span></div>
    <div class="mc-grow">
      ${
        si
          ? '<div class="mc-seednote"></div>'
          : `<div class="mc-controls mc-number">${button('none', t('无晶种', 'No seed'))}${button('one', t('单晶种', 'One seed'))}${button('three', t('三晶种', 'Three'))}</div>
      <div class="mc-playseed">${button('plant', t('放入晶种', 'Add seed'))}</div>`
      }
    </div>
    ${ice ? `<div class="mc-controls mc-source">${button('pool', t('纯水对照', 'Pure water'))}${button('rose', t('液氮玫瑰', 'Rose in N₂'))}</div>` : ''}
    <div class="mc-controls mc-mode">${modes.map((k, i) => button(k, names[i])).join('')}</div>
    <div class="mc-inspect">${button('hold', t('定温看热运动', 'Hold and track'))}<output></output></div>
    <div class="mc-hold" hidden><input type="range" min="0" max="1000" value="0" data-cr="sample" aria-label="${t('定温观察进度', 'Fixed state time')}"><p></p></div>
    <div class="mc-key" aria-label="${t('微观用色', 'Model colours')}"><span>${t('有序', 'Ordered')}</span><span style="--spot:${ice ? '#bc92ff' : '#ffb270'}">${t('液态', 'Liquid')}</span><span style="--spot:${ice || si ? '#ffdb85' : '#71f6e1'}">${t('界面', 'Front')}</span></div>
    <div class="mc-note"><div class="mw-split"><b></b><small></small></div><p></p></div>
    <div class="mc-read"><span></span><output></output><span></span><output></output></div>
    <div class="mc-links">${returnToLab ? button('apply', t('回实验剧场', 'Return to lab') + ' ↗') : ''}${button('atom', (ice ? 'O' : m.symbol) + ' · ' + t('原子结构', 'Atom') + ' ↗')}</div>
    ${
      si
        ? ''
        : `<details class="mc-barrier"><summary>${more}</summary>
      <p>${t('试着改变一个球形小晶胚的相对半径。表面能增加形成代价，体积项则有利于固相。曲线的峰顶是临界半径。', 'Change the relative radius of a spherical embryo. The surface costs energy while the bulk favours freezing. The peak marks the critical radius.')}</p>
      <div class="mc-free"><div>ΔG / ΔG*<output></output></div><div class="mc-bargraph"></div></div>
      <input type="range" min="15" max="155" data-cr="radius" value="${s.radius ?? 72}" aria-label="${t('晶胚半径与临界半径之比', 'Radius relative to critical radius')}">
      <p></p><small>${t('固定过冷度的经典均匀成核近似。外加晶种可提供现成界面，机制不同。', 'Classical homogeneous nucleation at fixed undercooling. An external seed supplies an existing interface.')}</small>
    </details>`
    }
    <details class="mc-explain"><summary>${t('模型、数据与边界', 'How to read this')}</summary>
      <p>${t(desc[2], desc[3])}</p>
      <p>${t('热浴是外界温度，曲线给出样品温度与固相质量分数。平台处传热仍在继续。定温观察固定这两个读数，用独立时钟显示热振动和近邻交换。颜色用来辨认局部结构。', 'The bath sets the surroundings. Curves show sample temperature and solid mass fraction. Heat still flows on the plateau. Hold fixes both values and runs a separate motion sample. Model colours identify local structure.')}</p>
      <p>${t('近常压纯物质，热浴滑杆会重算整次过程。采用恒定比热和近似均温样品。时间、粒子轨迹、热振幅和晶面形状均为教学示意。', 'Pure substance near ambient pressure. Changing the bath recomputes the run using constant heat capacities and uniform sample temperature. Timing, paths, vibrations and crystal habit are illustrative.')}</p>
      <p>${t('平衡熔点', 'Melting point')} ≈ ${m.tm} °C · L ≈ ${m.latent} J/g</p>
      <a href="${m.url}" target="_blank" rel="noopener">NIST · ${m.symbol} ↗</a>
    </details>
    ${
      ice
        ? `<details class="mc-film"><summary>${t('实拍 · 冷却后花朵碎裂', 'Film · The chilled rose')}</summary>
      <video controls muted playsinline preload="none" src="${rose}" aria-label="${t('冷却后花朵碎裂', 'The chilled rose breaks apart')}"></video>
      <p>${t('馆藏无声剪辑 · 独立播放。只对照冷却后的脆化。', 'Silent archive cut on its own clock. Observe brittleness after cooling.')} <a href="${rights[7].url}" target="_blank" rel="noopener">Deni Ingilizovski ↗</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>
    </details>`
        : ''
    }
    <details class="mc-list"><summary>${t('全部 ' + choices.length + ' 组实验', 'All ' + choices.length + ' experiments')}</summary>${gallery(id, t)}</details>`
  lower.innerHTML = `
   <div class="mc-readout"><span>${ice ? t('纯水温度', 'Water temp.') : t('样品温度', 'Sample temp.')} <strong></strong></span>
    <span>${scale} <strong></strong></span><small>Tₘ ≈ ${ga ? '29.76' : m.tm} °C</small></div>
   <div class="mc-timeline"><div class="mc-plot"></div><i><b></b><b></b></i><input type="range" min="0" max="1000" value="${Math.round(s.t * 1000)}" step="1" data-cr="time" aria-label="${clock}"></div>
   <div class="mc-play">${button('play', icon('Play'), t('播放或暂停', 'Play or pause'))}${button('rewind', icon('RotateCcw'), t('回到开头', 'Rewind'))}<div class="mc-chapters"></div>${button('rate', s.rate + '×', t('倍速', 'Speed'))}</div>`
  bindGallery(panel, id, show)
  for (const b of panel.querySelectorAll('[data-fast]'))
    b.onclick = () => {
      if (id !== +b.dataset.fast) show('reaction', { id: +b.dataset.fast })
    }
  const temp = at('.mc-readout strong'),
    solid = at('.mc-readout span+span strong'),
    needle = at('.mc-timeline i')
  const info = at('.mc-note'),
    read = at('.mc-read'),
    meter = get('drive'),
    time = get('time')
  const readout = (v) => Number(v).toFixed(si ? 1 : 2) + ' °C'
  const hold = get('hold'),
    sample = get('sample')
  function leave() {
    if (!inspection) return
    inspection = null
    press('hold', false)
    at('.mc-hold').hidden = true
    hold.textContent = t('定温看热运动', 'Hold and track')
    dirty = true
  }
  hold.onclick = () => {
    if (inspection) {
      leave()
      update()
      return
    }
    pause()
    const frozen = program.at(s.t)
    inspection = { history: (u) => ({ ...frozen, t: clamp153(u) }), t: 0, running: true }
    s.mode = 'trace'
    at('.mc-hold').hidden = false
    press('hold', true)
    hold.textContent = t('退出定温观察', 'Exit hold')
    at('.mc-hold p').textContent = t(
      '固定当前温度和固相比例，独立演示一段热运动。拖动细条回看。',
      'Temperature and solid fraction are held fixed. Scrub this independent motion sample.',
    )
    update()
  }
  sample.oninput = () => {
    if (inspection) {
      inspection.running = false
      inspection.t = +sample.value / 1000
    }
  }
  function status() {
    get('play').innerHTML = icon(playing ? 'Pause' : 'Play')
    press('play', playing)
  }
  function pause() {
    playing = false
    status()
  }
  function play() {
    leave()
    if (s.t >= 1) s.t = 0
    playing = true
    status()
  }
  function seek(tick) {
    leave()
    s.t = clamp153(tick / 1000)
    pause()
    dirty = true
  }
  function update() {
    dirty = true
    lastStage = null
    const scene = apparatus()
    const sourceName = scene
      ? si && !cold()
        ? t('硅 · 界面回退', 'Si · Retreat')
        : t(...titles[id])
      : ice
        ? t('纯水薄层', 'Water film')
        : t('镓样品池', 'Gallium cell')
    cap.innerHTML = t('宏观模拟', 'MACRO') + '<b>' + sourceName + '</b>'
    hint.textContent = scene
      ? t('拖动旋转 · 滚轮缩放', 'Orbit · Zoom')
      : cold()
        ? program.cross >= 0.92
          ? t('调低热浴温度', 'Lower bath temperature')
          : t('轻点样品 · 放入晶种', 'Tap to seed')
        : t('冰层消融', 'Melting ice')
    c.classList.toggle('mc-freeze', !scene && cold())
    c.setAttribute('aria-label', sourceName + ' · ' + hint.textContent)
    lens.innerHTML = t('微观示意', 'MODEL') + '<b>' + names[modes.indexOf(s.mode)] + '</b>'
    microHint.textContent =
      s.mode === 'trace' ? m.symbol + ' #' + (s.selected + 1) + ' · ' + t('拖动旋转', 'Orbit') : track
    for (const k of [...modes, 'cool', 'heat']) press(k, k === s.mode || s.process === k)
    if (ice) {
      at('.mc-source').hidden = !cold()
      press('pool', !scene)
      press('rose', scene)
    }
    at('.mc-grow').hidden = !cold()
    if (si)
      at('.mc-seednote').textContent = t(
        '上方已有籽晶 · 沿同一取向生长',
        'Seeded from above · Same orientation',
      )
    else {
      for (const [k, num] of [
        ['none', 0],
        ['one', 1],
        ['three', 3],
      ])
        press(k, s.nuclei === num)
      get('plant').textContent = s.nuclei ? t('重新放入晶种', 'Reseed') : t('放入晶种', 'Add seed')
      get('plant').disabled = program.cross >= 0.92
    }
    if (returnToLab)
      get('apply').textContent =
        (scene && (!si || cold()) ? t('回剧场看这一刻', 'Take to lab') : t('查看原实验', 'Original lab')) +
        ' ↗'
    const ends = [m.tm, m.tm + (cold() ? -1 : 1) * m.max].sort((a, b) => a - b)
    meter.min = cold() ? -m.max : 0
    meter.max = cold() ? 0 : m.max
    meter.value = cold() ? -s.drive : s.drive
    const actual = readout(m.tm + (cold() ? -s.drive : s.drive))
    meter.setAttribute('aria-valuetext', actual)
    at('.mc-range output').textContent = actual
    at('.mc-end span').textContent = readout(ends[0])
    at('.mc-end span+span').textContent = readout(ends[1])
  }
  function recalc() {
    leave()
    program = thermal153(s)
    at('.mc-plot').innerHTML = chart153(s, program)
    at('.mc-chapters').innerHTML = chapters153(s, program, t)
    for (const b of lower.querySelectorAll('[data-cue]')) b.onclick = () => seek(+b.dataset.cue)
    update()
  }
  get('play').onclick = () => (playing ? pause() : play())
  get('rewind').onclick = () => seek(0)
  get('rate').onclick = () => {
    s.rate = s.rate === 1 ? 0.5 : s.rate === 0.5 ? 0.25 : s.rate === 0.25 ? 2 : 1
    get('rate').textContent = s.rate + '×'
  }
  time.oninput = () => seek(+time.value)
  meter.oninput = () => {
    s.drive = Math.abs(+meter.value)
    recalc()
  }
  for (const k of modes)
    get(k).onclick = () => {
      leave()
      s.mode = k
      update()
    }
  for (const k of ['heat', 'cool'])
    get(k).onclick = () => {
      if (k === s.process) return
      pause()
      s.process = k
      s.drive = m.drive
      s.nuclei = 1
      s.seedAt = 0.23
      if (ice) s.apparatus = false
      s.t = 0.004
      recalc()
      play()
    }
  get('reset').onclick = () => {
    view.reset()
    dirty = true
  }
  get('wide').onclick = () => {
    wide = deck.classList.toggle('mx-collapsed')
    press('wide', wide)
    dirty = true
  }
  get('atom').onclick = () => show('atom', { z: ice ? 8 : id, q: 0, shell: null, density: false })
  if (returnToLab)
    get('apply').onclick = () => {
      const q = theatre153(program.at(s.t)),
        pose = v.capturePose()
      const { t, mode, selected, process, drive, nuclei, seed, seedAt, rate, apparatus: apparatusMode } = s
      const settings = {
        t,
        mode,
        selected,
        process,
        drive,
        nuclei,
        seed,
        seedAt,
        rate,
        apparatus: apparatusMode,
      }
      close()
      returnToLab(id, q, pose, { thermal: { q, settings } })
    }
  if (ice) {
    for (const k of ['pool', 'rose'])
      get(k).onclick = () => {
        s.apparatus = k === 'rose'
        update()
      }
    const film = at('.mc-film')
    film.ontoggle = () => {
      if (film.open) pause()
      else film.querySelector('video').pause()
    }
  }
  if (!si) {
    const radius = get('radius')
    radius.oninput = () => {
      const q = (s.radius = +radius.value) / 100
      at('.mc-free output').textContent = 'r/r* = ' + q.toFixed(2)
      at('.mc-bargraph').innerHTML = barrierChart153(q)
      at('.mc-barrier input+p').textContent =
        q < 1
          ? t('小于临界尺寸，缩小更有利。', 'Below the barrier radius, shrinking is favoured.')
          : q > 1
            ? t('超过临界尺寸，长大更有利。', 'Beyond the critical radius, growth is favoured.')
            : t(
                '临界状态，微小扰动就可能改变方向。',
                'At the unstable maximum, a small fluctuation can tip the balance.',
              )
    }
    radius.oninput()
    function plant(point) {
      if (!cold() || program.cross >= 0.92) return
      if (ice) s.apparatus = false
      if (point) s.seed = point
      s.seedAt = program.at(s.t).stage === 'super' && s.t < 0.88 ? s.t : Math.max(0.23, program.cross + 0.055)
      if (!s.nuclei) s.nuclei = 1
      s.t = s.seedAt
      recalc()
      play()
    }
    for (const [k, num] of [
      ['none', 0],
      ['one', 1],
      ['three', 3],
    ])
      get(k).onclick = () => {
        s.nuclei = num
        if (ice) s.apparatus = false
        if (!num) {
          pause()
          s.t = clamp153(Math.max(0.38, program.cross + 0.1))
        } else if (!isFinite(program.onset)) {
          s.seedAt = Math.max(0.23, Math.min(0.84, s.t))
          s.t = clamp153(s.seedAt + 0.13)
        }
        recalc()
      }
    get('plant').onclick = () => plant()
    c.addEventListener(
      'pointerdown',
      (e) => {
        if (apparatus()) return
        e.stopImmediatePropagation()
        const box = c.getBoundingClientRect(),
          k = 2.43 / Math.min(box.width, box.height)
        const x = (e.clientX - box.left - box.width / 2) * k,
          y = (box.top + box.height / 2 - e.clientY) * k
        if (Math.hypot(x, y) > 0.98 || !cold()) return
        const scale = 0.75 / Math.max(0.75, Math.abs(x), Math.abs(y))
        plant([x * scale, y * scale])
      },
      true,
    )
    c.onkeydown = (e) => {
      if (!apparatus() && [' ', 'Enter'].includes(e.key)) {
        e.preventDefault()
        plant()
      }
    }
  }
  const pauseHidden = () => {
    if (document.hidden) {
      pause()
      if (inspection) inspection.running = false
    }
  }
  document.addEventListener('visibilitychange', pauseHidden)
  function refresh(f) {
    const q = Math.round(f.t * 1000)
    time.value = q
    needle.style.left = 100 * f.t + '%'
    const low = cold() ? -s.drive : -m.start,
      hi = cold() ? m.start : s.drive
    needle.firstChild.style.top = ((5 + (60 * (hi - f.temperature + m.tm)) / (hi - low)) / 70) * 100 + '%'
    needle.lastChild.style.top = ((65 - 60 * f.solid) / 70) * 100 + '%'
    at('.mc-inspect output').textContent = (273.15 + f.temperature).toFixed(2) + ' K'
    panel.dataset.phase = Math.round(f.t * 10000)
    panel.dataset.solid = f.solid.toFixed(6)
    panel.dataset.stage = f.stage
    panel.dataset.selected = s.selected
    temp.textContent = readout(f.temperature)
    solid.textContent = (f.solid * 100).toFixed(1) + '%'
    time.setAttribute('aria-valuetext', temp.textContent + ' · ' + solid.textContent)
    if (lastStage !== f.stage) {
      lastStage = f.stage
      info.querySelector('b').textContent = stage153(f, t)
      info.querySelector('p').textContent = caption153(f, t)
      read.children[0].textContent = cold() ? t('向外放热', 'Heat out') : t('吸收热量', 'Heat in')
      read.children[2].textContent = cold() ? t('凝固放热', 'Latent release') : t('熔化吸热', 'Latent uptake')
    }
    info.querySelector('small').textContent = t('教学进度 ', 'Time ') + Math.round(q / 10) + '%'
    read.children[1].textContent = Math.abs(f.heat).toFixed(1) + ' J/g'
    read.children[3].textContent = f.latent.toFixed(1) + ' J/g'
    poke.hidden = apparatus() || !cold() || !s.nuclei || f.t < program.onset || f.t > program.onset + 0.13
    if (!poke.hidden) {
      const k = Math.min(c.clientWidth, c.clientHeight) / 2.43
      poke.style.left = 'calc(50% + ' + k * s.seed[0] + 'px)'
      poke.style.top = 'calc(50% - ' + k * s.seed[1] + 'px)'
      poke.style.opacity = clamp153(1 - (f.t - program.onset) / 0.13)
    }
  }
  status()
  recalc()
  let last = -1
  return {
    frame(dt, w, h) {
      if (playing) {
        s.t = clamp153(s.t + (dt * s.rate) / 10)
        if (s.t >= 1) pause()
      }
      const f = {
        ...program.at(s.t),
        onset: program.onset,
        mode: s.mode,
        seed: s.seed,
        nuclei: s.nuclei || 1,
        selected: s.selected,
        history: program.at,
      }
      const change = dirty || last !== s.t
      if (change) refresh(f)
      if (!wide) {
        if (apparatus()) {
          if (change) model.seek(theatre153(f))
          draw(change)
        } else draw(change, (renderer, w, h) => cell.draw(renderer, f, w, h))
      }
      if (inspection) {
        if (inspection.running) inspection.t = clamp153(inspection.t + dt * 0.1 * s.rate)
        sample.value = Math.round(inspection.t * 1000)
        f.t = inspection.t
        f.history = inspection.history
      }
      view.draw(f, w, h)
      dirty = false
      last = s.t
    },
    dispose() {
      document.removeEventListener('visibilitychange', pauseHidden)
      at('.mc-film video')?.pause()
      s.pose = v.capturePose()
      view.dispose()
      cell?.dispose()
      delete panel.dataset.phase
      delete panel.dataset.solid
      delete panel.dataset.stage
      delete panel.dataset.selected
      deck.classList.remove('mx-collapsed')
    },
  }
}
