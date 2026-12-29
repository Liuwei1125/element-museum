import { gallery, bindGallery, titles, choices } from './moments.js'
import { bromine154 } from './bromine154.js'
import { palladium154 } from './palladium154.js'
import { bromineFrame } from './bromine154-model.js'
import { palladiumFrame } from './palladium154-model.js'
import { profile154, series154, chapter154 } from './transport-chart154.js'
import realBr from '../evidence/35.mp4?url'
import evidence from '../evidence/index.json'
import './transport154.css'

const signed = (x) => (x > 0 ? '+' : '') + x
const clamp = (x) => Math.max(0, Math.min(1, x))
const brRef =
  'https://ocw.mit.edu/courses/res-tll-004-stem-concept-videos-fall-2013/resources/diffusion-and-ficks-law/'
const pdRef = 'https://www.nature.com/articles/micronano201687'
export function transport154(env) {
  const { stage, panel, deck, lower, tr: t, show, icon, returnToLab, close, bench, state: r, canvas } = env
  const { id } = r,
    br = id === 35
  const { v, c, model, draw } = bench.load(id)
  const from = r.sourceId === id && r.sourcePhase != null
  const saved = from ? r.labOptions?.transport?.settings : null
  const s = ((r.transport ??= {})[id] ??= {
    mode: 'all',
    selected: br ? 2 : 0,
    left: 1,
    seed: 0,
    rate: 1,
    speed: 1,
    pressure: 1,
    ...saved,
    t: from ? clamp(r.sourcePhase) : br ? 0.095 : 0.367,
  })
  if (s.pose || (from && r.sourcePose)) v.restorePose(s.pose || r.sourcePose)
  else v.zoom = v.targetZoom = 1.015
  const modes = ['all', br ? 'origin' : 'sites', 'trace']
  const names = [t('全景', 'Overview'), br ? t('按来源', 'Origins') : t('看配位', 'Sites'), t('追踪', 'Track')]
  const cues = br
    ? [
        [0, '隔板', 'Gate'],
        [0.05, '交界', 'Mix'],
        [0.2, '扩散', 'Spread'],
        [0.55, '交换', 'Exchange'],
        [1, '末态', 'End'],
      ]
    : [
        [0.03, '气相', 'Gas'],
        [0.195, '吸附', 'Adsorb'],
        [0.365, '渗入', 'Enter'],
        [0.55, '膨胀', 'Swell'],
        [0.756, '回迁', 'Exit'],
        [0.926, '脱附', 'Pair'],
      ]
  const add = (root, cls, html = '') => {
    const d = document.createElement('div')
    d.className = cls
    d.innerHTML = html
    root.append(d)
    return d
  }
  const btn = (k, txt, label = txt) =>
    '<button type="button" data-mt="' + k + '" aria-label="' + label + '">' + txt + '</button>'
  const at = (q) =>
    panel.querySelector(q) || lower.querySelector(q) || stage.querySelector(q) || deck.querySelector(q)
  const get = (k) => at('[data-mt="' + k + '"]')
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
  const view = (br ? bromine154 : palladium154)({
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
  const pair = (a, b) => '<span>' + a + '</span><output>' + b + '</output>'
  const drive = br ? t('相对扩散系数 D', 'Relative diffusivity D') : t('供氢比例', 'Hydrogen supply')
  const sum = br ? t('累计净穿越', 'Net crossings') : t('晶格内 H', 'Bulk H')
  const other = br ? t('菲克模型预期', 'Fick prediction') : t('表面 H', 'Surface H')
  const name = br ? 'Br₂' : 'H'
  const angle = t('展开微观视野', 'Expand model')
  const bins = br ? t('分箱分子数 / 预期', 'Count / expected') : t('各层间隙氢', 'H by depth')
  const pct = t('初始左侧占比', 'Initial left fraction')
  const labels = br
    ? [t('向右 →', 'To right →'), t('← 向左', '← To left'), t('净值', 'Net')]
    : ['H₂', t('表面 H', 'Surface H'), t('内部 H', 'Bulk H')]
  const labels2 = br
    ? [t('累计过面次数 → / ←', 'Total crossings → / ←'), t('左池 / 右池', 'Left / right')]
    : [t('参与的 H₂', 'Participating H₂'), t('氢原子总数', 'All H atoms')]
  panel.innerHTML = `
 <div class="mc-quick">${[35, 46].map((x) => '<button type="button" data-fast="' + x + '" aria-pressed="' + (x === id) + '">' + (x === 35 ? 'Br₂' : 'Pd') + '<small>' + t(...titles[x]) + '</small></button>').join('')}</div>
 <div class="mc-header mw-split"><div><div class="mw-kicker">${br ? t('密闭气室 · 无整体气流', 'Sealed cell · No bulk flow') : t('钯薄膜 · Pd (100)', 'Palladium film · Pd (100)')}</div><h3>${br ? t('随机运动与净扩散', 'From chance to flux') : t('从吸附到吸收', 'From surface to bulk')}</h3></div>${btn('wide', icon('ScanEye'), angle)}</div>
 ${
   br
     ? `<div class="mc-range"><label for="mt-left">${pct}</label><output class="mt-frac"></output></div>
 <input id="mt-left" data-mt="left" type="range" min="0" max="100" step="1" value="${s.left * 100}">
 <div class="mc-controls mt-presets">${btn('forward', t('左浓', 'Left rich'))}${btn('equal', t('等浓度', 'Equal'))}${btn('reverse', t('右浓', 'Right rich'))}</div>`
     : ''
 }
 <div class="mc-range"><label for="mt-drive">${drive}</label><output class="mt-drive"></output></div>
 <input id="mt-drive" type="range" data-mt="drive" min="${br ? 25 : 30}" max="${br ? 200 : 100}" step="${br ? 5 : 10}" value="${(br ? s.rate : s.pressure) * 100}">
 <div class="mt-acts mc-controls">${btn('go', br ? t('打开隔板', 'Open gate') : t('启动吸放氢循环', 'Start cycle'))}${br ? btn('again', t('换一批分子', 'New sample')) : btn('out', t('释放氢', 'Release H'))}</div>
 <div class="mc-controls mc-mode">${modes.map((k, i) => btn(k, names[i])).join('')}</div>
 <div class="mt-focus" hidden>${btn('prev', '−', t('上一个粒子', 'Previous particle'))}<output></output>${btn('next', '+', t('下一个粒子', 'Next particle'))}</div>
 <div class="mt-strip"><small>${br ? t('最近 5% 进度内的穿越次数', 'Crossings · last 5% of run') : t('氢的分布 · 分子与原子', 'Hydrogen · molecules and atoms')}</small><div>${labels.map((x) => '<span>' + x + '<b></b></span>').join('')}</div></div>
 <div class="mt-profile"><div class="mw-split"><span>${bins}</span><output></output></div><div class="mt-hist"><div class="mt-bars"></div><input type="range" min="0" max="${br ? 19 : 3}" value="${br ? 9 : 0}" aria-label="${bins}"></div><div class="mc-end">${br ? '<span>0</span><span>x / L</span><span>1</span>' : '<span>' + t('近表面', 'Near surface') + '</span><span>' + t('深层', 'Deep') + '</span>'}</div></div>
 <div class="mc-note"><div class="mw-split"><b></b><small></small></div><p></p></div>
 <div class="mc-read">${labels2.map((x) => pair(x, '')).join('')}</div>
 <div class="mc-links">${returnToLab ? btn('apply', t('回剧场看这一刻', 'Take to lab') + ' ↗') : ''}${btn('atom', (br ? 'Br' : 'Pd') + ' · ' + t('原子结构', 'Atom') + ' ↗')}</div>
 <details class="mc-explain"><summary>${br ? t('为什么有净通量？', 'Why a net flux?') : t('如何读数与理解模型', 'Reading this model')}</summary>
 ${
   br
     ? `<strong>J = −D ∂c/∂x</strong>
 <p>${t('等温、无对流。通量是单位时间穿过单位面积的净量。曲线显示从开头累计的净分子数，向右为正。虚线是相同初始条件下反射边界扩散方程的预期。', 'Isothermal, no advection. Flux measures net transfer per area per time. The chart integrates crossings since the start, positive to the right. Dashes show the diffusion equation with reflecting walls.')}</p>
 <p>${t('400 个示踪分子做无偏随机游走。中面计数取决于采样步长，短时窗口最多占全程的 5%。柱表示各段分子数，短线为预期，宏观颜色由连续浓度场决定。', '400 tracers walk without drift. Counts depend on sampling steps. The recent window covers up to 5% of the run. Bars count tracers, ticks show expected counts. The smooth field drives colour.')}</p>
 <p>${t('调节系数会重算整段扩散。按来源着色只区分初始位置。时间、色泽和分子大小仅作示意。', 'Changing D recalculates the run. Origin colours label starting halves. Time, colour and sizes are illustrative.')}</p>`
     : `<strong>H₂ ⇌ 2H₍ads₎ ⇌ 2H₍Pd₎</strong>
 <p>${t('供氢比例决定 10 个氢分子中参与这一轮的数量。气相按分子计，表面和内部按原子计。冰蓝为气相，琥珀色为吸附态，薄荷绿为间隙氢。', 'Supply sets how many of ten H₂ molecules participate. Ice blue counts gas molecules. Amber and mint count H atoms on the surface and in interstitial sites.')}</p>
 <p>${t('钯的面心立方结构以 (100) 面外露。简化路径连接八面体间隙。悬臂形变和反射角变化为放大示意，未拟合氢分压、相变、速率或迟滞。', 'An FCC Pd slab exposes a (100) face. Simplified hops connect octahedral sites. Beam bending and optical deflection are exaggerated. Pressure, phase changes, rates and hysteresis are not fitted.')}</p>`
 }
 <a href="${br ? brRef : pdRef}" target="_blank" rel="noopener">${br ? 'MIT OpenCourseWare' : 'Microsystems & Nanoengineering'} ↗</a></details>
 ${
   br
     ? `<details class="mc-film"><summary>${t('实拍对照 · 双瓶扩散', 'Film · Two gas jars')}</summary>
 <video controls muted playsinline preload="none" src="${realBr}" aria-label="Diffusion von Brom"></video>
 <p>${t('原片为竖直双瓶，后段加速。本馆采用水平密闭池。观察边界的变化，两者独立计时。节选裁切、静音转码。', 'Vertical jars, accelerated later in the clip. Compare the boundary with the horizontal model. Independent clocks. Cropped and transcoded without sound.')}</p>
 <p><a target="_blank" rel="noopener" href="${evidence[35].url}">${evidence[35].artist} ↗</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p></details>`
     : ''
 }
 <details><summary>${t('全部 ' + choices.length + ' 组实验', 'All ' + choices.length + ' experiments')}</summary>${gallery(id, t)}</details>`
  lower.innerHTML = `
 <div class="mc-readout"><span>${sum}<strong></strong></span><span>${other}<strong></strong></span><small></small></div>
 <div class="mc-timeline"><div class="mc-plot"></div><i><b></b><b></b></i><input type="range" min="0" max="1000" value="${Math.round(s.t * 1000)}" data-mt="time" aria-label="${t('教学进度', 'Teaching time')}"></div>
 <div class="mc-play">${btn('play', icon('Play'), t('播放或暂停', 'Play or pause'))}${btn('rewind', icon('RotateCcw'), t('回到开头', 'Rewind'))}<div class="mc-chapters">${cues.map(([v, zh, en], i) => btn('cue' + i, t(zh, en))).join('')}</div>${btn('speed', s.speed + '×', t('倍速', 'Speed'))}</div>`

  bindGallery(panel, id, show)
  for (const el of panel.querySelectorAll('[data-fast]'))
    el.onclick = () => {
      if (+el.dataset.fast !== id) show('reaction', { id: +el.dataset.fast })
    }
  const needle = at('.mc-timeline i')
  const time = get('time')
  const profile = profile154(at('.mt-profile'), br, t)
  const amounts = panel.querySelectorAll('.mt-strip b')
  const balance = panel.querySelectorAll('.mc-read output')
  const info = at('.mc-note')
  function update(canChange = false) {
    dirty = true
    lens.innerHTML = t('微观示意', 'MODEL') + '<b>' + names[modes.indexOf(s.mode)] + '</b>'
    hint.textContent =
      s.mode === 'trace' ? name + ' #' + (s.selected + 1) + ' · ' + t('拖动旋转', 'Orbit') : pick
    for (const k of modes) press(k, s.mode === k)
    at('.mt-focus').hidden = s.mode !== 'trace'
    if (br) {
      at('.mt-frac').textContent = Math.round(s.left * 100) + '%'
      get('left').value = s.left * 100
      for (const [k, value] of [
        ['forward', 1],
        ['equal', 0.5],
        ['reverse', 0],
      ])
        press(k, s.left === value)
      get('again').textContent = t('换一批 ', 'Resample ') + '#' + (s.seed + 1)
    }
    const setting = br ? s.rate.toFixed(2) + '×' : Math.round(s.pressure * 100) + '%'
    get('drive').setAttribute('aria-valuetext', setting)
    at('.mt-drive').textContent = setting
    if (canChange) {
      model.setTransport(s)
      graph = series154(s, br)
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
  get('drive').oninput = () => {
    s[br ? 'rate' : 'pressure'] = +get('drive').value / 100
    update(true)
  }
  if (br) {
    get('left').oninput = () => {
      s.left = +get('left').value / 100
      update(true)
    }
    for (const [k, value] of [
      ['forward', 1],
      ['equal', 0.5],
      ['reverse', 0],
    ]) {
      get(k).onclick = () => {
        s.left = value
        if (value === 0.5) s.mode = 'origin'
        update(true)
      }
    }
    get('again').onclick = () => {
      s.seed = (s.seed + 1) % 100
      update(true)
    }
    const movie = at('.mc-film')
    movie.ontoggle = () => (movie.open ? pause() : movie.querySelector('video').pause())
  } else
    get('out').onclick = () => {
      seek(0.62)
      play()
    }
  for (const m of modes)
    get(m).onclick = () => {
      s.mode = m
      update()
    }
  for (const [i, [value]] of cues.entries()) get('cue' + i).onclick = () => seek(value)
  for (const [k, d] of [
    ['prev', -1],
    ['next', 1],
  ])
    get(k).onclick = () => {
      const n = frame?.total ?? (br ? 400 : 20)
      s.selected = (s.selected + n + d) % n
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
      const pose = v.capturePose()
      const { left, rate, seed, pressure, mode, selected, speed, t: q } = s
      close()
      returnToLab(id, q, pose, {
        transport: { q, settings: { left, rate, seed, pressure, mode, selected, speed } },
      })
    }
  function refresh(f) {
    const tick = Math.round(s.t * 1000)
    time.value = tick
    needle.style.left = s.t * 100 + '%'
    needle.firstChild.style.top = graph.y(f[graph.a])
    needle.lastChild.style.top = graph.y(f[graph.b])
    const measured = br ? signed(f.net) : f.absorbed
    const predicted = br ? signed(+f.expectedNet.toFixed(1)) : f.adsorbed
    at('.mc-readout strong').textContent = measured
    at('.mc-readout span+span strong').textContent = predicted
    at('.mc-readout small').textContent = br
      ? 'Dt/L² = ' + f.tau.toFixed(3)
      : '2 × ' + f.gas + ' + ' + f.adsorbed + ' + ' + f.absorbed + ' = ' + f.total + ' H'
    time.setAttribute(
      'aria-valuetext',
      Math.round(tick / 10) + '% · ' + sum + ' ' + measured + ' · ' + other + ' ' + predicted,
    )
    panel.dataset.phase = Math.round(s.t * 10000)
    panel.dataset.selected = s.selected
    panel.dataset.stage = br
      ? s.t === 0
        ? 'gate'
        : f.tau < 0.018
          ? 'edge'
          : f.tau < 0.26
            ? 'diffuse'
            : 'mixed'
      : f.stage
    profile(f)
    const value = br ? [f.recentLR, f.recentRL, signed(f.recentNet)] : [f.gas, f.adsorbed, f.absorbed]
    amounts.forEach((el, i) => (el.textContent = value[i]))
    balance[0].textContent = br ? f.lr + ' / ' + f.rl : f.active + ' / ' + f.total / 2
    balance[1].textContent = br ? f.left + ' / ' + f.right : 2 * f.gas + f.absorbed + f.adsorbed
    const [lead, caption] = chapter154(br, f, t)
    info.querySelector('b').textContent = lead
    info.querySelector('p').textContent = caption
    info.querySelector('small').textContent = Math.round(tick / 10) + '%'
    const active = cues.findLastIndex(([u], i) => !i || s.t >= (br ? u : [0, 0.09, 0.24, 0.48, 0.62, 0.85][i]))
    cues.forEach((_, i) => get('cue' + i).classList.toggle('active', i === active))
    const state = br
      ? 'x/L = ' + f.selectedX.toFixed(3)
      : f.kind === 'gas'
        ? t('气相', 'Gas')
        : f.kind === 'adsorbed'
          ? t('表面', 'Surface')
          : t('第 ' + f.depth + ' 层', 'Layer ' + f.depth)
    at('.mt-focus output').textContent = name + ' #' + (s.selected + 1) + ' · ' + state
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
        s.t = clamp(s.t + (dt * s.speed) / (br ? 16 : 13))
        if (s.t >= 1) pause()
      }
      const change = dirty || s.t !== frame?.t
      if (change) {
        frame = (br ? bromineFrame : palladiumFrame)(s)
        refresh(frame)
        if (!wide) model.seek(frame.q)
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
