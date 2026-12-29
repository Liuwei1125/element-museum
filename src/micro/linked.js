import { bubbles } from './bubbles.js'
import { magnesium, mgEvents } from './burn-mg.js'
import { potassium, potassiumPhase } from './burst-k.js'
import { precipitate } from './precipitate.js'
import { bismuthScene, biFilm } from './bismuth.js'
import {
  gallery,
  bindGallery,
  moments,
  momentIndex,
  titles,
  entry,
  windows,
  slowNames,
  focusNames,
  balance,
} from './moments.js'
import { evidence } from './reference.js'
import { s } from '../experiments/energy.js'
import { elements } from '../data/elements-records.ts'
import { exhibits, stepsOf } from './exhibits151.js'
import { probePanel, macroProbe } from './probe151.js'
import { defaultOrigin } from './plume151-model.js'
import './linked.css'

const scenes = { 12: magnesium, 19: potassium, 82: precipitate, 51: precipitate, 83: bismuthScene }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const tick = (t) => Math.round(t * 10000)
const standardModes = ['all', 'charge', 'matter']
const rates = [1, 0.5, 0.25, 0.125]
const references = {
  12: [
    'https://chemed.chem.purdue.edu/demos/demosheets/10.2.html',
    'Purdue · Mg + O₂',
    '镁与氧的主要反应以形式电荷表示，产物中的离子属于固体晶格。亮区、晶格和烟尘各用不同尺度。四电子是净收支，亮带不描绘单个电子的飞行。',
    'Formal half-reactions for the main oxidation. The ions belong to a solid lattice. Glare, crystallites and fume use different scales. The four-electron count is a net balance.',
  ],
  19: [
    'https://pubmed.ncbi.nlm.nih.gov/25698335/',
    'Mason et al. · Nature Chemistry',
    '早期界面电荷分离、快速产气、热量与点燃都可能影响宏观表现。高速研究使用的是液态钠钾合金，不能直接推出这块纯钾的爆炸路径或时间。A、B 标记氢核身份。',
    'Charge separation, rapid gas evolution, heat and ignition can all matter. High-speed evidence for liquid NaK cannot establish the exact mechanism or timing for this piece of potassium. A and B identify H nuclei.',
  ],
  82: [
    'https://edu.rsc.org/exhibition-chemistry/golden-rain/2000048.article',
    'RSC · Golden rain',
    '净离子式省略旁观离子和溶液中的络合平衡。金色晶片是碘化铅。放大的 I–Pb–I 层与下方晶片采用不同尺度。',
    'Spectator ions and solution complexes are omitted. The enlarged I–Pb–I layer and the gold-coloured lead iodide flakes have separate scales.',
  ],
  51: [
    'https://studiumchemie.cz/experiment/srazeni-sulfidu-kovu/',
    'Charles University · Sulfides',
    '颗粒、絮团和液流使用相对尺度。青色点示踪流体。没有确定酸度、配体和硫源，无法指定唯一的溶液反应路径。',
    'Tracer points follow the fluid. Acidity, ligands and sulfur source would be needed to specify a solution reaction.',
  ],
  83: [
    'https://ocw.mit.edu/courses/8-231-physics-of-solids-i-fall-2006/resources/8-231f06/',
    'MIT · Bismuth',
    '晶体已在熔体内长成。薄膜视图采用示例折射率 2.1，显示光程差 2nd cos θₜ。忽略吸收、色散和反射相移，色彩只作示意。晶格视图是独立的低温 A7 结构例子。',
    'The crystal has already formed in the melt. Optical path difference is 2nd cos θₜ with illustrative n = 2.1. Absorption, dispersion and reflection phases are omitted. The A7 lattice is a separate low-temperature example.',
  ],
}
function plot(id, hit, config, state) {
  const signal = config
    ? (t) => config.line(t, state.value, state.origin)
    : (t) =>
        id === 12
          ? mgEvents(t).light
          : id === 19
            ? potassiumPhase(t, hit).flash
            : id === 82
              ? s(t, 0.115, 0.313)
              : id === 51
                ? s(t, 0.061, 0.36)
                : s(t, 0.352, 0.964)
  const path = Array.from({ length: 501 }, (_, i) => i + ' ' + (22 - signal(i / 500) * 17).toFixed(2)).join(
    ' L',
  )
  return (
    '<svg viewBox="0 0 500 24" preserveAspectRatio="none" aria-hidden="true"><path d="M' +
    path +
    ' L500 24H0Z" fill="currentColor" opacity=".12"/><path d="M' +
    path +
    '" stroke="currentColor" vector-effect="non-scaling-stroke" fill="none"/></svg>'
  )
}
export function linkedScene(env) {
  const { deck, stage, lower, panel, bench, state: r, tr, icon, show, returnToLab, close } = env
  const id = r.id,
    fire = id === 12 || id === 19,
    bi = id === 83
  const config = exhibits[id],
    dim = fire || config?.dim
  const title = tr(...titles[id]),
    [half, formula, amount, atoms] = config
      ? [[], config.formula, 0, config.atom.map((z) => [z, 0])]
      : balance[id]
  const { v, c, model, draw } = bench.load(id)
  const initial = r.sourceId === id
  if (initial && id === 19 && r.throwPose) model.handle.drop(r.throwPose.point, r.throwPose.velocity)
  const hit = id === 19 ? model.handle.hitTime : 0
  const rows = config ? stepsOf(config) : moments(id, hit)
  const [a, b, rate] = config?.window ?? windows[id]
  // Separate the selected stoichiometric unit from the much wider light pulse.
  const start = id === 12 ? 0.365 : hit,
    end = id === 12 ? 0.507 : 0.3
  const replayRange = config ? config.cue.slice(1) : id === 12 ? [0.307, 0.592] : [0.74 * hit, 0.512]
  const states = (r.linkStates ??= {})
  const state = (states[id] ??= {
    t: (initial ? r.sourcePhase : null) ?? config?.start ?? entry[id],
    value:
      (initial ? r.labOptions?.value : null) ??
      (initial && id === 39 && r.sourcePhase != null ? 0.5 : config?.value),
    origin: (initial ? r.labOptions?.origin : null) ?? defaultOrigin,
    focus: 'all',
    angle: 36,
    film: null,
    rate: 1,
  })
  r.low ??= true
  if (state.pose || (initial && r.sourcePhase != null && r.sourcePose))
    v.restorePose(state.pose || r.sourcePose)
  else v.zoom = v.targetZoom = config?.zoom ?? { 12: 1.44, 19: 1.11, 51: 1.41, 82: 1.16, 83: 1.14 }[id]
  const add = (into, cls, text = '') => {
    const e = document.createElement('div')
    e.className = cls
    e.innerHTML = text
    into.append(e)
    return e
  }
  const tag = (cls) => add(stage, 'mx-tag ' + (cls || ''))
  const modes = id === 19 ? [...standardModes, 'bubbles'] : standardModes
  const mount = (f) =>
    (f === 'bubbles' ? bubbles : (config?.view ?? scenes[id]))({
      ...env,
      id,
      state,
      tag,
      onPick: (f) => {
        pause()
        if (config) changeProbe(f)
        else focus(f)
      },
    })
  let api = mount(state.focus)
  let playing = false,
    slow = false,
    replay = false,
    dirty = true,
    previous = -1,
    lastStep = -1,
    ref
  const btn = (key, name, aria = name) =>
    '<button data-mx="' + key + '" aria-label="' + aria + '">' + name + '</button>'
  const select = (name) => panel.querySelector(name) || lower.querySelector(name) || stage.querySelector(name)
  const get = (key) => select('[data-mx="' + key + '"]')
  const label = (k, a) => get(k).setAttribute('aria-pressed', String(a))
  const resetName = tr('复位视角', 'Reset view')
  const modelName = tr('宏观模拟', 'MACRO')
  c.setAttribute('aria-label', title + ' · ' + modelName)
  add(deck, 'mw-legend', modelName + '<b>' + title + '</b>')
  const cap = add(stage, 'mw-legend', tr('微观示意', 'MODEL') + '<b></b>').lastChild
  add(stage, 'mx-reset', btn('reset', icon('RotateCcw'), resetName))
  const hint = add(stage, 'mw-hint')
  const bar = add(deck, 'mx-lens')
  const zoom = () => {
    const before = v.targetZoom
    v.targetZoom = before >= 1.9 ? 1 : id === 12 ? 2.5 : 2
    v.dirty = true
  }
  const near = document.createElement('button')
  near.innerHTML = icon('ScanEye')
  near.title = tr('切换局部特写', 'Toggle close-up')
  near.setAttribute('aria-label', near.title)
  near.onclick = zoom
  bar.append(near)
  const refInfo = config?.ref ?? references[id]
  const titleShort = tr('实验联动', 'LINKED EXHIBIT')
  const refButton = id === 51 || bi ? tr('实物对照', 'View photo') : tr('实拍对照', 'View film')
  const names = (config?.modes ?? focusNames[id]).map((x) => tr(...x))
  if (id === 19) names.push(tr('气泡水冠', 'Bubbles'))
  const signal = config
    ? tr(...config.signal)
    : fire
      ? id === 12
        ? tr('白热', 'Glare')
        : tr('闪光', 'Flash')
      : bi
        ? tr('露出', 'Exposure')
        : id === 82
          ? tr('生长', 'Growth')
          : tr('聚集', 'Clustering')
  const body = tr('模型相位', 'Model phase')
  const explain = tr('机制与来源', 'Model and sources')
  panel.innerHTML =
    gallery(id, tr) +
    `
 <div class="mx-header"><div><div class="mw-kicker">${titleShort} / ${id}</div><h3>${title}</h3></div>${!config || config.film ? btn('real', refButton) : ''}</div>
 ${id === 19 ? btn('lightK', tr('观察钾焰谱线 ↗', 'Inspect potassium lines ↗')) : ''}
 <div class="mx-source" hidden></div>
 <div class="mx-story"><div class="mw-split"><b></b><output></output></div><p></p></div>
 <div class="mx-focus">${names.map((v, i) => btn(modes[i], v)).join('')}</div>
 ${
   bi
     ? `<div class="mx-optics">
 <label>${tr('入射角', 'Incidence')}<output></output><input type="range" min="5" max="68" value="${state.angle}" data-mx="angle"></label>
 <label>${tr('示例膜厚', 'Example film')}<output></output><input type="range" min="0" max="220" step="1" data-mx="filmDepth"></label>
 <div class="mw-split">${btn('natural', tr('跟随出液', 'Follow lift'))}<output></output></div></div>`
     : ''
 }
 ${config ? probePanel(id, config, state, tr) : ''}
 <div class="mx-ledger">
 <div class="mw-split" ${config ? 'hidden' : ''}><b>${fire ? tr('净电子收支', 'Net electron balance') : id === 82 ? tr('净离子式', 'Net ionic equation') : tr('材料', 'Material')}</b><small>${fire ? tr('每组', 'Per unit') + ' · ' + amount + ' e⁻' : id === 82 ? '1 ∶ 2' : bi ? 'Bi · A7' : '2 ∶ 3'}</small></div>
 ${half.map((line, i) => '<div class="mx-half"><small>' + (i ? tr('还原', 'Reduction') : tr('氧化', 'Oxidation')) + '</small><span>' + line.replace(/(\de⁻)/, '<em>$1</em>') + '</span></div>').join('')}
 <strong>${formula}</strong>
 <p class="mx-note"></p>
 ${fire ? `<div class="mx-led"><i></i><span></span></div><div class="mx-replay">${btn('transfer', icon('Play') + tr('慢看电子转移', 'Replay charge transfer'), tr('慢看电子转移', 'Replay charge transfer'))}</div>` : ''}
 </div>
 <div class="mx-actions">${dim ? btn('low', icon('Sun') + tr('减光', 'Dim'), tr('减光', 'Dim')) : ''}${btn('wide', tr('放大微观', 'Expand model'))}</div>
 ${returnToLab ? '<div class="mx-back">' + btn('apply', tr('回实验剧场看这一刻', 'Take this moment to the lab') + ' ↗') + '</div>' : ''}
 <details class="mx-extra"><summary>${explain}</summary><p>${tr(refInfo[2], refInfo[3])}</p><a target="_blank" rel="noopener" href="${refInfo[0]}">${refInfo[1]} ↗</a></details>
 <div class="mx-atoms">${atoms.map(([z, q]) => btn('atom' + z, elements[z - 1].symbol + { '-1': '⁻', 0: '', 1: '⁺', 2: '²⁺' }[q] + ' ↗')).join('')}<span>${tr('孤立物种', 'Isolated species')}</span></div>`
  lower.innerHTML = `<div class="mx-chapters">${rows.map((row, i) => btn('m' + i, '<small>0' + (i + 1) + '</small>' + tr(...row.title), tr(...row.title))).join('')}</div>
 <div class="mx-player">${btn('play', icon('Play'), tr('播放', 'Play'))}${btn('rewind', icon('RotateCcw'), tr('回到开头', 'Rewind'))}
 <div class="mx-trace">${plot(id, hit, config, state)}<i></i><input type="range" min="0" max="10000" step="1" data-mx="time" aria-label="${body}"></div>
 ${btn('speed', state.rate + '×', tr('切换倍速', 'Playback rate'))}${btn('slow', tr(...(config?.slow ?? slowNames[id])))}</div>
 <div class="mx-info"><small>${signal} · ${tr('模拟曲线', 'Model curve')}</small><span></span><output></output></div>`
  bindGallery(panel, id, show)
  if (id === 19) get('lightK').onclick = () => show('spectra', { gas: 'k' })
  const progress = select('.mx-trace i'),
    clock = get('time'),
    story = select('.mx-story')
  if (returnToLab)
    get('apply').onclick = () => {
      const pose = v.capturePose()
      close()
      returnToLab(id, state.t, pose, config ? { value: state.value, origin: state.origin } : undefined)
    }
  const read = select('.mx-info output'),
    notice = select('.mx-info span'),
    led = select('.mx-led'),
    note = select('.mx-note')
  const status = () => {
    const p = playing ? tr('暂停', 'Pause') : tr('播放', 'Play')
    get('play').innerHTML = icon(playing ? 'Pause' : 'Play')
    get('play').setAttribute('aria-label', p)
    label('play', playing)
    label('slow', slow)
    if (config) {
      label('guide', replay)
      get('guide').textContent = replay ? tr('暂停回放', 'Pause replay') : tr(...config.action)
    }
    if (fire) {
      label('transfer', replay)
      const labelText = replay ? tr('暂停回放', 'Pause replay') : tr('慢看电子转移', 'Replay charge transfer')
      get('transfer').innerHTML = icon(replay ? 'Pause' : 'Play') + labelText
      get('transfer').setAttribute('aria-label', labelText)
    }
    get('speed').textContent = replay ? '½×' : slow ? '1/' + Math.round(1 / rate) + '×' : state.rate + '×'
    notice.textContent = replay
      ? config
        ? tr('导览', 'Replay')
        : tr('电子收支', 'Charge')
      : slow
        ? tr('局部慢放', 'Slow detail')
        : ref?.playing
          ? ref.independent
            ? tr('独立实拍', 'Separate film')
            : tr('跟随实拍', 'Film clock')
          : tr('教学时间', 'Model time')
  }
  function pause() {
    playing = slow = replay = false
    ref?.stop()
    status()
  }
  function seek(t) {
    state.t = clamp(t, 0, 1)
    dirty = true
  }
  function rewind() {
    pause()
    seek(0)
  }
  function play() {
    if (playing) {
      pause()
      return
    }
    pause()
    if (state.t >= 1) seek(0)
    playing = true
    status()
  }
  function focus(f) {
    if ((f === 'bubbles') !== (state.focus === 'bubbles')) {
      api.dispose()
      for (const el of stage.querySelectorAll('.mx-tag')) el.remove()
      api = mount(f)
    }
    cap.parentNode.firstChild.textContent =
      f === 'bubbles' ? tr('界面近景示意', 'INTERFACE') : tr('微观示意', 'MODEL')
    hint.textContent =
      [51, 82].includes(id) && f !== 'charge'
        ? f === 'matter'
          ? tr('再点取消 · 拖动旋转', 'Tap to release · Drag to orbit')
          : tr('轻点追踪 · 拖动旋转', 'Tap to track · Drag to orbit')
        : tr('拖动旋转 · 缩放观察', 'Drag to orbit · Zoom')
    state.focus = f
    for (const mode of modes) label(mode, mode === f)
    if (config) {
      note.textContent = tr(...config.notes[modes.indexOf(f)])
      if ([1, 26, 39, 48, 79].includes(id))
        hint.textContent = tr('轻点探索 · 拖动旋转', 'Tap to explore · Drag to orbit')
      dirty = true
      return
    }
    note.textContent = tr(
      ...{
        12: {
          all: ['亮区、烟尘与晶格使用不同尺度。', 'The hot zone, fume and lattice use different scales.'],
          charge: [
            '青色光点由镁侧淡出、在氧侧显现。每个 Mg 计失 2e⁻，每个氧计得 2e⁻。光点不代表单个电子。',
            'Cyan fades at Mg and builds at O. Each Mg loses 2e⁻ and each O gains 2e⁻. Dots illustrate redistribution.',
          ],
          matter: [
            '追踪橙色的氧，从 O₂ 到固体中带形式电荷的氧位点。',
            'Follow oxygen from O₂ into oxide sites in the solid.',
          ],
        },
        19: {
          bubbles: [
            '这里放大气液界面，观察气泡、水冠和落滴。一个气泡含有大量分子，大小和数目均为示意。',
            'Gas pockets contain many molecules. This view illustrates bubbles, a liquid crown and falling spray at a different scale.',
          ],
          all: [
            '高速研究中的钠钾合金与这里的纯钾条件不同。',
            'High-speed studies on liquid NaK have different conditions from this potassium exhibit.',
          ],
          charge: [
            '每个 K 计失 1e⁻。光场表示电荷重排，轨迹与时间仅为示意。',
            'Each K loses 1e⁻. The glow illustrates charge redistribution. Paths and time are schematic.',
          ],
          matter: [
            '青色 A 与金色 B 是两个被追踪的氢核，各来自一个水分子。',
            'Hydrogen nuclei A and B come from separate water molecules.',
          ],
        },
        82: {
          all: [
            'PbI₂ 为金色晶体。结晶过程不需要电子转移。',
            'Gold-coloured PbI₂ crystallizes without a redox step.',
          ],
          charge: [
            '紫色为 I 位点，青色为 Pb 位点，层距已放大。',
            'Violet marks I, cyan marks Pb. Separation is exaggerated.',
          ],
          matter: ['跟随同一片晶体，观察翻转和沉降。', 'Follow one platelet as it tumbles and sinks.'],
        },
        51: {
          all: ['橙色表示悬浮的固体硫化锑。', 'Orange denotes suspended solid antimony sulfide.'],
          charge: [
            '青色标记液流，无法据此区分具体离子。',
            'Cyan tracers show liquid flow. No specific ion is assigned.',
          ],
          matter: ['对照一团固体与周围细粒的移动。', 'Compare one aggregate with the fine particles nearby.'],
        },
        83: {
          all: [
            '凹阶和颜色分别来自晶体形貌与表层光学效应。',
            'Step geometry and surface colour have different origins.',
          ],
          charge: [
            '薄膜已放大。蓝光线与金光线区分两条反射路径。',
            'Cyan and gold distinguish reflected paths. Film thickness is enlarged.',
          ],
          matter: [
            '低温 A7 结构参考，连线只标示近邻。',
            'Low-temperature A7 reference. Lines show nearest neighbours.',
          ],
        },
      }[id][f],
    )
    dirty = true
  }
  for (const mode of modes)
    get(mode).onclick = () => {
      if (replay) pause()
      focus(mode)
    }
  focus(state.focus)
  const probe = config
    ? macroProbe({
        c,
        deck,
        v,
        model,
        id,
        state,
        changeProbe,
        tr,
        release() {
          pause()
          seek(0.62)
          playing = replay = true
          status()
        },
      })
    : null
  function changeProbe(value, origin) {
    pause()
    state.value = clamp(id === 48 ? Math.round(value * 4) / 4 : value, 0, 1)
    if (origin) {
      state.origin = origin
      seek(0.07)
    }
    if (id === 39) seek(0.575)
    select('.mx-trace svg').outerHTML = plot(id, hit, config, state)
    dirty = true
  }
  if (config) {
    get('probe').oninput = (e) => changeProbe(+e.target.value / 1000)
    for (const b of panel.querySelectorAll('[data-dot]')) b.onclick = () => changeProbe(+b.dataset.dot / 4)
    get('guide').onclick = () => {
      if (replay) return pause()
      pause()
      seek(replayRange[0])
      focus(config.cue[0])
      playing = replay = true
      status()
    }
  }
  for (const [z, q] of atoms) get('atom' + z).onclick = () => show('atom', { z, q })
  for (const [i, row] of rows.entries())
    get('m' + i).onclick = () => {
      pause()
      seek(row.at)
    }
  get('reset').onclick = () => {
    api.reset()
    dirty = true
  }
  get('rewind').onclick = rewind
  get('play').onclick = v.onPlay = play
  get('speed').onclick = () => {
    if (slow || ref.playing || replay) pause()
    state.rate = rates[(rates.indexOf(state.rate) + 1) % rates.length]
    status()
  }
  get('slow').onclick = () => {
    if (slow) return pause()
    pause()
    seek(a)
    playing = slow = true
    status()
  }
  if (fire)
    get('transfer').onclick = () => {
      if (replay) return pause()
      pause()
      seek(replayRange[0])
      focus('charge')
      playing = replay = true
      status()
    }
  get('wide').onclick = () => {
    if (ref.active && !deck.classList.contains('mx-collapsed')) get('real').click()
    const wide = deck.classList.toggle('mx-collapsed')
    label('wide', wide)
    get('wide').textContent = wide ? tr('恢复双屏', 'Split view') : tr('放大微观', 'Expand model')
  }
  clock.oninput = () => {
    pause()
    seek(+clock.value / 10000)
  }
  const setLow = () => {
    if (!dim) return
    label('low', r.low)
    deck.classList.toggle('mx-dim', r.low)
    if (id === 12) model.setND(r.low ? 0.245 : 0)
    dirty = true
  }
  if (dim)
    get('low').onclick = () => {
      r.low = !r.low
      setLow()
    }
  setLow()
  if (bi) {
    get('angle').oninput = (e) => {
      state.angle = +e.target.value
      focus('charge')
    }
    get('filmDepth').oninput = (e) => {
      state.film = +e.target.value
      focus('charge')
    }
    get('natural').onclick = () => {
      state.film = null
      state.angle = 36
      get('angle').value = 36
      dirty = true
    }
  }
  ref =
    config && !config.film
      ? { manual() {}, stop() {}, dispose() {}, frame() {} }
      : evidence({ id, tr, deck, panel, icon, hit, pause, follow: seek })
  get('real')?.addEventListener('click', () => {
    if (deck.classList.contains('mx-collapsed')) get('wide').click()
  })
  let filmOn = false
  const onHidden = () => {
    if (document.hidden) pause()
  }
  document.addEventListener('visibilitychange', onHidden)
  status()
  function sync() {
    const t = state.t,
      i = momentIndex(rows, t)
    if (i !== lastStep) {
      lastStep = i
      cap.textContent = story.querySelector('b').textContent = tr(...rows[i].title)
      story.querySelector('p').textContent = tr(...rows[i].body)
      story.querySelector('output').textContent = '0' + (i + 1) + ' / 0' + rows.length
      rows.forEach((_, j) => label('m' + j, i === j))
    }
    panel.dataset.phase = tick(t)
    panel.dataset.event = i
    clock.value = tick(t)
    progress.style.left = t * 100 + '%'
    read.textContent = (t * 10).toFixed(3) + ' / 10 s'
    if (fire) {
      const e = id === 12 ? mgEvents(t).electrons : t >= 0.3 ? 2 : 0
      const prep = t < start
      const transfer = id === 12 ? s(t, start, end) : potassiumPhase(t, hit).exchange
      led.firstChild.style.setProperty('--level', transfer * 100 + '%')
      led.lastChild.textContent = prep
        ? tr('本组反应前', 'Before exchange')
        : t < end
          ? tr('电荷重排示意', 'Redistribution')
          : tr('本组净转移', 'Net transfer') + ' · ' + e + ' e⁻'
    }
    if (bi) {
      const { d, delay } = biFilm(t, state.film, state.angle)
      const [ang, depth, opd] = panel.querySelectorAll('.mx-optics output')
      ang.textContent = state.angle + '°'
      depth.textContent = d + ' nm'
      opd.textContent = 'Δ = ' + delay.toFixed(1) + ' nm'
      get('filmDepth').value = d
      label('natural', state.film == null && state.angle === 36)
      model.setFilmProbe(state.film !== null || state.angle !== 36 ? delay : -1)
    }
    if (config) {
      model.configureLab(state)
      panel.dataset.value = state.value
      get('probe').value = Math.round(state.value * 1000)
      get('setting').textContent = config.unit(state.value)
      get('probe').setAttribute('aria-valuetext', get('setting').textContent)
      get('metric').textContent = config.read(t, state.value, state.origin)
      for (const b of panel.querySelectorAll('[data-dot]'))
        b.setAttribute('aria-pressed', String(+b.dataset.dot === Math.round(4 * state.value)))
    }
    ref.manual(t)
  }
  return {
    frame(dt, w, h) {
      ref.frame()
      if (filmOn !== ref.playing) {
        filmOn = ref.playing
        status()
      }
      if (playing) {
        const stopAt = replay ? replayRange[1] : slow ? b : 1
        seek(Math.min(stopAt, state.t + (dt * (replay ? 0.5 : slow ? rate : state.rate)) / 10))
        if (state.t >= stopAt) pause()
      }
      if (dirty || previous !== state.t) {
        sync()
        model.seek(state.t)
        previous = state.t
      }
      draw(dirty)
      probe?.draw()
      api.draw(state.t, w, h, {
        dt,
        low: r.low,
        focus: state.focus,
        hit,
        value: state.value,
        origin: state.origin,
      })
      dirty = false
    },
    dispose() {
      document.removeEventListener('visibilitychange', onHidden)
      state.pose = v.capturePose()
      probe?.dispose()
      delete panel.dataset.value
      ref.dispose()
      deck.classList.remove('mx-dim', 'mx-collapsed')
      delete panel.dataset.phase
      delete panel.dataset.event
      api.dispose()
    },
  }
}
