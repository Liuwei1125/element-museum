import { choices, titles, thermal, symbols, gallery, bindGallery } from './moments.js'
import { generatorFrame, generatorSample } from './generator156-model.js'
import { coupleFrame, coupleSample, typeC } from './couple156-model.js'
import { legs156 } from './legs156.js'
import { couple156 } from './couple156.js'
import { guide156, timeline156, instrumentPlot, signed } from './scope156.js'
import reference from '../evidence/52.mp4?url'
import evidence from '../evidence/index.json'
import './thermal156.css'

const clamp = (x) => Math.max(0, Math.min(1, x))
const pct = (x) => Math.round(100 * x) + '%'
export function thermal156(env) {
  const { stage, panel, deck, lower, tr: t, show, icon, returnToLab, close, bench, state: r, canvas } = env
  const { id } = r,
    te = id === 52
  const [scene, derive, sample] = te
    ? [legs156, generatorFrame, generatorSample]
    : [couple156, coupleFrame, coupleSample]
  const { v, c, model, draw } = bench.load(id)
  const from = r.sourceId === id && r.sourcePhase != null
  const s = ((r.thermal ??= {})[id] ??= {
    a: te ? 130 : 1400,
    b: te ? 30 : 100,
    load: 1,
    same: false,
    mode: 'all',
    speed: 1,
    seed: 0,
    selected: 0,
    ...(from ? r.labOptions?.thermal?.settings : null),
    t: from ? clamp(r.sourcePhase) : te ? 0.46 : 0.71,
  })
  if (s.pose || (from && r.sourcePose)) v.restorePose(s.pose || r.sourcePose)
  else v.zoom = v.targetZoom = 1.01
  const modes = ['all', 'balance', 'trace']
  const names = [
    te ? t('双腿输运', 'Carriers') : t('双合金', 'Alloys'),
    te ? t('输运分解', 'Balance') : t('沿程电势', 'Profile'),
    t('追踪', 'Track'),
  ]
  const cues = te
    ? [
        [0.025, '等温', 'Equal'],
        [0.2, '升温差', 'Rise'],
        [0.46, '稳态', 'Steady'],
        [0.7, '过零', 'Zero'],
        [0.905, '反转', 'Reverse'],
      ]
    : [
        [0.05, '等温', 'Equal'],
        [0.24, '加热', 'Heat'],
        [0.405, '温差', 'Gradient'],
        [0.71, '读数', 'Read'],
      ]
  const add = (root, cls, html = '') => {
    const d = document.createElement('div')
    d.className = cls
    d.innerHTML = html
    root.append(d)
    return d
  }
  const btn = (k, txt, label = txt) =>
    '<button type="button" data-th="' + k + '" aria-label="' + label + '">' + txt + '</button>'
  const at = (q) =>
    panel.querySelector(q) || lower.querySelector(q) || stage.querySelector(q) || deck.querySelector(q)
  const get = (k) => at('[data-th="' + k + '"]')
  const press = (k, b) => get(k).setAttribute('aria-pressed', String(b))
  const title = t(...titles[id])
  const lens = add(stage, 'mw-legend')
  add(deck, 'mw-legend', t('宏观模拟', 'MACRO') + '<b>' + title + '</b>')
  add(deck, 'mw-hint', t('拖动旋转 · 滚轮缩放', 'Orbit · Zoom'))
  const hint = add(stage, 'mw-hint')
  const pick = t('点选粒子追踪 · 拖动旋转', 'Pick to track · Drag to orbit')
  c.setAttribute('aria-label', title)
  canvas.setAttribute('aria-label', pick)
  add(stage, 'mx-reset', btn('reset', icon('RotateCcw'), t('复位视角', 'Reset view')))
  let dirty = true,
    playing = false,
    wide = false,
    graph,
    frame
  const view = scene({
    ...env,
    state: s,
    tag: (cls) => add(stage, 'mx-tag ' + cls),
    onPick: (i) => {
      s.selected = i
      s.mode = 'trace'
      pause()
      update()
    },
  })

  const heading = te
    ? t('温差怎样变成电能？', 'Turning heat into power')
    : t('温度如何变成读数？', 'Reading a temperature')
  const intro = te
    ? t('碲化铋基 · 127 对串联', 'Bi₂Te₃ family · 127 couples')
    : t('C 型 · W–5%Re / W–26%Re', 'Type C · W–5%Re / W–26%Re')
  const units = te ? ' V' : ' mV'
  const temp = (k, name) =>
    `<label><span>${name}<output></output></span><input type="range" data-th="${k}" min="${te ? 20 : 0}" max="${te ? 160 : 1600}" step="${te ? 1 : 10}"></label>`
  const labels = te
    ? [t('开路电压', 'Open voltage'), t('取热 / 排热', 'Heat in / out'), t('转换效率', 'Efficiency')]
    : [t('测量点 E(A)', 'Junction E(A)'), t('参考点 E(B)', 'Reference E(B)'), t('回路电流', 'Circuit current')]
  const primary = te ? t('端电压', 'Voltage') : t('读数', 'Reading')
  const secondary = te ? t('负载功率', 'Power') : 'E(A)'
  const eq = te ? 'Vₒ꜀ = N (Sₚ − Sₙ) ΔT' : 'V = E(A) − E(B)'
  const link = te
    ? 'https://poplab.stanford.edu/files/pisa/L9_TEs.pdf#page=34'
    : 'https://assets.omega.com/resources/thermocouple-ref-tables-c-c.pdf'
  const notes = te
    ? t(
        'A 在上，B 在下。下方 p 端相对 n 端为正时，常规电流从右经负载流向左。试验设定为理想固定端温，α = 50.8 mV/K，内阻 2 Ω，热导 0.8 W/K。功率峰在内外电阻相等处。',
        'A is above B. Positive voltage means the p terminal is positive relative to n. Positive current flows right to left through the load. Fixed end temperatures, α = 50.8 mV/K, internal resistance 2 Ω and thermal conductance 0.8 W/K. Equal resistances maximise power.',
      )
    : t(
        'A 为焊接点，B 为两处等温参考接点。表读上支相对下支的电压。采用 0 °C 参考的 C 型分度表插值，限 0–1600 °C。相同温差在不同温区可有不同电压。仅作教学，不能用于仪表校准。',
        'A is the weld. B denotes the two isothermal reference contacts. The meter reads upper minus lower. Type C interpolation uses a 0 °C reference over 0–1600 °C. Equal temperature differences at different temperatures can give different readings. For teaching only.',
      )
  panel.innerHTML = `
<div class="mc-quick">${thermal.map((z) => '<button data-fast="' + z + '" aria-pressed="' + (z === id) + '">' + symbols[z] + '<small>' + t(...titles[z]) + '</small></button>').join('')}</div>
<div class="mc-header mw-split"><div><div class="mw-kicker">${intro}</div><h3>${heading}</h3></div>${btn('wide', icon('ScanEye'), t('展开微观视野', 'Expand model'))}</div>
<div class="th-stat"><div><span>ΔT</span><span>${te ? t('电流 I', 'Current') : t('参考 E(B)', 'Reference')}</span><span>${te ? t('输出 P', 'Output') : t('读数 V', 'Reading')}</span></div><div><b></b><b></b><b></b></div><div class="th-gradient"></div><div class="mw-split"><small></small><small></small></div></div>
<div class="th-pair">${temp('a', te ? t('A 上端设定', 'A top') : t('A 测量点', 'A junction'))}${btn('swap', '⇄', t('互换两端设定', 'Swap settings'))}${temp('b', te ? t('B 下端设定', 'B bottom') : t('B 参考端', 'B reference'))}</div>
<div class="mc-controls th-act">${btn('go', te ? t('运行循环', 'Run cycle') : t('加热测量', 'Measure'))}${btn('equal', t('等温', 'Equal'))}${btn('pin', t('锁定对照', 'Pin curve'))}</div>
<div class="ec-delta" hidden><output></output>${btn('restore', t('恢复', 'Restore'))}</div>
<div class="mc-range th-load"><label ${te ? 'for="th-load"' : ''}>${te ? t('相对功率 · 拖动改变负载', 'Power · drag to vary load') : t('分度曲线 · 0 °C 参考', 'EMF · 0 °C reference')}</label><output></output></div>
<div class="th-chart">${instrumentPlot(te)}<i></i><i></i>${te ? '<input id="th-load" data-th="load" type="range" min="0" max="500" step="5">' : ''}</div>
<div class="mc-end">${te ? '<span>0 Ω</span><span>2 Ω</span><span>10 Ω</span>' : '<span>0 °C</span><span>800 °C</span><span>1600 °C</span>'}</div>
<div class="mc-controls th-options">${te ? btn('short', t('短路', 'Short')) + btn('match', t('匹配负载', 'Match')) + btn('open', t('开路', 'Open')) : btn('alloy', t('异种合金', 'Type C')) + btn('same', t('相同合金', 'Same alloy')) + btn('offset', t('平移温区', 'Shift both'))}</div>
<div class="mc-controls mc-mode">${modes.map((k, i) => btn(k, names[i])).join('')}</div>
<div class="ec-focus" hidden>${btn('prev', '−', t('上一个粒子', 'Previous tracer'))}<output></output>${btn('leg', t('换侧', 'Other side'))}${btn('next', '+', t('下一个粒子', 'Next tracer'))}</div>
<div class="mc-note"><div class="mw-split"><b></b><small></small></div><p></p></div>
<div class="mc-read">${labels.map((x) => '<span>' + x + '</span><output></output>').join('')}</div>
${te ? `<div class="th-energy"><div class="mw-split"><span></span><span></span></div><div class="th-ribbon"><i></i><b></b></div><div class="mw-split"><output></output><output></output></div></div>` : ''}
<div class="mc-links">${returnToLab ? btn('apply', t('回剧场看这一刻', 'Take to lab') + ' ↗') : ''}${btn('atom', symbols[id] + ' · ' + t('原子结构', 'Atom') + ' ↗')}</div>
<details class="mc-explain"><summary>${t('读图、公式与模型边界', 'Scales and model limits')}</summary><strong>${eq}</strong><p>${notes}</p>
<p>${te ? t('温度条为实时端温，设置初始平台后，循环在 55% 开始交换两端。小曲线为固定非零温差下的相对功率。能量条以吸热功率为全长，绿色部分为电功率，金线为理想卡诺上限。风轮表示阻性负载的功率和电流方向。散射、漂移及时间比例均为示意。', 'The strip shows actual temperatures. The cycle swaps the setpoints from 55%. The small curve shows relative power at fixed nonzero ΔT. The bar shows the electrical share of incoming heat in green and the Carnot limit in gold. The fan indicates resistive power and current direction. Scattering, drift and time are illustrative.') : t('平移温区使两端同时改变同样的温度。示踪点的随机运动不代表净输运。开路时电压可以不为零，功率始终为零。', 'Shift both temperatures equally. Random tracer motion does not imply net transport. An open meter can show voltage with zero output power.')}</p>
<p>${t('底部横轴是教学进度，中线为零。两条曲线独立缩放，改动设置重算全程。紫色虚线保留原电压。ε 表示非零但低于显示精度。', 'Time is illustrative. Each curve has its own scale and zero is at mid-height. Controls recompute the run. Violet dashes keep the pinned voltage. ε indicates a nonzero value below display precision.')}</p>
<a href="${link}" target="_blank" rel="noopener">${te ? 'Stanford EE 323' : 'OMEGA · Type C'} ↗</a></details>
${
  te
    ? `<details class="mc-film"><summary>${t('实拍对照 · 光热风轮', 'Film · Solar heat to motion')}</summary>
<video controls muted playsinline preload="none" src="${reference}" aria-label="Movie S1"></video>
<p>${t('原片以光热建立温差，片头已起转。冷热互换、功率和起转过程为教学模拟。节选经裁切和静音转码。', 'Solar heat drives a fan already turning in this cropped, silent excerpt. Start-up, reversal and power are simulated separately.')}</p>
<p><a href="${evidence[52].url}" target="_blank" rel="noopener">${evidence[52].artist} · Movie S1 ↗</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p></details>`
    : ''
}
<details><summary>${t('全部 ' + choices.length + ' 组实验', 'All ' + choices.length + ' experiments')}</summary>${gallery(id, t)}</details>`
  lower.innerHTML = `
<div class="mc-readout"><span>${primary}<strong></strong></span><span>${secondary}<strong></strong></span><small></small></div>
<div class="mc-timeline"><div class="mc-plot"></div><i><b></b><b></b></i><input type="range" min="0" max="1000" value="${Math.round(s.t * 1000)}" data-th="time" aria-label="${t('教学进度', 'Teaching time')}"></div>
<div class="mc-play">${btn('play', icon('Play'), t('播放或暂停', 'Play or pause'))}${btn('rewind', icon('RotateCcw'), t('回到开头', 'Rewind'))}<div class="mc-chapters">${cues.map(([, zh, en], i) => btn('cue' + i, t(zh, en))).join('')}</div>${btn('speed', s.speed + '×', t('倍速', 'Speed'))}</div>`
  bindGallery(panel, id, show)
  for (const el of panel.querySelectorAll('[data-fast]'))
    el.onclick = () => {
      if (+el.dataset.fast !== id) show('reaction', { id: +el.dataset.fast })
    }
  const needle = at('.mc-timeline i'),
    time = get('time'),
    info = at('.mc-note')

  const values = panel.querySelectorAll('.mc-read output'),
    stat = panel.querySelectorAll('.th-stat b')
  const dots = panel.querySelectorAll('.th-chart i')
  function settings() {
    const { a, b, load, same } = s
    return { a, b, load, same }
  }
  function update(change = false) {
    dirty = true
    lens.innerHTML = t('微观示意', 'MODEL') + '<b>' + names[modes.indexOf(s.mode)] + '</b>'
    hint.textContent =
      s.mode === 'trace' ? '#' + (s.selected + 1) + ' · ' + t('拖动旋转 · 滚轮缩放', 'Orbit · Zoom') : pick
    for (const k of modes) press(k, s.mode === k)
    at('.ec-focus').hidden = s.mode !== 'trace'
    for (const k of ['a', 'b']) {
      const el = get(k)
      el.value = s[k]
      el.parentElement.querySelector('output').textContent = s[k] + '°C'
      el.setAttribute('aria-valuetext', s[k] + ' °C')
    }
    if (te) {
      get('load').value = Math.max(s.load, 0) * 100
      const resistance = s.load === -1 ? '∞ Ω' : (2 * s.load).toFixed(1) + ' Ω'
      get('load').setAttribute('aria-valuetext', resistance)
      at('.th-load output').textContent = resistance
      for (const [k, n] of [
        ['short', 0],
        ['match', 1],
        ['open', -1],
      ])
        press(k, s.load === n)
    } else {
      press('same', s.same)
      press('alloy', !s.same)
      get('offset').disabled = Math.abs(s.a - s.b) === 1600
      at('.th-chart svg').style.opacity = s.same ? 0.15 : 1
    }
    press('pin', !!s.pin)
    get('pin').textContent = s.pin ? t('清除对照', 'Unpin') : t('锁定对照', 'Pin curve')
    at('.ec-delta').hidden = !s.pin
    if (change) {
      model.setThermal(s)
      graph = timeline156(s, te)
      at('.mc-plot').innerHTML = graph.svg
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
    if (s.t >= 1) s.t = 0
    playing = true
    status()
  }
  function seek(tick) {
    pause()
    s.t = clamp(tick)
    dirty = true
  }
  get('play').onclick = () => (playing ? pause() : play())
  get('go').onclick = () => {
    seek(0)
    play()
  }
  get('rewind').onclick = () => seek(0)
  get('speed').onclick = () => {
    s.speed = s.speed === 1 ? 0.5 : s.speed === 0.5 ? 0.25 : s.speed === 0.25 ? 2 : 1
    get('speed').textContent = s.speed + '×'
  }
  time.oninput = () => seek(+time.value / 1000)

  for (const k of ['a', 'b'])
    get(k).oninput = () => {
      s[k] = +get(k).value
      update(true)
    }
  get('swap').onclick = () => {
    ;[s.a, s.b] = [s.b, s.a]
    update(true)
  }
  get('equal').onclick = () => {
    s.a = s.b = Math.round((s.a + s.b) / (te ? 2 : 20)) * (te ? 1 : 10)
    update(true)
  }
  get('pin').onclick = () => {
    s.pin = s.pin ? null : settings()
    update(true)
  }
  get('restore').onclick = () => {
    Object.assign(s, s.pin)
    s.pin = null
    update(true)
  }
  if (te) {
    get('load').oninput = () => {
      s.load = +get('load').value / 100
      update(true)
    }
    for (const [k, r] of [
      ['short', 0],
      ['match', 1],
      ['open', -1],
    ])
      get(k).onclick = () => {
        s.load = r
        update(true)
      }
    const movie = at('.mc-film')
    movie.ontoggle = () => (movie.open ? pause() : movie.querySelector('video').pause())
  } else {
    for (const k of ['same', 'alloy'])
      get(k).onclick = () => {
        s.same = k === 'same'
        update(true)
      }
    get('offset').onclick = () => {
      const lo = Math.min(s.a, s.b),
        hi = Math.max(s.a, s.b)
      const d = lo === 0 ? 1600 - hi : -lo
      s.a += d
      s.b += d
      update(true)
    }
  }
  for (const m of modes)
    get(m).onclick = () => {
      s.mode = m
      update()
    }
  for (const [i, [u]] of cues.entries()) get('cue' + i).onclick = () => seek(u)
  for (const k of ['prev', 'next', 'leg'])
    get(k).onclick = () => {
      const n = te ? 160 : 144
      s.selected = (s.selected + n + (k === 'leg' ? n / 2 : k === 'prev' ? -1 : 1)) % n
      update()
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
  get('atom').onclick = () => show('atom', { z: id, q: 0, shell: null, density: false })
  if (returnToLab)
    get('apply').onclick = () => {
      const pose = v.capturePose(),
        { mode, selected, speed, seed, t: q } = s
      close()
      returnToLab(id, q, pose, { thermal: { q, settings: { ...settings(), mode, selected, speed, seed } } })
    }
  function refresh(f) {
    const tick = Math.round(s.t * 1000)
    time.value = tick
    needle.style.left = s.t * 100 + '%'
    needle.firstChild.style.top = graph.main(f) + '%'
    needle.lastChild.style.top = graph.aux(f) + '%'
    const reading = signed(f.voltage, te ? 2 : 3) + units
    const amount = te ? f.power.toFixed(2) + ' W' : f.emfA.toFixed(3) + ' mV'
    at('.mc-readout strong').textContent = reading
    at('.mc-readout span+span strong').textContent = amount
    at('.mc-readout small').textContent = s.pin
      ? t('原电压 ', 'Pinned ') + signed(sample({ ...s.pin, t: s.t }).voltage, 3) + units
      : te
        ? 'P = VI'
        : 'V = E(A) − E(B)'
    time.setAttribute(
      'aria-valuetext',
      pct(f.t) + ' · ' + primary + ' ' + reading + ' · ' + secondary + ' ' + amount,
    )
    panel.dataset.phase = Math.round(s.t * 10000)
    panel.dataset.selected = s.selected
    panel.dataset.stage = f.stage
    if (s.pin) {
      const prev = sample({ ...s.pin, t: s.t })
      at('.ec-delta output').textContent =
        'ΔV ' +
        signed(f.voltage - prev.voltage, 3) +
        units +
        (te ? '   ΔP ' + signed(f.power - prev.power) + ' W' : '')
    }
    const top = [
      signed(f.delta, 0) + ' K',
      te ? signed(f.current, 2) + ' A' : f.emfB.toFixed(2) + ' mV',
      te ? amount : reading,
    ]
    stat.forEach((el, i) => (el.textContent = top[i]))
    const color = (x) => 'hsl(' + (210 - 190 * clamp(te ? (x - 20) / 140 : x / 1600)) + ' 85% 67%)'
    const bar = at('.th-gradient')
    bar.style.background = 'linear-gradient(90deg,' + color(f.ta) + ',' + color(f.tb) + ')'
    bar.nextElementSibling.firstChild.textContent = 'A  ' + f.ta.toFixed(1) + ' °C'
    bar.nextElementSibling.lastChild.textContent = 'B  ' + f.tb.toFixed(1) + ' °C'
    const numbers = te
      ? [
          signed(f.voc) + ' V',
          f.qHot.toFixed(2) + ' / ' + f.qCold.toFixed(2) + ' W',
          (100 * f.efficiency).toFixed(2) + '%',
        ]
      : [amount, f.emfB.toFixed(3) + ' mV', '0 A']
    values.forEach((el, i) => (el.textContent = numbers[i]))
    const point = (el, x, y) => {
      el.style.left = x * 100 + '%'
      el.style.top = 92 - 80 * y + '%'
    }
    if (te) {
      const flow = at('.th-energy')
      flow.querySelector('span').textContent =
        t('热流 ', 'Heat ') + (f.delta > 0 ? 'A → B' : f.delta < 0 ? 'B → A' : '0 W')
      flow.querySelector('span+span').textContent =
        t('负载电流 ', 'Load I ') + (f.current > 0 ? 'p → n' : f.current < 0 ? 'n → p' : '0 A')
      flow.querySelector('i').style.width = 100 * f.efficiency + '%'
      flow.querySelector('b').style.left = 100 * f.limit + '%'
      flow.querySelector('output').textContent = t('电功率 ', 'Electrical ') + f.power.toFixed(2) + ' W'
      flow.querySelector('output+output').textContent =
        t('卡诺上限 ', 'Carnot ') + (100 * f.limit).toFixed(1) + '%'
      dots[1].hidden = true
      dots[0].hidden = f.open
      at('.th-chart svg').style.opacity = f.delta ? 1 : 0.15
      point(dots[0], Math.max(0, s.load) / 5, f.available ? f.power / f.available : 0)
    } else {
      at('.th-load output').textContent = f.same ? '0 mV' : 'C · mV'
      point(dots[0], f.ta / 1600, f.emfA / typeC(1600))
      point(dots[1], f.tb / 1600, f.emfB / typeC(1600))
    }
    const [lead, caption] = guide156(te, f, t)
    info.querySelector('b').textContent = lead
    info.querySelector('p').textContent = caption
    info.querySelector('small').textContent = pct(s.t)
    const active = cues.findLastIndex(
      (_, i) => s.t >= (te ? [0, 0.05, 0.3, 0.55, 0.85] : [0, 0.1, 0.34, 0.6])[i],
    )
    cues.forEach((_, i) => get('cue' + i).classList.toggle('active', i === active))
    at('.ec-focus output').textContent =
      (te
        ? s.selected < 80
          ? 'n  ·  e⁻'
          : 'p  ·  h⁺'
        : s.same || s.selected < 72
          ? 'W–5Re · e⁻'
          : 'W–26Re · e⁻') +
      '  #' +
      (s.selected + 1)
  }
  const hide = () => {
    if (document.hidden) pause()
  }
  document.addEventListener('visibilitychange', hide)
  status()
  update(true)
  return {
    frame(dt, w, h) {
      if (playing) {
        s.t = clamp(s.t + (dt * s.speed) / (te ? 16 : 13))
        if (s.t >= 1) pause()
      }
      const change = dirty || s.t !== frame?.t
      if (change) {
        frame = derive(s)
        refresh(frame)
        if (!wide) model.seek(frame.t)
      }
      if (!wide) draw(change)
      view.draw(frame, w, h)
      dirty = false
    },
    dispose() {
      document.removeEventListener('visibilitychange', hide)
      at('.mc-film video')?.pause()
      s.pose = v.capturePose()
      view.dispose()
      for (const k of ['phase', 'stage', 'selected']) delete panel.dataset[k]
      deck.classList.remove('mx-collapsed')
    },
  }
}
