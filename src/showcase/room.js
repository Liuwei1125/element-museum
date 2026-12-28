import { tr, english, nameOf, exhibit } from '../i18n/index.js'
import { elements } from '../data/elements.ts'
import inventory from '../../docs/collection.json'
import { cases, arc, rotunda } from './rotunda.js'
import { displayAction } from './mounts.js'
import { attachXR } from './xr.js'
import './room.css'

const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const wrap = (i) => ((i % cases.length) + cases.length) % cases.length
const serial = (i) => String(i + 1).padStart(2, '0')
const element = (i) => elements[cases[i] - 1]

export function openRoom({ viewer, player, icon, select, showcase }) {
  const box = document.createElement('dialog')
  box.id = 'rotunda'
  box.setAttribute('aria-labelledby', 'rotunda-title')
  const $ = (s) => box.querySelector(s)
  const button = (cmd, glyph, label, caption = false) =>
    `<button data-room="${cmd}" title="${label}" aria-label="${label}">${icon(glyph)}${caption ? '<span>' + label + '</span>' : ''}</button>`
  const key = (k) => $('[data-room="' + k + '"]')
  box.innerHTML = `
    <canvas tabindex="0" aria-label="${tr('左右环顾，上下看，点展台走近。方向键移动。', 'Drag to look around, tap a plinth to approach. Arrow keys to move.')}"></canvas>
    <div class="rt-top">
      <h2 id="rotunda-title">${icon('Box')} ${tr('元素圆厅', 'Rotunda')}</h2>
      <div class="rt-tools">
        <span class="rt-xr" hidden></span>
        ${button('screen', 'Clapperboard', tr('专题展映', 'Showcase'), true)}
        ${button('clean', 'ScanEye', tr('纯净画面 · H', 'Hide controls · H'))}
        ${button('close', 'X', tr('返回主馆', 'Exit rotunda'))}
      </div>
    </div>
    <div class="rt-bottom">
      <div class="rt-legend">
        <div class="rt-name" aria-live="polite" aria-atomic="true">
          <strong></strong>
          <div><small></small><h3></h3></div>
        </div>
        <div class="rt-action">
          ${button('prev', 'ChevronLeft', tr('上一件', 'Previous'))}
          ${button('step', 'Move3d', tr('走近', 'Approach'), true)}
          ${button('next', 'ChevronRight', tr('下一件', 'Next'))}
        </div>
        <div class="rt-visit">
          ${button('photo', 'Camera', tr('微距摄影', 'Open studio'))}
          ${button('visit', 'ArrowUpRight', tr('查看标本', 'Specimen'), true)}
        </div>
      </div>
      <div class="rt-rail">
        ${button('play', 'Play', tr('自动漫游', 'Guided walk'))}
        <div role="group" aria-label="${tr('选择展台', 'Choose a plinth')}">
        ${cases.map((_, i) => `<button title="${nameOf(element(i))}" aria-label="${serial(i)} ${nameOf(element(i))}" data-stand="${i}">${element(i).symbol}</button>`).join('')}
        </div>
      </div>
      <p class="rt-help"></p>
    </div>
    <div class="rt-load" role="status">${tr('正在布展…', 'Opening gallery…')}</div>`
  const canvas = $('canvas'),
    load = $('.rt-load')
  const buttons = [...box.querySelectorAll('[data-stand]')]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController(),
    { signal } = events
  const pointers = new Map()
  let yaw = 0,
    radius = 0,
    tilt = 0,
    heading = 0,
    goal = 0,
    aim = 0,
    index = 0,
    near = false,
    clean = false
  let frame = 0,
    timestamp = 0,
    auto = 0,
    idle = 0,
    stage,
    closed = false
  const oldHold = viewer.holdFrame
  if (viewer.playing) player.play()
  viewer.holdFrame = true
  document.body.append(box)
  box.showModal()
  canvas.focus({ preventScroll: true })
  const detach = attachXR({
    host: $('.rt-xr'),
    getZ: () => {
      guide(false)
      return cases[index]
    },
  })
  function schedule() {
    if (!frame && !closed && !document.hidden) frame = requestAnimationFrame(render)
  }
  function update() {
    const e = element(index)
    box.dataset.item = String(e.z)
    box.dataset.near = String(near)
    $('.rt-name strong').textContent = e.symbol
    $('.rt-name small').textContent = serial(index) + ' / 12　' + nameOf(e)
    $('.rt-name h3').textContent = tr(inventory[e.z - 1].title, exhibit(e.z)[0])
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === index))
    const label = near ? tr('退回', 'Step back') : tr('走近', 'Approach')
    key('step').innerHTML = icon(near ? 'Undo2' : 'Move3d') + '<span>' + label + '</span>'
    key('step').title = label
    key('step').setAttribute('aria-label', label)
    $('.rt-help').textContent =
      (near
        ? tr('拖动旋转标本', 'Drag to rotate the specimen')
        : tr('滑动环顾 · 点展台走近', 'Drag to look around · Tap a plinth')) +
      tr('　 /　 三维模拟 · 非等比例', '　 /　 3D simulation · Not to scale')
  }
  function guide(flag) {
    clearTimeout(auto)
    auto = 0
    key('play').innerHTML = icon(flag ? 'Pause' : 'Play')
    key('play').title = flag ? tr('暂停漫游', 'Pause walk') : tr('自动漫游', 'Guided walk')
    key('play').setAttribute('aria-label', key('play').title)
    key('play').setAttribute('aria-pressed', flag)
    if (flag) {
      auto = setTimeout(
        () => {
          go(index + Number(near), true)
          guide(true)
        },
        near ? 6800 : 2200,
      )
    }
  }
  function go(i, approach = near) {
    index = wrap(i)
    const target = index * arc
    heading = yaw + Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw))
    aim = 0
    goal = Number(approach)
    near = approach
    update()
    schedule()
  }
  function render(now) {
    frame = 0
    if (closed || document.hidden) return
    if (!stage) {
      try {
        stage = rotunda(canvas, english)
        stage.resize()
      } catch (error) {
        console.warn(error)
        load.textContent = tr(
          '圆厅无法启用，请返回主馆或进入专题展映。',
          'Cannot open the hall. Return to the museum or choose Showcase.',
        )
        box.classList.add('rt-error')
        return
      }
    }
    // Pull back on the arc between neighbouring plinths before approaching.
    const dt = clamp((now - timestamp) / 1000, 1 / 240, 1 / 15)
    timestamp = now
    const blend = reduced.matches ? 1 : 1 - Math.exp(-6.2 * dt)
    const ease = (v, t) => (Math.abs(t - v) < 0.00025 ? t : v + (t - v) * blend)
    yaw = ease(yaw, heading)
    tilt = ease(tilt, aim)
    const delta = Math.abs(heading - yaw)
    radius = ease(radius, goal * (1 - 0.68 * clamp(delta / arc)))
    try {
      stage.draw(yaw, radius, tilt)
      load.hidden = true
    } catch (error) {
      console.warn(error)
      load.hidden = false
      load.textContent = tr('画面加载失败，请切换专题展映。', 'Rendering failed. Please switch to Showcase.')
      box.classList.add('rt-error')
      guide(false)
      return
    }
    if (yaw !== heading || radius !== goal || tilt !== aim) schedule()
  }
  const resize = new ResizeObserver(() => {
    stage?.resize()
    schedule()
  })
  resize.observe(canvas)
  function close(navigation = false) {
    if (closed) return
    closed = true
    clearTimeout(auto)
    clearTimeout(idle)
    cancelAnimationFrame(frame)
    events.abort()
    resize.disconnect()
    detach()
    stage?.dispose()
    if (box.open) box.close()
    box.remove()
    viewer.holdFrame = oldHold
    viewer.dirty = true
    if (navigation !== true && location.hash.toLowerCase() === '#hall') {
      try {
        history.replaceState(null, '', '#Bi')
      } catch {}
    }
  }
  function visit(photo) {
    const pose = stage?.pose(index)
    close()
    select(cases[index], false, false)
    if (pose) {
      viewer.pivot.quaternion.copy(pose)
      viewer.amount = displayAction(cases[index])
      viewer.t = 1.8
      viewer.model.update?.(viewer.t, viewer.amount, { x: 0, y: 0 })
      viewer.look = false
      viewer.dirty = true
    }
    if (photo) document.querySelector('[data-cmd="studio"]').click()
    else viewer.canvas.focus({ preventScroll: true })
  }
  function pure() {
    clean = !clean
    box.classList.toggle('rt-clean', clean)
    if (clean) canvas.focus({ preventScroll: true })
    else key('clean').focus({ preventScroll: true })
  }
  const actions = {
    close,
    screen: () => {
      close()
      showcase()
    },
    clean: pure,
    play: () => guide(!auto),
    visit: () => visit(false),
    photo: () => visit(true),
    prev: () => go(index - 1),
    next: () => go(index + 1),
    step: () => go(index, !near),
    in: () => go(index, true),
    out: () => go(index, false),
    home: () => go(0, false),
  }
  function command(k) {
    if (!['play', 'clean'].includes(k)) guide(false)
    actions[k]?.()
  }
  box.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.stand !== undefined) {
      guide(false)
      go(Number(b.dataset.stand))
    } else if (b.dataset.room) command(b.dataset.room)
  }
  const keys = {
    arrowleft: 'prev',
    a: 'prev',
    arrowright: 'next',
    d: 'next',
    arrowup: 'in',
    w: 'in',
    arrowdown: 'out',
    s: 'out',
    ' ': 'play',
    h: 'clean',
    home: 'home',
    enter: 'step',
  }
  box.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    if (e.target.closest('button') && ['Enter', ' '].includes(e.key)) return
    const k = keys[e.key.toLowerCase()]
    if (!k) return
    e.preventDefault()
    if (!e.repeat) command(k)
  }
  box.oncancel = (e) => {
    e.preventDefault()
    if (clean) pure()
    else close()
  }
  box.onclose = close
  const gap = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  function travel(by) {
    guide(false)
    goal = clamp(goal + by)
    aim = 0
    near = goal > 0.55
    update()
    schedule()
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || pointers.size >= 2 || !stage) return
    guide(false)
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, tap: true })
    if (pointers.size === 2) for (const p of pointers.values()) p.tap = false
  }
  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const span = pointers.size === 2 ? gap() : 0
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    if (Math.hypot(p.x - p.sx, p.y - p.sy) > 4) p.tap = false
    if (span > 0) travel((gap() - span) / 190)
    else if (!p.tap) {
      const unit = 1 / Math.min(canvas.clientHeight, canvas.clientWidth)
      if (near) stage.turn(index, dx * unit * 4, dy * unit * 4)
      else {
        heading -= dx * unit * 1.7
        aim = clamp(aim + dy * unit * 1.6, -0.8, 1.47)
        const i = wrap(Math.round(heading / arc))
        if (index !== i) {
          index = i
          update()
        }
      }
      schedule()
    }
  }
  canvas.onpointerup = (e) => {
    const p = pointers.get(e.pointerId)
    const pinch = pointers.size === 2
    pointers.delete(e.pointerId)
    if (pinch) go(index, near)
    if (p?.tap) {
      if (clean) {
        pure()
        return
      }
      const i = stage.pick(e.clientX, e.clientY)
      if (i >= 0) go(i, true)
    }
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      travel(-e.deltaY * (e.deltaMode ? 0.065 : 0.002))
      clearTimeout(idle)
      idle = setTimeout(() => {
        if (!closed && !auto) go(index, near)
      }, 370)
    },
    { passive: false },
  )
  box.leaveForNavigation = () => close(true)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) guide(false)
      else schedule()
    },
    { signal },
  )
  reduced.addEventListener(
    'change',
    () => {
      guide(false)
      schedule()
    },
    { signal },
  )
  guide(false)
  update()
  schedule()
}
