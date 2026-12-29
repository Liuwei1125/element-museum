import { choices, titles, induction, symbols, gallery, bindGallery } from './moments.js'
import { defaults157, inductionFrame } from './induction157-model.js'
import { chart157, lesson157, read157 } from './scope157.js'
import { field157 } from './field157.js'
import { clips } from '../evidence/films.js'
import rights from '../witness/rights.js'
import './induction157.css'
const clamp = (x) => Math.max(0, Math.min(1, x))
export function induction157(env) {
  const { stage, panel, deck, lower, tr: t, show, icon, returnToLab, close, bench, state: r, canvas } = env
  const { id } = r,
    nd = id === 60
  const { v, c, model, draw } = bench.load(id)
  const from = r.sourceId === id && r.sourcePhase != null
  const s = ((r.induction ??= {})[id] ??= {
    ...defaults157(id),
    ...(from ? { ...r.labOptions?.induction?.settings, t: clamp(r.sourcePhase) } : {}),
  })
  if (s.pose || (from && r.sourcePose)) v.restorePose(s.pose || r.sourcePose)
  else v.zoom = v.targetZoom = 1.17
  const modes = ['all', 'balance', 'trace']
  const names = [
    nd ? t('环流剖面', 'Eddies') : t('磁场剖面', 'Field'),
    t('俯视', 'Top view'),
    t('追踪电子', 'Track e⁻'),
  ]
  const cues = nd ? ['释放', '接近', '正对', '远离', '抵达'] : ['推斥', '回吸', '再推', '断电', '最高']
  const eng = nd ? ['Start', 'Near', 'Centre', 'Past', 'End'] : ['Push', 'Pull', 'Push II', 'Off', 'Apex']
  const primary = nd ? t('截面电流', 'Loop I') : t('环电流', 'Ring I'),
    secondary = t('磁力', 'Force')
  const add = (root, cls, html = '') => {
    const d = document.createElement('div')
    d.className = cls
    d.innerHTML = html
    root.append(d)
    return d
  }
  const btn = (k, txt, label = txt) =>
    '<button type="button" data-em="' + k + '" aria-label="' + label + '">' + txt + '</button>'
  const at = (q) =>
    panel.querySelector(q) || lower.querySelector(q) || stage.querySelector(q) || deck.querySelector(q)
  const get = (k) => at('[data-em="' + k + '"]')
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
  let slow = null
  let dirty = true,
    playing = false,
    wide = false,
    graph,
    frame
  const view = field157({
    id,
    onProbe: (i) => {
      s.probe = i
      pause()
      update(true)
    },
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

  const knob = (key, label, a, b) =>
    `<label><span>${label}<output></output></span><input data-em="${key}" type="range" min="${a}" max="${b}" step="1"></label>`
  const options = nd
    ? [
        ['drop', '自由落下', 'Drop'],
        ['hold', '悬停', 'Hold'],
        ['lift', '向上拉', 'Lift'],
      ]
    : []
  const labels = nd
    ? [
        t('磁心高度', 'Height'),
        t('平动速度', 'Velocity'),
        t('本截面磁力', 'Local force'),
        t('焦耳热', 'Joule heat'),
      ]
    : [
        t('线圈电流', 'Drive'),
        t('平动速度', 'Velocity'),
        t('脉冲平均磁力', 'Mean force'),
        t('最高点', 'Peak height'),
      ]
  const infoLink = nd
    ? 'https://instructional-resources.physics.uiowa.edu/5k2025-lenzs-law-tubes-and-magnets'
    : 'https://www.sfu.ca/physics/demos/demos-experiments/jumping-rings-surrey.html'
  const explain = nd
    ? t(
        '竖直向上为正。右管分为 50 个等效铜环，忽略自感、互感与开缝后的局部涡流。透明窗口是剖视。重力与制动力接近平衡后，速度趋于稳定。上拉和悬停由外力控制。',
        'Positive is up. The cutaway shows 50 equivalent copper loops. Self and mutual inductance and local currents around a slit are omitted. Drag nearly balances weight at terminal speed. Lift and hold use external forces.',
      )
    : t(
        '轴向为正上方。互感随高度减小，环上竖直磁力由径向场与环流产生。平均值取完整的两个周波。自感使电流响应滞后。电流源、互感与碰撞为简化模型。',
        'Up is positive. Mutual inductance falls with height. The radial field acts on the lagging ring current. Force is averaged over the full two-cycle pulse. Drive, coupling and landing are idealised.',
      )
  const frames = nd
    ? [
        [54, '持握', 'Held'],
        [62, '释放', 'Release'],
        [72, '下行', 'Falling'],
        [90, '远端', 'Far end'],
      ]
    : [
        [69, '静置', 'Seated'],
        [74, '起跳', 'Lift-off'],
        [79, '腾空', 'Flight'],
        [87, '接住', 'Caught'],
      ]
  panel.innerHTML = `
<div class="mc-quick">${induction.map((z) => '<button data-fast="' + z + '" aria-pressed="' + (z === id) + '">' + symbols[z] + '<small>' + t(...titles[z]) + '</small></button>').join('')}</div>
<div class="mc-header mw-split"><div><div class="mw-kicker">${nd ? t('钕铁硼 · 绝缘管与铜管', 'NdFeB · insulator vs copper') : t('闭合铝环 · 50 Hz 双周波', 'Aluminium · 50 Hz burst')}</div><h3>${nd ? t('铜管怎样刹住磁铁？', 'Why does copper slow a magnet?') : t('铝环为什么会跳？', 'What lifts the ring?')}</h3></div>${btn('wide', icon('ScanEye'), t('展开微观视野', 'Expand model'))}</div>
<div class="im-scope">
<div class="mw-split"><span>${t('外磁通', 'Flux')} Φ <b></b></span><span>${t('电动势', 'EMF')} ℰ <b></b></span></div>
<div class="im-wave"><div></div><i></i><input type="range" data-em="scope" aria-label="${t('拖动示波器回放', 'Scrub scope')}" min="0" max="10000"></div>
<div class="im-vectors">${btn('slow', nd ? t('慢放过环', 'Pass in slow-mo') : t('慢放首周期', 'One cycle'))}<span>${t('电流', 'I')} <b></b></span><span>${t('电子', 'e⁻')} <b></b></span><span>${t('磁力', 'F')} <b></b></span></div>
</div>
<div class="im-range">${nd ? knob('probe', t('观察截面 · 距管底', 'Section · above base'), 0, 49) : knob('amplitude', t('励磁峰值', 'Drive peak'), 0, 32) + knob('resistance', t('铝环电阻', 'Resistance'), 110, 800)}</div>
${nd ? '<div class="mc-controls im-motion">' + options.map(([k, zh, en]) => btn(k, t(zh, en))).join('') + '</div>' : ''}
<div class="mc-controls im-buttons">${btn('go', nd ? t('同步释放', 'Release') : t('通电脉冲', 'Pulse'))}${btn('flip', nd ? t('翻转磁极', 'Flip poles') : t('励磁反相', 'Invert'))}${btn('split', nd ? t('铜管开缝', 'Slit tube') : t('铝环开口', 'Split ring'))}</div>
<div class="mc-controls mc-mode">${modes.map((k, i) => btn(k, names[i])).join('')}</div>
<div class="ec-focus" hidden>${btn('prev', '−', t('上一个电子', 'Previous electron'))}<output></output>${btn('find', t('居中', 'Centre'))}${btn('next', '+', t('下一个电子', 'Next electron'))}</div>
<div class="mc-note"><div class="mw-split"><b></b><small></small></div><p></p></div>
<div class="mc-read">${labels.map((x) => '<span>' + x + '</span><output></output>').join('')}</div>
<div class="im-extra"></div>
<div class="mc-controls im-pair">${btn('pin', t('锁定曲线', 'Pin curve'))}${btn('restore', t('恢复对照', 'Restore'))}${btn('default', t('初始设定', 'Defaults'))}</div>
<div class="ec-delta" hidden><output></output></div>
<div class="mc-links">${returnToLab ? btn('apply', t('回剧场看这一刻', 'Take to lab') + ' ↗') : ''}${btn('atom', symbols[id] + ' · ' + t('原子结构', 'Atom') + ' ↗')}</div>
<details class="mc-film"><summary>${t('实拍对照 · 关键帧', 'Film · key frames')}</summary>
<video controls muted playsinline preload="none" src="${clips[id]}"></video>
<div class="im-frames">${frames.map(([i, zh, en]) => btn('film' + i, t(zh, en))).join('')}</div>
<p>${nd ? t('实拍为单管俯视，双管和速度读数为模拟。', 'One tube filmed from above. The second tube and readings are simulated.') : t('原片中跳环由手接住。模拟展示无人接住时的回落。', 'A hand catches the ring on film. The model lets it fall back.')} ${t('静音节选，画面时间独立。', 'Silent excerpt, independent timing.')}</p>
<a href="${rights[id].url.replace('File:', 'File%3A')}" target="_blank" rel="noopener">${rights[id].artist} ↗</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a></details>
<details class="mc-explain"><summary>${t('读图、公式与模型边界', 'Scales and model limits')}</summary>
<strong>${nd ? 'ℰ = −dΦ/dt　 I = ℰ/R　 F = Σ I ∂Φ/∂z' : 'L di/dt + Ri = −d(MI₁)/dt　 F = iI₁ dM/dz'}</strong>
<p>${explain}</p>
<p>${t('从上方看，逆时针为正。电子箭头表示净漂移。两图中线为零，各曲线独立缩放，紫色虚线是锁定电流。ε 表示非零但低于显示精度。粒子位置、漂移和时间均经放大。', 'From above, CCW is positive. The electron arrow shows net drift. Each curve has its own scale and shares the centre zero. Violet dashes retain the pinned current. ε denotes a small nonzero value. Motion and timing are illustrative.')}</p>
<p>${nd ? t('俯视看选定截面。底图磁力是所有环对磁铁的合磁力。两端固定停止，忽略碰撞反弹。', 'Top view isolates the selected section. Force sums all loops on the magnet. There is no rebound.') : t('播放至 53% 时结束 40 ms 电脉冲，之后加快时间展示飞行。力不含重力或支撑力。', 'At 53% the 40 ms pulse ends and the clock speeds up for flight. Force excludes gravity and support.')}</p>
<a href="${infoLink}" target="_blank" rel="noopener">${nd ? 'University of Iowa' : 'Simon Fraser University'} ↗</a></details>
<details><summary>${t('全部 ' + choices.length + ' 组实验', 'All ' + choices.length + ' experiments')}</summary>${gallery(id, t)}</details>`
  lower.innerHTML = `
<div class="mc-readout"><span>${primary}<strong></strong></span><span>${secondary}<strong></strong></span><small></small></div>
<div class="mc-timeline"><div class="mc-plot"></div><i><b></b><b></b></i><input type="range" min="0" max="1000" value="${Math.round(s.t * 1000)}" data-em="time" aria-label="${t('教学进度', 'Teaching time')}"></div>
<div class="mc-play">${btn('play', icon('Play'), t('播放或暂停', 'Play or pause'))}${btn('rewind', icon('RotateCcw'), t('回到开头', 'Rewind'))}<div class="mc-chapters">${cues.map((zh, i) => btn('cue' + i, t(zh, eng[i]))).join('')}</div>${btn('speed', s.speed + '×', t('倍速', 'Speed'))}</div>`
  bindGallery(panel, id, show)
  for (const el of panel.querySelectorAll('[data-fast]'))
    el.onclick = () => {
      if (+el.dataset.fast !== id) show('reaction', { id: +el.dataset.fast })
    }
  const needle = at('.mc-timeline i'),
    time = get('time'),
    info = at('.mc-note')

  const scope = at('.im-wave i')
  const fields = at('.im-scope').querySelectorAll('b')
  const readings = panel.querySelectorAll('.mc-read output')
  function settings() {
    const { motion, probe, polarity, split, amplitude, resistance } = s
    return { motion, probe, polarity, split, amplitude, resistance }
  }
  function update(change = false) {
    dirty = true
    lens.innerHTML = t('微观示意', 'MODEL') + '<b>' + names[modes.indexOf(s.mode)] + '</b>'
    hint.textContent =
      s.mode === 'trace' ? 'e⁻ #' + (s.selected + 1) + ' · ' + t('拖动旋转', 'Drag to orbit') : pick
    for (const k of modes) press(k, s.mode === k)
    at('.ec-focus').hidden = s.mode !== 'trace'
    at('.ec-focus output').textContent = 'e⁻ #' + (s.selected + 1)
    for (const k of nd ? ['probe'] : ['amplitude', 'resistance']) {
      const el = get(k)
      el.value = s[k]
      const text = k === 'probe' ? s.probe * 6 + 3 + ' mm' : k === 'amplitude' ? s[k] + ' A' : s[k] + ' μΩ'
      el.parentElement.querySelector('output').textContent = text
      el.setAttribute('aria-valuetext', text)
    }
    for (const [k] of options) press(k, s.motion === k)
    press('flip', s.polarity < 0)
    press('split', s.split)
    press('pin', !!s.pin)
    get('pin').textContent = s.pin ? t('取消锁定', 'Unpin') : t('锁定曲线', 'Pin curve')
    get('restore').disabled = !s.pin
    at('.ec-delta').hidden = !s.pin
    if (nd) {
      get('go').textContent = s.motion === 'drop' ? t('同步释放', 'Release') : t('重新播放', 'Replay')
      for (const i of [1, 2, 3]) get('cue' + i).disabled = s.motion === 'hold'
    }
    if (change) {
      if (slow) pause()
      get('slow').disabled = nd ? s.motion === 'hold' : !s.amplitude
      model.setInduction(settings())
      graph = chart157(id, s)
      at('.mc-plot').innerHTML = graph.timeline
      at('.im-wave div').innerHTML = graph.scope
      if (!nd) {
        const jump = inductionFrame(id, s, false).apex > 0
        get('cue4').disabled = !jump
        get('cue1').disabled = s.split || !s.amplitude
      }
    }
  }
  function status() {
    get('play').innerHTML = icon(playing ? 'Pause' : 'Play')
    press('play', playing)
  }
  function pause() {
    playing = false
    slow = null
    press('slow', false)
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

  get('slow').onclick = () => {
    if (slow) {
      pause()
      return
    }
    const [, before, center, after] = graph.times
    const width = Math.abs(after - before) * 1.3
    slow = nd ? [Math.max(0.05, center - width), Math.min(1, center + width)] : [0.05, 0.29]
    s.t = slow[0]
    dirty = true
    press('slow', true)
    play()
  }
  get('scope').oninput = () => seek(+get('scope').value / 10000)
  for (const k of nd ? ['probe'] : ['amplitude', 'resistance'])
    get(k).oninput = () => {
      s[k] = +get(k).value
      update(true)
    }
  for (const [k] of options)
    get(k).onclick = () => {
      s.motion = k
      update(true)
    }
  get('flip').onclick = () => {
    s.polarity *= -1
    update(true)
  }
  get('split').onclick = () => {
    s.split = !s.split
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
  get('default').onclick = () => {
    pause()
    Object.assign(s, defaults157(id))
    s.pin = null
    get('speed').textContent = '1×'
    view.reset()
    update(true)
  }
  for (const m of modes)
    get(m).onclick = () => {
      s.mode = m
      update()
    }
  cues.forEach((_, i) => (get('cue' + i).onclick = () => seek(graph.times[i])))
  for (const k of ['prev', 'next'])
    get(k).onclick = () => {
      s.selected = (s.selected + (k === 'prev' ? 79 : 1)) % 80
      update()
    }
  get('find').onclick = get('reset').onclick = () => {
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
      returnToLab(id, q, pose, { induction: { q, settings: { ...settings(), mode, selected, speed } } })
    }
  const movie = at('.mc-film'),
    video = movie.querySelector('video')
  movie.ontoggle = () => (movie.open ? pause() : video.pause())
  for (const [i] of frames)
    get('film' + i).onclick = () => {
      video.pause()
      const select = () => {
        video.currentTime = (i + 0.5) / 24
      }
      if (video.readyState) select()
      else {
        video.onloadedmetadata = select
        video.load()
      }
    }
  const direction = (x) => (Math.abs(x) < 1e-10 ? '—' : x > 0 ? '↺' : '↻')
  function refresh(f) {
    time.value = Math.round(1000 * s.t)
    get('scope').value = Math.round(10000 * s.t)
    scope.style.left = needle.style.left = 100 * s.t + '%'
    needle.firstChild.style.top = graph.a(f) + '%'
    needle.lastChild.style.top = graph.b(f) + '%'
    const i = read157(f.current, nd ? 2 : 1) + ' A',
      force = read157(f.force, 3) + ' N'
    at('.mc-readout strong').textContent = i
    at('.mc-readout span+span strong').textContent = force
    at('.mc-readout small').textContent = (f.seconds * 1000).toFixed(nd ? 1 : 2) + ' ms'
    time.setAttribute('aria-valuetext', primary + ' ' + i + ' · ' + secondary + ' ' + force)
    get('scope').setAttribute('aria-valuetext', at('.mc-readout small').textContent)
    panel.dataset.phase = Math.round(f.t * 10000)
    panel.dataset.selected = f.selected
    panel.dataset.stage = f.stage
    if (s.pin) {
      const other = inductionFrame(id, { ...s.pin, t: s.t }, false)
      at('.ec-delta output').textContent =
        'ΔI ' + read157(f.current - other.current) + ' A   ΔF ' + read157(f.force - other.force, 3) + ' N'
    }
    fields[0].textContent = read157(f.flux * 1e6, 1) + ' µWb'
    fields[1].textContent = read157(f.emf * 1e3, nd ? 3 : 1) + ' mV'
    fields[2].textContent = direction(f.current)
    fields[3].textContent = direction(-f.current)
    fields[4].textContent = Math.abs(f.force) < 1e-10 ? '—' : f.force > 0 ? '↑' : '↓'
    const val = [
      nd ? (f.z * 1000).toFixed(1) + ' mm' : read157(f.primary) + ' A',
      read157(f.v, 3) + ' m/s',
      read157(nd ? f.probeForce : f.mean, 3) + ' N',
      nd ? (f.heat * 1000).toFixed(2) + ' mJ' : (f.apex * 1000).toFixed(2) + ' mm',
    ]
    readings.forEach((el, k) => (el.textContent = val[k]))
    at('.im-extra').textContent = nd
      ? t('从上方看 · 第 ', 'From above · loop ') +
        (s.probe + 1) +
        '/50  ·  ' +
        (s.polarity === 1 ? t('北极在上', 'N up') : t('南极在上', 'S up'))
      : t('重力 0.226 N  ·  固定环稳态相位滞后 ', 'Weight 0.226 N  ·  Fixed-ring lag ') +
        (s.split || !s.amplitude ? '—' : f.phase.toFixed(1) + '°')
    const [title, note] = lesson157(f, nd, t)
    info.querySelector('b').textContent = title
    info.querySelector('small').textContent = (f.seconds * 1000).toFixed(nd ? 1 : 2) + ' ms'
    info.querySelector('p').textContent = note
    let active = graph.times.findIndex((q) => Math.abs(s.t - q) < 0.00001)
    if (active < 0)
      active = nd
        ? s.motion === 'hold'
          ? -1
          : f.stage === 'stop'
            ? 4
            : s.t <= 0.05
              ? 0
              : s.t < graph.times[2]
                ? 1
                : 3
        : f.on
          ? f.force < 0
            ? 1
            : f.seconds < 0.01
              ? 0
              : 2
          : s.t >= 0.53 && s.t < 0.54
            ? 3
            : -1
    cues.forEach((_, i) => get('cue' + i).classList.toggle('active', active === i))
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
        s.t = clamp(s.t + dt * s.speed * (slow ? (slow[1] - slow[0]) / 6 : 1 / (nd ? 14 : 12)))
        if (slow && s.t >= slow[1]) {
          s.t = slow[1]
          pause()
        }
        if (s.t >= 1) pause()
      }
      const change = dirty || s.t !== frame?.t
      if (change) {
        frame = inductionFrame(id, s)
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
