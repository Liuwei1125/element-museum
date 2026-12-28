import { tr, translateControls, nameOf } from '../i18n/index.js'
import { elements } from '../data/elements.ts'
import { specimen } from '../models/index.js'
import { experiment } from '../experiments/index.js'
import { programs } from './programs.js'
import { openRoom } from './room.js'
import './style.css'

const number = (n) => String(n).padStart(2, '0')
const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n))
const ease = (n) => 0.5 - Math.cos(Math.PI * clamp(n)) * 0.5
const time = (seconds) => number(Math.floor(seconds / 60)) + ':' + number(Math.floor(seconds % 60))

export function installShowcase({ viewer, player, icon, select, poster }) {
  const entry = document.createElement('button')
  entry.id = 'showcase-open'
  entry.dataset.en = 'Showcase'
  entry.setAttribute('aria-haspopup', 'dialog')
  entry.setAttribute('aria-keyshortcuts', 'g')
  entry.setAttribute('aria-label', '专题展映')
  entry.title = '专题展映'
  entry.innerHTML = icon('Clapperboard') + '<span data-en="Showcase">专题展映</span>'
  const tabs = document.querySelector('.table-head .tabs')
  tabs.append(entry)
  translateControls(tabs)
  let program = 0
  const room = () => {
    if (ready()) openRoom({ viewer, player, icon, select, showcase: () => entry.click() })
  }
  const ready = () =>
    !document.querySelector('dialog[open]') &&
    !document.body.matches('.full,.tour') &&
    !viewer.holdFrame &&
    !viewer.drag.size &&
    !viewer.isGripping?.()
  document.addEventListener('keydown', (e) => {
    if (
      e.defaultPrevented ||
      e.repeat ||
      e.isComposing ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest('input,textarea,select,[contenteditable]') ||
      !['g', 'r'].includes(e.key.toLowerCase()) ||
      !ready()
    )
      return
    e.preventDefault()
    if (e.key.toLowerCase() === 'r') room()
    else entry.click()
  })
  entry.onclick = () => {
    if (!ready()) return
    const list = programs(tr),
      canvas = viewer.canvas
    const modal = document.createElement('dialog')
    modal.id = 'showcase'
    modal.setAttribute('aria-labelledby', 'sc-name')
    const $ = (sel) => modal.querySelector(sel)
    const cmd = (k) => $('[data-sc="' + k + '"]')
    const button = (k, g, label, extra = '', text = '') =>
      `<button data-sc="${k}" aria-label="${label}" title="${label}" ${extra}>${icon(g)}${text}</button>`
    modal.innerHTML = `
      <div class="sc-top">
        <h2 id="sc-name">${icon('Clapperboard')} <span>${tr('专题展映', 'Showcase')}</span></h2>
        <div class="sc-programs" role="group" aria-label="${tr('选择专题', 'Choose a theme')}">
          ${list.map((p, i) => `<button data-program="${i}"><small>${number(i + 1)}</small>${p.title}</button>`).join('')}
        </div>
        <div class="sc-tools">
          ${button('fade', 'Activity', tr('镜头过渡', 'Transitions'), 'aria-pressed="true"', `<span>${tr('过渡', 'Fades')}</span>`)}
          ${button('clean', 'ScanEye', tr('纯净画面，轻触返回', 'Hide controls, tap to restore'), 'aria-keyshortcuts="h"')}
          ${button('fullscreen', 'Maximize', tr('全屏', 'Fullscreen'), 'aria-keyshortcuts="f"')}
          ${button('exit', 'X', tr('返回展厅', 'Return to gallery'))}
        </div>
      </div>
      <div class="sc-hall">
        <div class="sc-negative">
          <div class="sc-paper"></div>
          <canvas class="sc-fade" hidden aria-hidden="true"></canvas>
          <div class="sc-edge" aria-hidden="true"></div>
          <div class="sc-glass" tabindex="0" role="group" aria-label="${tr('三维展品，拖动旋转，滚轮或双指缩放', '3D exhibit. Drag to rotate, scroll or pinch to zoom.')}"></div>
          <span class="sc-stamp">${tr('三维模拟', '3D SIMULATION')}</span>
          ${button('room', 'Box', tr('漫游圆厅', 'Explore rotunda'), '', tr('漫游圆厅', 'Explore rotunda'))}
          <span class="sc-toast" hidden role="status"></span>
          <div class="sc-tools sc-frame">
            ${button('reset', 'RotateCcw', tr('恢复运镜', 'Resume camera path'), 'hidden')}
            ${button('out', 'Minus', tr('缩小', 'Zoom out'))}
            ${button('in', 'Plus', tr('放大', 'Zoom in'))}
          </div>
        </div>
        <div class="sc-label">
          <div class="sc-record" aria-live="polite" aria-atomic="true">
            <div class="sc-kicker"></div><div class="sc-symbol"></div>
            <h3></h3><p></p>
          </div>
          <div class="sc-dest">
            ${button('visit', 'ArrowUpRight', tr('进入展项', 'Visit exhibit'))}
            ${button('photo', 'Camera', tr('打开微距摄影', 'Open macro studio'))}
          </div>
        </div>
      </div>
      <div class="sc-foot">
        <div class="sc-time">
          <div class="sc-controls">
            ${button('prev', 'ChevronLeft', tr('上一站', 'Previous stop'), 'aria-keyshortcuts="ArrowLeft"')}
            ${button('play', 'Play', tr('播放', 'Play'), 'aria-keyshortcuts="Space"')}
            ${button('next', 'ChevronRight', tr('下一站', 'Next stop'), 'aria-keyshortcuts="ArrowRight"')}
          </div>
          <span class="sc-count"></span>
          <input type="range" min="0" max="1000" step="1" value="0" aria-label="${tr('当前展项进度', 'Current exhibit progress')}">
          <span class="sc-clock"></span>
          ${button('repeat', 'Repeat', tr('循环本专题', 'Repeat this theme'), 'aria-pressed="false"')}
        </div>
        <div class="sc-sequence" role="group" aria-label="${tr('选一站', 'Choose a stop')}"></div>
      </div>`
    const stage = $('.sc-negative'),
      glass = $('.sc-glass'),
      fade = $('.sc-fade'),
      scrub = $('input')
    const sequence = $('.sc-sequence'),
      anchor = document.createComment('showcase')
    const events = new AbortController()
    const signal = events.signal
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const canFull = !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen
    const wasFull = !!document.fullscreenElement
    cmd('fullscreen').hidden = !canFull || wasFull
    // Hold the ordinary animation loop. The museum renderer and original canvas
    // stay in use while each temporary exhibit is swapped by previewSample.
    const old = {
      onChange: viewer.onChange,
      macro: viewer.macro,
      tracking: viewer.tracking,
      manual: viewer.manual,
      onLens: viewer.onLens,
      lensChange: viewer.lensChange,
      rack: viewer.rack,
      velocity: viewer.velocity.clone(),
      pointer: { ...viewer.pointer },
      holdFrame: viewer.holdFrame,
      zoom: viewer.camera.zoom,
      focus: viewer.model.focalDepth,
    }
    if (viewer.playing) player.play()
    viewer.holdFrame = true
    viewer.onChange = null
    canvas.before(anchor)
    canvas.tabIndex = -1
    stage.insertBefore(canvas, fade)
    document.body.append(modal)
    modal.showModal()
    canvas.setAttribute('aria-hidden', 'true')
    modal.dataset.mode = 'exhibit'
    let stop,
      index = 0,
      fraction = 0,
      elapsed = 0,
      playing = false,
      manual = false,
      full = false,
      loop = false,
      clean = false,
      closed = false,
      changed = true,
      revert,
      frame = 0,
      last = 0,
      fadeAnimation,
      transition = !reduce.matches,
      messageTimer = 0,
      duration = 12
    const presses = new Map()
    const current = () => list[program]
    const active = () => current().stops
    const zFor = (s) => (s.id === 119 ? 26 : s.id)
    const element = (s) => elements[zFor(s) - 1]
    const tag = (s) => (s.id === 119 ? 'Fe · Cu' : element(s).symbol)
    const updateClock = () => {
      scrub.value = Math.round(fraction * 1000)
      scrub.style.setProperty('--through', 100 * fraction + '%')
      const reading = time(Math.floor(duration * fraction)) + ' / ' + time(duration)
      const clock = $('.sc-clock')
      if (clock.textContent !== reading) {
        clock.textContent = reading
        scrub.setAttribute('aria-valuetext', reading)
      }
    }
    function play(flag) {
      playing = flag
      if (playing) last = 0
      const key = playing ? 'Pause' : fraction >= 1 ? 'RotateCcw' : 'Play'
      const label = playing
        ? tr('暂停展映', 'Pause')
        : fraction >= 1
          ? tr('重新展映', 'Replay')
          : tr('继续展映', 'Play')
      cmd('play').innerHTML = icon(key)
      cmd('play').setAttribute('aria-label', label)
      cmd('play').title = label
      modal.dataset.running = String(playing)
      schedule()
    }
    function toggle() {
      if (!playing && fraction >= 1) go(index + 1, true)
      else play(!playing)
    }
    function cancelFade() {
      fadeAnimation?.cancel()
      fadeAnimation = null
      fade.hidden = true
      fade.width = fade.height = 1
    }
    function toggleFade(on) {
      transition = on && !reduce.matches
      cmd('fade').setAttribute('aria-pressed', transition)
      if (!transition) cancelFade()
    }
    function updateMotion() {
      cmd('fade').disabled = reduce.matches
      toggleFade(!reduce.matches)
      if (reduce.matches) play(false)
    }
    function cleanView(on) {
      cancelFade()
      clean = on
      modal.classList.toggle('sc-clean', on)
      if (on) glass.focus({ preventScroll: true })
      else cmd('clean').focus({ preventScroll: true })
      resize()
    }
    function hint(message) {
      const notice = $('.sc-toast')
      if (!notice || closed) return
      notice.textContent = message
      notice.hidden = false
      clearTimeout(messageTimer)
      messageTimer = setTimeout(() => {
        notice.hidden = true
      }, 3100)
    }
    async function fullscreen() {
      if (!canFull || wasFull || cmd('fullscreen').hidden) return
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        cmd('fullscreen').hidden = true
        hint(tr('浏览器未允许全屏，已铺满当前窗口。', 'Fullscreen unavailable. The show fills this window.'))
      }
    }
    function fullChange() {
      full = !!document.fullscreenElement && !wasFull
      const label = full ? tr('退出全屏', 'Leave fullscreen') : tr('全屏', 'Fullscreen')
      cmd('fullscreen').title = label
      cmd('fullscreen').setAttribute('aria-label', label)
      cmd('fullscreen').innerHTML = icon(full ? 'Minimize' : 'Maximize')
      resize()
    }
    function schedule() {
      if (!frame && !closed && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function resize() {
      if (closed) return
      viewer.resize()
      changed = true
      schedule()
    }
    function compose() {
      const p = ease(fraction),
        track = reduce.matches ? 0.34 : p
      const view = viewer
      const t = stop.a + (stop.b - stop.a) * (stop.lab ? fraction : ease((fraction - 0.07) / 0.84))
      if (!manual) {
        view.pivot.rotation.set(
          stop.rx + (stop.lab ? 0 : 0.072) * (track - 0.5),
          stop.ry + stop.arc * (track - 0.5),
          0,
        )
        view.relight((stop.light || 0) + (stop.lab ? 0 : 39) * (track - 0.5))
        view.zoom = view.targetZoom = stop.from + (stop.to - stop.from) * track
        const vertical = Math.min(1, view.camera.aspect * 0.804)
        const start = stop.low ?? 0.24 * (stop.lift || 0)
        view.camera.position.y = (start + ((stop.lift || 0) - start) * track) * vertical
      }
      view.camera.zoom = view.zoom
      view.camera.updateProjectionMatrix()
      if (stop.lab) view.model.seek(t)
      else {
        view.t = fraction * duration
        view.target = view.amount = t
        view.model.update?.(view.t, t, { x: 0, y: 0 })
      }
      view.render()
      updateClock()
      changed = false
    }
    function tick(now) {
      frame = 0
      if (closed || document.hidden) return
      if (playing) {
        const dt = last ? clamp((now - last) / 1000, 0, 0.24) : 0
        elapsed += dt
        last = now
        fraction = clamp(elapsed / duration)
        if (elapsed >= duration + 0.75) {
          if (index + 1 < active().length || loop) go((index + 1) % active().length, true)
          else play(false)
          return
        }
      }
      if (playing || changed) compose()
      if (playing) schedule()
    }
    function drawCards() {
      const p = current()
      modal.style.setProperty('--sc-glow', p.tint)
      modal.style.setProperty('--sc-ink', p.pale)
      modal
        .querySelectorAll('[data-program]')
        .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.program === program))
      sequence.innerHTML = p.stops
        .map(
          (s, i) => `<button data-seat="${i}" aria-label="${s.title}">
        <img src="${poster(s.id, s.lab)}" alt=""><span><small>${number(i + 1)}　${tag(s)}</small>${s.title}</span>
      </button>`,
        )
        .join('')
    }
    function go(i, run = playing) {
      cancelFade()
      const blending = stop && transition
      if (blending) {
        // Only keep the outgoing frame until the new model is visible. WebGL
        // clears the default framebuffer after presentation so render it now.
        viewer.render()
        fade.width = canvas.width
        fade.height = canvas.height
        const ctx = fade.getContext('2d')
        ctx.fillStyle = '#0c111b'
        ctx.fillRect(0, 0, fade.width, fade.height)
        ctx.drawImage(canvas, 0, 0)
        fade.hidden = false
      }
      revert?.()
      index = (i + active().length) % active().length
      stop = active()[index]
      duration = stop.lab ? 14 : 11
      fraction = elapsed = 0
      manual = false
      changed = true
      cmd('reset').hidden = true
      const e = element(stop)
      const selected = sequence.querySelector('[data-seat="' + index + '"]')
      for (const b of sequence.children) b.setAttribute('aria-pressed', b === selected)
      $('.sc-kicker').textContent = stop.lab ? tr('实验剧场', 'EXPERIMENT') : tr('标本馆', 'SPECIMEN')
      $('.sc-symbol').innerHTML =
        `<b>${tag(stop)}</b> <span>${stop.id === 119 ? '26　29' : String(e.z).padStart(3, '0')}<br>${stop.id === 119 ? tr('铁与铜', 'Iron & copper') : nameOf(e)}</span>`
      $('.sc-record h3').textContent = stop.title
      $('.sc-record p').textContent = stop.hint
      $('.sc-count').textContent = number(index + 1) + ' / ' + number(active().length)
      const label = stop.lab ? tr('进入实验', 'Try experiment') : tr('查看标本', 'View specimen')
      cmd('visit').innerHTML = label + icon('ArrowUpRight')
      cmd('visit').title = label
      cmd('visit').setAttribute('aria-label', label)
      cmd('photo').hidden = stop.lab
      modal.dataset.mode = stop.lab ? 'experiment' : 'exhibit'
      modal.dataset.item = String(stop.id)
      viewer.resize()
      revert = viewer.previewSample(stop.lab ? experiment(stop.id) : specimen(stop.id))
      viewer.macro = viewer.tracking = false
      viewer.look = viewer.spin = false
      compose()
      if (blending) {
        fadeAnimation = fade.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 495,
          easing: 'cubic-bezier(.4,0,.25,1)',
        })
        fadeAnimation.onfinish = cancelFade
      }
      play(run)
    }
    function close(navigation = false) {
      if (closed) return
      closed = true
      cancelAnimationFrame(frame)
      clearTimeout(messageTimer)
      events.abort()
      observer.disconnect()
      cancelFade()
      if (full && document.fullscreenElement) document.exitFullscreen().catch(() => {})
      if (modal.open) modal.close()
      anchor.replaceWith(canvas)
      modal.remove()
      canvas.removeAttribute('aria-hidden')
      canvas.tabIndex = 0
      revert?.()
      const { zoom, focus, ...state } = old
      Object.assign(viewer, state)
      viewer.camera.zoom = zoom
      viewer.model.focalDepth = focus
      viewer.resize()
      viewer.dirty = true
      viewer.onChange?.(viewer)
      if (navigation !== true && location.hash.toLowerCase() === '#showcase') {
        try {
          history.replaceState(null, '', '#Bi')
        } catch {}
      }
    }
    function visit(photo) {
      const selected = stop
      // Carry the current angle, scale and light into the camera. Re-arm an
      // experiment at its first interactive step when the visitor takes over.
      const pose = selected.lab ? null : viewer.capturePose()
      close()
      select(zFor(selected), false, selected.lab, selected.id === 119)
      if (pose) {
        pose.light = Math.round(pose.light)
        pose.target = Number(pose.amount >= 0.5)
        viewer.restorePose(pose)
      }
      if (photo) document.querySelector('[data-cmd="studio"]').click()
      else canvas.focus({ preventScroll: true })
    }
    function takeover() {
      if (playing) play(false)
      manual = true
      cmd('reset').hidden = false
    }
    function magnify(factor) {
      takeover()
      viewer.zoom = viewer.targetZoom = clamp(viewer.zoom * factor, 0.45, 4.5)
      changed = true
      schedule()
    }
    function turn(dx, dy) {
      takeover()
      viewer.rotate(dx, dy)
      changed = true
      schedule()
    }
    function seek(p) {
      fraction = clamp(p)
      elapsed = fraction * duration
      play(false)
      changed = true
      schedule()
    }
    function previous() {
      go(index - 1)
    }
    function next() {
      go(index + 1)
    }
    function home() {
      manual = false
      cmd('reset').hidden = true
      changed = true
      schedule()
    }
    const actions = {
      room: () => {
        close()
        room()
      },
      prev: previous,
      next,
      play: toggle,
      exit: close,
      reset: home,
      fullscreen,
      clean: () => cleanView(true),
      in: () => magnify(1.2),
      out: () => magnify(1 / 1.2),
      visit: () => visit(false),
      photo: () => visit(true),
      fade: () => toggleFade(!transition),
      repeat: () => {
        loop = !loop
        cmd('repeat').setAttribute('aria-pressed', loop)
      },
    }
    modal.addEventListener('click', (e) => {
      const b = e.target.closest('button')
      if (!b) return
      if (b.dataset.program != null) {
        program = +b.dataset.program
        drawCards()
        go(0, playing)
      } else if (b.dataset.seat != null) go(+b.dataset.seat)
      else actions[b.dataset.sc]?.()
    })
    scrub.oninput = () => seek(+scrub.value / 1000)
    const keys = {
      ArrowLeft: previous,
      ArrowRight: next,
      ' ': toggle,
      Home: () => seek(0),
      End: () => seek(1),
      '+': actions.in,
      '=': actions.in,
      '-': actions.out,
      h: () => cleanView(!clean),
      f: fullscreen,
      r: home,
    }
    modal.addEventListener('keydown', (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
      if (e.target === scrub && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
      if (e.key === ' ' && e.target.closest('button') && e.target !== cmd('play')) return
      const fn = keys[e.key] || keys[e.key.toLowerCase()]
      if (!fn) return
      e.preventDefault()
      if (e.repeat && !['-', '+', '='].includes(e.key)) return
      fn()
    })
    modal.oncancel = (e) => {
      e.preventDefault()
      if (clean) cleanView(false)
      else close()
    }
    modal.onclose = close
    const span = () => {
      const [a, b] = presses.values()
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    glass.onpointerdown = (e) => {
      if (e.button !== 0 || presses.size >= 2) return
      glass.setPointerCapture(e.pointerId)
      presses.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        firstX: e.clientX,
        firstY: e.clientY,
        tap: true,
      })
      if (presses.size === 2) for (const p of presses.values()) p.tap = false
    }
    glass.onpointermove = (e) => {
      const point = presses.get(e.pointerId)
      if (!point) return
      const prev = presses.size === 2 ? span() : 0
      const dx = e.clientX - point.x,
        dy = e.clientY - point.y
      if (Math.hypot(e.clientX - point.firstX, e.clientY - point.firstY) > 4) point.tap = false
      point.x = e.clientX
      point.y = e.clientY
      if (prev > 2) magnify(span() / prev)
      else if (!point.tap) turn((3.5 * dx) / glass.clientHeight, (3.5 * dy) / glass.clientHeight)
    }
    glass.onpointerup = (e) => {
      const point = presses.get(e.pointerId)
      presses.delete(e.pointerId)
      if (point?.tap && clean) cleanView(false)
    }
    glass.onpointercancel = glass.onlostpointercapture = (e) => presses.delete(e.pointerId)
    glass.ondblclick = home
    glass.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        magnify(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.002)))
      },
      { passive: false },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) play(false)
        else resize()
      },
      { signal },
    )
    document.addEventListener('fullscreenchange', fullChange, { signal })
    modal.leaveForNavigation = () => close(true)
    reduce.addEventListener('change', updateMotion, { signal })
    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    updateMotion()
    drawCards()
    go(0, !reduce.matches)
    hint(tr('拖动旋转 · 滚轮或双指缩放', 'Drag to rotate · Scroll or pinch to zoom'))
    cmd('play').focus({ preventScroll: true })
  }
  return room
}
