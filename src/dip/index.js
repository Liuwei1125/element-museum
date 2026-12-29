import { Vector2, Vector3 } from 'three'
import { tr } from '../i18n/index.js'
import { openWorld } from '../micro/index.js'
import { dipSound } from './sound.js'
import './style.css'

const storage = 'element-museum/119/v95/track'
const hz = 30,
  limit = hz * 90
const percentage = (n) => (n * 100).toFixed(1) + '%'
const clamp = (d) => Math.max(0, Math.min(1000, Math.round(d)))
function saved() {
  try {
    const obj = JSON.parse(localStorage.getItem(storage))
    if (
      obj?.seed === 26129 &&
      obj.hz === hz &&
      Array.isArray(obj.samples) &&
      obj.samples.length > 0 &&
      obj.samples.length <= limit &&
      obj.samples.every((v) => Number.isInteger(v) && v === clamp(v))
    )
      return obj.samples
  } catch {}
}
export function openDip(view, fx, icon, restore) {
  const model = view.model
  const win = document.createElement('dialog')
  win.id = 'dip'
  win.setAttribute('aria-labelledby', 'dip-title')
  const $ = (s) => win.querySelector(s)
  const control = (id) => $('[data-dip="' + id + '"]')
  const button = (id, glyph, label, show = false) =>
    `<button data-dip="${id}" title="${label}" aria-label="${label}">${icon(glyph)}${show ? label : ''}</button>`
  const stat = (id, title) => `<div><small>${title}</small><b id="dip-${id}"></b></div>`
  win.innerHTML = `<div class="dip-head"><div><small>Fe　/　Cu　　·　　119</small><h2 id="dip-title">${tr('铁片上的铜', 'Copper on iron')}</h2></div>
 ${button('sound', 'Volume2', tr('声音', 'Sound'))}${button('close', 'X', tr('关闭', 'Close'))}</div>
 <div class="dip-main"><div class="dip-stage">
 <div class="dip-camera">${button('out', 'Minus', tr('缩小', 'Zoom out'))}${button('view', 'Scan', tr('视角复位', 'Reset view'))}${button('in', 'Plus', tr('放大', 'Zoom in'))}</div>
 <span class="dip-tag">${tr('三维模拟 · 加速观察', '3D simulation · Time lapse')}</span>
 <span class="dip-caption" role="status"></span>
 <span class="dip-handle">${icon('Hand')}</span>
 </div>
 <div class="dip-body">
 <div class="dip-line"><strong>${tr('自由浸镀', 'Free immersion')}</strong><output id="dip-clock"></output></div>
 <p class="dip-help">${tr('上下拖动铁片，松手停留。提起后再浸入，比较两次液面之间的铜层。', 'Drag the strip vertically and release to hold. Lift it and dip again to compare the two bands.')}</p>
 <div class="dip-input">
 <label for="dip-depth">${tr('铁片位置', 'Strip travel')}<output id="dip-position"></output></label>
 <input type="range" id="dip-depth" min="0" max="1000" value="0">
 <div class="dip-presets">${[tr('提起', 'Lift'), tr('半浸', 'Half'), tr('浸到底', 'Lower')].map((label, i) => `<button data-place="${i * 500}">${label}</button>`).join('')}</div></div>
 <div class="dip-stats">${stat('wet', tr('浸没比例', 'In liquid'))}${stat('coverage', tr('模拟覆盖', 'Coating'))}${stat('sediment', tr('脱落碎屑', 'Flakes'))}</div>
 <div class="dip-line"><button data-dip="micro">${icon('Fingerprint')}${tr('微观世界 · 取样','Atomic view')}</button><strong>${tr('操作轨迹', 'Depth history')}</strong><span id="dip-mode"></span></div>
 <svg class="dip-graph" viewBox="0 0 300 66" preserveAspectRatio="none" aria-hidden="true"><path d="M0 33H300 M75 0V66 M150 0V66 M225 0V66" stroke="currentColor" opacity=".18" stroke-dasharray="3 4"/><path class="dip-fill"/><path class="dip-trace"/><path class="dip-index" d="M0 0V66"/></svg>
 <div class="dip-play">${button('pause', 'Play', tr('开始', 'Start'), true)}${button('replay', 'Repeat', tr('重播', 'Replay'), true)}<button data-dip="rate" aria-label="${tr('模拟速度', 'Simulation speed')}">1×</button>${button('next', 'ChevronRight', tr('步进一帧', 'Step one frame'))}${button('reset', 'RotateCcw', tr('清空', 'Clear'))}</div>
 <div class="dip-file">${button('save', 'Bookmark', tr('保存到本机', 'Save locally'), true)}${button('load', 'History', tr('重放存档', 'Play saved'), true)}</div>
 <p class="dip-note">${tr('按可浸入区域估算覆盖程度。计时为模拟时间，最长 90 秒。拟音仅表现操作。', 'Coating is estimated over the reachable area. Up to 90 simulated seconds. Action sounds are Foley.')}</p>
 </div></div>`
  document.body.append(win)
  const anchor = document.createComment('dip')
  const canvas = view.canvas
  canvas.before(anchor)
  const pose = view.capturePose(),
    previous = {
      macro: view.macro,
      tracking: view.tracking,
      onPlay: view.onPlay,
      operate: view.operate,
      afterRender: view.afterRender,
      onHide: view.onHide,
      manual: view.manual,
      spin: view.spin,
      lensChange: view.lensChange,
      onChange: view.onChange,
    }
  const priorDepth = model.handle.depth
  const label = canvas.getAttribute('aria-label')
  const stage = $('.dip-stage'),
    marker = $('.dip-handle'),
    slider = $('#dip-depth')
  stage.prepend(canvas)
  canvas.setAttribute(
    'aria-label',
    tr('上下拖动铁片，空白处旋转，滚轮缩放', 'Drag strip vertically, orbit on empty space, scroll to zoom'),
  )
  const abort = new AbortController(),
    signal = abort.signal
  let rate = 1
  let samples = [],
    frame = 0,
    stats,
    clock = 0,
    current = 0,
    target = 0,
    active = false,
    playback = false,
    closed = false,
    drag,
    timer
  function caption(zh, en) {
    clearTimeout(timer)
    $('.dip-caption').textContent = tr(zh, en)
    timer = setTimeout(() => ($('.dip-caption').textContent = ''), 1400)
  }
  const sound = dipSound(fx, caption)
  const muted = () => {
    const b = control('sound')
    b.innerHTML = icon(fx.enabled ? 'Volume2' : 'VolumeX')
    b.setAttribute('aria-pressed', String(fx.enabled))
    b.title = fx.enabled ? tr('静音', 'Mute') : tr('开启声音', 'Enable audio')
    b.setAttribute('aria-label', b.title)
  }
  function graph() {
    const span = Math.max(300, Math.ceil(samples.length / 150) * 150)
    const step = Math.max(1, Math.floor(samples.length / 420))
    let line = 'M0 3'
    for (let i = 0; i < samples.length; i += step)
      line += 'L' + ((300 * (i + 1)) / span).toFixed(2) + ' ' + (3 + samples[i] * 0.06).toFixed(1)
    const x = ((300 * samples.length) / span).toFixed(2)
    line += 'L' + x + ' ' + (3 + (samples.at(-1) || 0) * 0.06).toFixed(1)
    $('.dip-trace').setAttribute('d', line)
    $('.dip-fill').setAttribute('d', line + 'V66H0Z')
    $('.dip-index').setAttribute('transform', 'translate(' + (300 * frame) / span + ' 0)')
  }
  function refresh() {
    win.dataset.frame = frame
    $('#dip-clock').value = (frame / hz).toFixed(1) + ' s'
    $('#dip-wet').textContent = percentage(stats.wet)
    $('#dip-coverage').textContent = percentage(stats.coverage)
    $('#dip-sediment').textContent = stats.sediment
    $('#dip-position').value = percentage(current / 1000)
    graph()
  }
  function status() {
    const state = active
      ? playback
        ? 'replay'
        : 'live'
      : (playback && frame === samples.length) || frame >= limit
        ? 'done'
        : frame
          ? 'paused'
          : 'idle'
    win.dataset.state = state
    $('#dip-mode').textContent = {
      idle: tr('等待操作', 'Ready'),
      live: tr('记录中', 'Recording'),
      paused: tr('已暂停', 'Paused'),
      replay: tr('重放中', 'Replaying'),
      done: tr('结束', 'Complete'),
    }[state]
    const b = control('pause')
    const text = active ? tr('暂停', 'Pause') : frame ? tr('继续', 'Resume') : tr('开始', 'Start')
    b.innerHTML = icon(active ? 'Pause' : 'Play') + text
    b.title = text
    b.setAttribute('aria-label', text)
    b.disabled = frame >= limit && !active
    control('next').disabled = b.disabled
    control('replay').disabled = control('save').disabled = !samples.length
    control('load').disabled = !saved()
    marker.hidden = playback && active
    view.playing = active
    view.dirty = true
    refresh()
  }
  function pause() {
    active = false
    clock = 0
    drag = null
    sound.stop()
    status()
  }
  function begin() {
    if (frame >= limit) return
    if (playback && frame === samples.length) playback = false
    active = true
    fx.unlock()
    sound.step(current / 1000, stats.wet, pan())
    status()
  }
  function reset(track = []) {
    sound.stop()
    clearTimeout(timer)
    $('.dip-caption').textContent = ''
    samples = track.slice()
    active = playback = false
    current = target = frame = clock = 0
    drag = null
    slider.value = 0
    model.resetDip()
    model.phase = 0.01
    stats = model.dip(0)
    status()
  }
  function replay(track) {
    if (!track?.length) return
    reset(track)
    playback = true
    begin()
  }
  function setTarget(n) {
    if (frame >= limit) {
      caption('轨迹已满，请清空后重试', 'Clear to start another run')
      slider.value = current
      return
    }
    if (playback) {
      samples = samples.slice(0, frame)
      playback = false
      status()
    }
    slider.value = target = clamp(n)
    if (!active) begin()
  }
  function advance(dt) {
    if (!active) return true
    clock += dt * hz * rate
    while (clock >= 1 && active) {
      clock -= 1
      if (playback) {
        current = target = samples[frame]
        slider.value = current
      } else {
        current += Math.max(-61, Math.min(61, target - current))
        samples.push(current)
      }
      stats = model.dip(current / 1000)
      model.phase = 0.23 + 0.56 * stats.coverage
      sound.step(current / 1000, stats.wet, pan())
      frame++
      if ((playback && frame === samples.length) || frame >= limit) pause()
      else if (frame === 1) status()
    }
    if (frame !== Number(win.dataset.frame)) refresh()
    return true
  }
  const bar = model.handle.object.parent
  const pan = () => model.handle.object.getWorldPosition(new Vector3()).project(view.camera).x
  function screen(y) {
    const pt = bar.localToWorld(new Vector3(0, y, 0)).project(view.camera)
    return new Vector2(((pt.x + 1) * canvas.clientWidth) / 2, ((1 - pt.y) * canvas.clientHeight) / 2)
  }
  function place() {
    const p = screen(-0.6)
    marker.style.left = p.x + 'px'
    marker.style.top = p.y + 'px'
    marker.classList.toggle('dim', !!frame || !!drag)
  }
  function pointer(e) {
    const r = canvas.getBoundingClientRect()
    return new Vector2(e.clientX - r.left, e.clientY - r.top)
  }
  function bind(event, fn) {
    canvas.addEventListener(event, fn, { signal, capture: true })
  }
  bind('pointerdown', (e) => {
    if (drag || e.button !== 0 || view.drag.size || !e.isPrimary) return
    const a = screen(-1),
      ab = screen(1).sub(a),
      p = pointer(e)
    const t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1, ab.lengthSq())))
    if (p.distanceTo(a.addScaledVector(ab, t)) > Math.max(25, ab.length() * 0.064)) return
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    view.velocity.set(0, 0)
    const span = bar.parent.localToWorld(new Vector3(-0.076, -1.33, 0).add(bar.position)).project(view.camera)
    const orig = bar.getWorldPosition(new Vector3()).project(view.camera)
    const axis = new Vector2(
      ((span.x - orig.x) * canvas.clientWidth) / 2,
      ((orig.y - span.y) * canvas.clientHeight) / 2,
    )
    if (axis.length() < 65) axis.set(0, canvas.clientHeight * 0.42)
    drag = { id: e.pointerId, p, axis, depth: current }
    setTarget(current)
  })
  bind('pointermove', (e) => {
    if (e.pointerId !== drag?.id) return
    e.stopImmediatePropagation()
    setTarget(drag.depth + (1000 * pointer(e).sub(drag.p).dot(drag.axis)) / drag.axis.lengthSq())
  })
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    bind(ev, (e) => {
      if (e.pointerId === drag?.id) {
        drag = null
        e.stopImmediatePropagation()
      }
    })
  const toggle = () => (active ? pause() : begin())
  Object.assign(view, {
    macro: false,
    tracking: false,
    rack: 0,
    onPlay: toggle,
    playing: false,
    operate: advance,
    afterRender: place,
    onHide: () => {
      if (active) pause()
    },
    lensChange: null,
    onChange: null,
  })
  function framing() {
    view.reset(true)
    view.camera.position.y = 0.021
    view.targetZoom = view.zoom = 1.06
    view.dirty = true
  }
  const hide = () => {
    if (document.hidden) pause()
  }
  document.addEventListener('visibilitychange', hide, { signal })
  window.addEventListener('pagehide', pause, { signal })
  function close() {
    if (closed) return
    closed = true
    abort.abort()
    clearTimeout(timer)
    sound.stop()
    view.drag.clear()
    view.playing = false
    model.resetDip()
    model.handle.depth = priorDepth
    anchor.replaceWith(canvas)
    canvas.setAttribute('aria-label', label)
    view.restorePose(pose)
    Object.assign(view, previous)
    model.seek(pose.phase)
    view.resize()
    if (win.open) win.close()
    win.remove()
    restore()
  }
  control('close').onclick = close
  win.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  win.onclose = close
  win.onkeydown = (e) => {
    if (e.key === ' ' && !e.defaultPrevented && !e.target.closest('button,input')) {
      e.preventDefault()
      toggle()
    }
  }
  control('micro').onclick = () => {
    pause()
    openWorld({viewer:view,icon,z:29,demo:119,tab:'reaction',pose:view.capturePose(),
      track:{samples:samples.slice(),frame},
      storeTrack:({dip})=>{
        if(!dip || closed || !dip.edited) return
        samples=dip.samples.slice()
        frame=dip.at
        current=target=samples[frame-1]??0
        slider.value=current
        stats=model.seekDip(samples,frame)
        playback=frame<samples.length
        status()
      }})
  }
  control('view').onclick = framing
  control('in').onclick = () => view.zoomBy(1.22)
  control('out').onclick = () => view.zoomBy(1 / 1.22)
  control('sound').onclick = () => {
    fx.set(!fx.enabled)
    muted()
    if (!fx.enabled) sound.stop()
  }
  control('rate').onclick = () => {
    rate = rate === 1 ? 0.5 : rate === 0.5 ? 0.25 : 1
    control('rate').textContent = rate + '×'
  }
  control('next').onclick = () => {
    if (active) pause()
    if (frame >= limit) return
    if (playback && frame === samples.length) playback = false
    active = true
    clock = 1
    advance(0)
    pause()
  }
  control('pause').onclick = toggle
  control('reset').onclick = () => reset()
  control('replay').onclick = () => replay(samples)
  control('save').onclick = () => {
    if (active) pause()
    try {
      localStorage.setItem(storage, JSON.stringify({ seed: 26129, hz, samples }))
      status()
      caption('已保存到本机', 'Saved locally')
    } catch {
      caption('浏览器禁止保存', 'Storage unavailable')
    }
  }
  control('load').onclick = () => replay(saved())
  slider.oninput = () => setTarget(+slider.value)
  for (const b of win.querySelectorAll('[data-place]')) b.onclick = () => setTarget(+b.dataset.place)
  win.showModal()
  muted()
  framing()
  reset()
  view.resize()
  return close
}
