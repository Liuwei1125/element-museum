import { gallery, bindGallery, titles, choices, symbols, charge } from './moments.js'
import { conduction155 } from './conduction155.js'
import { conductionFrame, conductionSample } from './conduction155-model.js'
import { selenium155 } from './selenium155.js'
import { seleniumFrame, seleniumSample } from './selenium155-model.js'
import { capacitor155 } from './capacitor155.js'
import { capacitorFrame, capacitorSample } from './capacitor155-model.js'
import { scope155, guide155 } from './charge-chart155.js'
import './charge155.css'

const clamp = (x) => Math.max(0, Math.min(1, x))
const fmt = (n, d = 3) =>
  Math.abs(n) < 0.5 * 10 ** -d ? (n === 0 ? '0' : n < 0 ? '−ε' : '+ε') : (n > 0 ? '+' : '') + n.toFixed(d)
const pc = (n) => Math.round(n * 100) + '%'
const xLabel = (n) => n.toFixed(2) + '×'
const instruments = {
  49: [conduction155, conductionFrame, conductionSample, 'drift', 'scatter', 'temperature', 0.38, [0.12]],
  34: [selenium155, seleniumFrame, seleniumSample, 'hole', 'intensity', 'light', 0.41, [0.09, 0.15, 0.6, 0.66]],
  73: [
    capacitor155,
    capacitorFrame,
    capacitorSample,
    'field',
    'resistance',
    'charge',
    0.585,
    [0.08, 0.4, 0.55],
  ],
}
export function charge155(env) {
  const { stage, panel, deck, lower, tr: t, show, icon, returnToLab, close, bench, state: r, canvas } = env
  const { id } = r,
    ito = id === 49,
    se = id === 34,
    ta = id === 73
  const [scene, derive, sample, alt, key, other, start, switches] = instruments[id]
  const { v, c, model, draw } = bench.load(id)
  const from = r.sourceId === id && r.sourcePhase != null
  const s = ((r.charge ??= {})[id] ??= {
    bias: 1,
    intensity: 1,
    scatter: 1,
    resistance: 1,
    spot: null,
    mode: 'all',
    speed: 1,
    seed: 0,
    selected: 0,
    ...(from ? r.labOptions?.charge?.settings : null),
    t: from ? clamp(r.sourcePhase) : start,
  })
  if (s.pose || (from && r.sourcePose)) v.restorePose(s.pose || r.sourcePose)
  else v.zoom = v.targetZoom = 1.01
  const modes = ['all', alt, 'trace']
  const names = [
    ito ? t('随机运动', 'Motion') : se ? t('光生载流子', 'Pairs') : t('两极储荷', 'Plates'),
    ito ? t('群体漂移', 'Drift') : se ? t('空穴接力', 'Vacancy') : t('介质电场', 'Field'),
    t('追踪', 'Track'),
  ]
  const cues = ito
    ? [
        [0.065, '无场', 'Off'],
        [0.17, '通电', 'Bias'],
        [0.325, '散射', 'Scatter'],
        [0.49, '升温', 'Heat'],
        [0.74, '蒸发', 'Dry'],
        [0.98, '终态', 'End'],
      ]
    : se
      ? [
          [0.04, '暗态', 'Dark'],
          [0.146, '激发', 'Excite'],
          [0.42, '漂移', 'Drift'],
          [0.66, '关光', 'Off'],
          [0.79, '衰减', 'Decay'],
        ]
      : [
          [0.04, '初态', 'Start'],
          [0.13, '充电', 'Charge'],
          [0.47, '断路', 'Hold'],
          [0.585, '放电', 'Drain'],
          [0.87, '余晖', 'Fade'],
        ]
  const add = (root, cls, html = '') => {
    const d = document.createElement('div')
    d.className = cls
    d.innerHTML = html
    root.append(d)
    return d
  }
  const btn = (k, txt, label = txt) =>
    '<button type="button" data-ec="' + k + '" aria-label="' + label + '">' + txt + '</button>'
  const at = (q) =>
    panel.querySelector(q) || lower.querySelector(q) || stage.querySelector(q) || deck.querySelector(q)
  const get = (k) => at('[data-ec="' + k + '"]')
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

  const heading = ito
    ? t('电子向哪边走？', 'Which way do electrons go?')
    : se
      ? t('光如何变成电流？', 'From light to current')
      : t('电荷穿过了介质吗？', 'Across the insulator?')
  const top = ito
    ? t('In₂O₃:Sn · 透明导电膜', 'ITO · Transparent film')
    : se
      ? t('a-Se · 横向光电导', 'a-Se · Photoconductivity')
      : t('Ta₂O₅ · 极性电容', 'Ta₂O₅ · Polar capacitor')
  const unit = ito
    ? t('相对散射率', 'Scattering rate')
    : se
      ? t('入射光强', 'Light level')
      : t('负载电阻 R / R₀', 'Load R / R₀')
  const sum = t('电流 I', 'Current I')
  const second = ito ? t('温升', 'Heating') : se ? t('入射光', 'Light') : t('储荷 Q', 'Charge Q')
  const read = ito
    ? [
        t('电子穿越中面 → / ←', 'Crossings → / ←'),
        t('平均位移 / 膜长', 'Mean shift / L'),
        t('位移标准差 / 膜长', 'Spread / L'),
      ]
    : se
      ? [
          t('过剩载流子', 'Excess pairs'),
          t('光生电子电流', 'Photo I · e⁻'),
          t('光生空穴电流', 'Photo I · h⁺'),
          t('暗电流', 'Dark I'),
        ]
      : [t('电场能', 'Field energy'), t('负载功率', 'Load power'), t('放电时间常数', 'Discharge τ')]
  const dirs = [
    ta ? t('介质 E', 'Oxide E') : t('电场 E', 'Field E'),
    ta ? t('引线 e⁻', 'Lead e⁻') : t('电子 e⁻', 'Drift e⁻'),
    ...(se ? [t('空穴 h⁺', 'Drift h⁺')] : []),
    ta ? t('引线 I', 'Lead I') : t('电流 I', 'Current I'),
  ]
  const range = (k, title, min, max, step) =>
    '<div class="mc-range"><label for="ec-' +
    k +
    '">' +
    title +
    '</label><output data-value="' +
    k +
    '"></output></div><input id="ec-' +
    k +
    '" data-ec="' +
    k +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '">'
  const pinName = t('锁定对照', 'Pin curve')
  const presets = ta
    ? []
    : [
        ['reverse', -1, t('反接', 'Reverse')],
        ['zero', 0, t('零偏压', 'Zero')],
        ['forward', 1, t('正接', 'Forward')],
      ]
  const formula = ito ? 'J = −ne⟨v⟩' : se ? 'ΔJ = e (μₙ Δn + μₚ Δp) E' : 'I = dQ / dt · U = Q² / 2C'
  const source = ta
    ? ['OpenStax', 'https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits']
    : [
        'MIT OpenCourseWare',
        'https://ocw.mit.edu/courses/6-012-microelectronic-devices-and-circuits-fall-2009/a37c73e7fcff4bcb5c5f1177e12d0891_MIT6_012F09_lec01.pdf#page=24',
      ]
  const notes = ito
    ? t(
        '薄膜用弛豫时间模型。青色电子的随机运动示意散射与热运动，简并导体的微观速度也与费米分布有关。漂移刻意放大。周期边界下追踪展开位移，穿越次数含重复。',
        'A relaxation-time model. Random paths illustrate scattering and thermal motion. Fermi statistics also matter in a degenerate film. Drift is exaggerated. Displacement is unwrapped and repeated crossings count.',
      )
    : se
      ? t(
          '非晶硒受外加偏压。蓝色电子和金色空穴分层表示能量，空位接力是局部占据示意。均匀响应下移动等通量光斑只改变产生位置。曲线按一阶寿命计算，示踪粒子独立取样。',
          'Biased amorphous selenium. The two layers show energy. Vacancy steps illustrate local occupancy. In a uniform film sweeping a constant flux moves the source only. First-order kinetics drives the curves, with separate sample paths.',
        )
      : t(
          '引线中显示电子净漂移。绝缘层内变化的电场对应位移电流，理想介质漏电为零。左极为正时向右充电为正，放电时间常数为 RC。灯丝亮度按负载热响应示意。',
          'Drift is in the leads. A changing field in ideal oxide gives displacement current without leakage. Rightward charging current is positive. The discharge time constant is RC. Filament glow illustrates thermal lag.',
        )
  panel.innerHTML = `
<div class="mc-quick">${charge.map((z) => '<button data-fast="' + z + '" aria-pressed="' + (z === id) + '">' + symbols[z] + '<small>' + t(...titles[z]) + '</small></button>').join('')}</div>
<div class="mc-header mw-split"><div><div class="mw-kicker">${top}</div><h3>${heading}</h3></div>${btn('wide', icon('ScanEye'), t('展开微观视野', 'Expand model'))}</div>
<div class="ec-directions"><div class="mw-split"><small>${t('净方向 · 材料坐标', 'Net motion · Material axis')}</small><small>−x　|　+x</small></div>
<section>${dirs.map((d) => '<span>' + d + '<b></b></span>').join('')}</section></div>
${range('bias', ta ? t('充电电压', 'Supply voltage') : t('偏压', 'Applied bias'), ta ? 0 : -100, 100, 5)}
${ta ? '' : '<div class="mc-controls ec-polar">' + presets.map(([k, , name]) => btn(k, name)).join('') + '</div>'}
${range('drive', unit, ito ? 100 : se ? 0 : 50, ito ? 300 : se ? 100 : 200, ito ? 10 : 5)}
${se ? range('spot', t('光斑位置', 'Spot position'), 0, 100, 1) : ''}
<div class="mc-controls ec-actions">${btn('go', ito ? t('通电除雾', 'Run film') : se ? t('发射光脉冲', 'Pulse light') : t('充放电', 'Cycle'))}${ito ? btn('again', t('重采样', 'Resample')) : se ? btn('auto', t('自动扫光', 'Sweep')) : btn('drain', t('接通负载', 'Drain'))}${btn('pin', pinName)}</div>
<div class="ec-delta" hidden><output></output>${btn('restore', t('恢复', 'Restore'))}</div>
<div class="mc-controls mc-mode">${modes.map((k, i) => btn(k, names[i])).join('')}</div>
<div class="ec-focus" hidden>${btn('prev', '−', t('上一个粒子', 'Previous tracer'))}<output></output>${btn('next', '+', t('下一个粒子', 'Next tracer'))}</div>
<div class="mc-note"><div class="mw-split"><b></b><small></small></div><p></p></div>
<div class="mc-read">${read.map((x) => '<span>' + x + '</span><output></output>').join('')}</div>
<div class="mc-links">${returnToLab ? btn('apply', t('回剧场看这一刻', 'Take to lab') + ' ↗') : ''}${btn('atom', symbols[id] + ' · ' + t('原子结构', 'Atom') + ' ↗')}</div>
<details class="mc-explain"><summary>${t('如何读图与理解模型', 'Reading the model')}</summary><strong>${formula}</strong><p>${notes}</p>
<p>${t('箭头表示材料轴上的方向，随镜头旋转仍按初始坐标读。横轴为教学进度，中线为零。读数独立归一化，ε 表示绝对值不足末位一半。改变参数会重算全程，紫色虚线保留原电流。', 'Directions use the original material axis even as you orbit. Time is illustrative. The midline is zero. Readings are individually normalised. ε marks values below rounding precision. Settings recalculate the full run. Violet dashes retain the pinned current.')}</p>
<a href="${source[1]}" target="_blank" rel="noopener">${source[0]} ↗</a></details>
<details><summary>${t('全部 ' + choices.length + ' 组实验', 'All ' + choices.length + ' experiments')}</summary>${gallery(id, t)}</details>`
  lower.innerHTML = `
<div class="mc-readout"><span>${sum}<strong></strong></span><span>${second}<strong></strong></span><small></small></div>
<div class="mc-timeline"><div class="mc-plot"></div><i><b></b><b></b></i><input type="range" min="0" max="1000" value="${Math.round(s.t * 1000)}" data-ec="time" aria-label="${t('教学进度', 'Teaching time')}"></div>
<div class="mc-play">${btn('play', icon('Play'), t('播放或暂停', 'Play or pause'))}${btn('rewind', icon('RotateCcw'), t('回到开头', 'Rewind'))}<div class="mc-chapters">${cues.map(([, zh, en], i) => btn('cue' + i, t(zh, en))).join('')}</div>${btn('speed', s.speed + '×', t('倍速', 'Speed'))}</div>`
  bindGallery(panel, id, show)
  for (const el of panel.querySelectorAll('[data-fast]'))
    el.onclick = () => {
      if (+el.dataset.fast !== id) show('reaction', { id: +el.dataset.fast })
    }
  const needle = at('.mc-timeline i'),
    time = get('time'),
    info = at('.mc-note')
  const arrows = panel.querySelectorAll('.ec-directions b'),
    values = panel.querySelectorAll('.mc-read output')
  function setting(k, n, label) {
    const input = get(k)
    input.value = Math.round(n * 100)
    input.setAttribute('aria-valuetext', label)
    at('[data-value="' + k + '"]').textContent = label
  }
  function settings() {
    const { bias, scatter, resistance, intensity, spot, seed } = s
    return { bias, scatter, resistance, intensity, spot, seed }
  }
  function update(changed = false) {
    dirty = true
    lens.innerHTML = t('微观示意', 'MODEL') + '<b>' + names[modes.indexOf(s.mode)] + '</b>'
    hint.textContent =
      s.mode === 'trace' ? '#' + (s.selected + 1) + ' · ' + t('拖动旋转 · 滚轮缩放', 'Orbit · Zoom') : pick
    for (const k of modes) press(k, s.mode === k)
    at('.ec-focus').hidden = s.mode !== 'trace'
    setting('bias', s.bias, (s.bias > 0 ? '+' : '') + pc(s.bias))
    setting('drive', s[key], se ? pc(s[key]) : xLabel(s[key]))
    for (const [k, n] of presets) press(k, s.bias === n)
    if (se) press('auto', s.spot === null)
    if (ito) get('again').textContent = t('换样本 ', 'Sample ') + '#' + (s.seed + 1)
    press('pin', !!s.pin)
    get('pin').textContent = s.pin ? t('清除对照', 'Unpin') : pinName
    at('.ec-delta').hidden = !s.pin
    if (changed) {
      model.setCharge(s)
      graph = scope155(sample, s, other, switches)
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
  for (const [input, k] of [['drive', key], ['bias', 'bias'], ...(se ? [['spot', 'spot']] : [])])
    get(input).oninput = () => {
      s[k] = +get(input).value / 100
      update(true)
    }
  for (const [k, n] of presets)
    get(k).onclick = () => {
      s.bias = n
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
  if (ito)
    get('again').onclick = () => {
      s.seed = (s.seed + 1) % 100
      update(true)
    }
  if (se)
    get('auto').onclick = () => {
      s.spot = null
      update(true)
    }
  if (ta)
    get('drain').onclick = () => {
      seek(0.55)
      play()
    }
  for (const m of modes)
    get(m).onclick = () => {
      s.mode = m
      update()
    }
  for (const [i, [u]] of cues.entries()) get('cue' + i).onclick = () => seek(u)
  for (const [k, d] of [
    ['prev', -1],
    ['next', 1],
  ])
    get(k).onclick = () => {
      const n = frame?.total ?? 144
      for (let j = 0; j < n; j++) {
        s.selected = (s.selected + n + d) % n
        if (!se || !frame?.activeCount || frame.pairs[s.selected].active) break
      }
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
        { mode, selected, speed, t: q } = s
      close()
      returnToLab(id, q, pose, { charge: { q, settings: { ...settings(), mode, selected, speed } } })
    }
  function refresh(f) {
    const tick = Math.round(s.t * 1000)
    time.value = tick
    needle.style.left = s.t * 100 + '%'
    needle.firstChild.style.top = graph.y(f.current)
    needle.lastChild.style.top = graph.y(f[other])
    const reading = fmt(f.current),
      amount = f[other].toFixed(3)
    at('.mc-readout strong').textContent = reading
    at('.mc-readout span+span strong').textContent = amount
    at('.mc-readout small').textContent = s.pin
      ? t('虚线 · 原电流', 'Pinned I') + ' ' + fmt(sample({ ...s.pin, t: s.t }).current)
      : ito
        ? 'J = −ne⟨v⟩'
        : se
          ? 'I = I₀ + Iₙ + Iₚ'
          : 'I = dQ / dt'
    time.setAttribute('aria-valuetext', pc(f.t) + ' · ' + sum + ' ' + reading + ' · ' + second + ' ' + amount)
    panel.dataset.phase = Math.round(s.t * 10000)
    panel.dataset.selected = s.selected
    panel.dataset.stage = f.stage
    if (s.pin) {
      const prev = sample({ ...s.pin, t: s.t })
      at('.ec-delta output').textContent = 'Iₐ ' + fmt(prev.current) + '   ΔI ' + fmt(f.current - prev.current)
    }
    if (se) setting('spot', f.spot, (s.spot === null ? t('自动 ', 'Auto ') : '') + pc(f.spot))
    const drift = se ? f.electronCurrent : f.current
    const directions = [f.field, -drift, ...(se ? [f.holeCurrent] : []), f.current]
    arrows.forEach((el, i) => {
      const a = directions[i]
      el.textContent = a > 0 ? '⟶' : a < 0 ? '⟵' : '0'
      el.dataset.dir = Math.sign(a)
    })
    const numbers = ito
      ? [f.lr + ' / ' + f.rl, fmt(f.mean), f.rms.toFixed(3)]
      : se
        ? [f.density.toFixed(3), fmt(f.electronCurrent), fmt(f.holeCurrent), fmt(f.darkCurrent)]
        : [f.energy.toFixed(3), f.power.toFixed(3), f.tau.toFixed(4)]
    values.forEach((el, i) => (el.textContent = numbers[i]))
    const [lead, caption] = guide155(id, f, t)
    info.querySelector('b').textContent = lead
    info.querySelector('p').textContent = caption
    info.querySelector('small').textContent = pc(s.t)
    const active = cues.findLastIndex(
      (_, i) =>
        s.t >=
        (ito
          ? [0, 0.12, 0.245, 0.45, 0.6, 0.91]
          : se
            ? [0, 0.09, 0.19, 0.66, 0.76]
            : [0, 0.08, 0.4, 0.55, 0.77])[i],
    )
    cues.forEach((_, i) => get('cue' + i).classList.toggle('active', i === active))
    at('.ec-focus output').textContent =
      (se ? t('载流子对', 'Pair') : 'e⁻') +
      ' #' +
      (s.selected + 1) +
      ' · ' +
      (ito
        ? 'Δx/L ' + fmt(f.selectedX)
        : se
          ? f.pairs[s.selected].active
            ? t('可见', 'Visible')
            : t('当前未激活', 'Inactive')
          : s.selected < f.total / 2
            ? t('左引线', 'Left lead')
            : t('右引线', 'Right lead'))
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
        s.t = clamp(s.t + (dt * s.speed) / (ito ? 15 : 13))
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
      s.pose = v.capturePose()
      view.dispose()
      for (const k of ['phase', 'stage', 'selected']) delete panel.dataset[k]
      deck.classList.remove('mx-collapsed')
    },
  }
}
