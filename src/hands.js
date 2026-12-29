import { tr, demo } from './i18n/index.js'
import * as T from 'three'
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const V = (...args) => new T.Vector3(...args)
const projected = (world, camera, rect) => {
  const p = world.clone().project(camera)
  return new T.Vector2(rect.x + (0.5 + 0.5 * p.x) * rect.width, rect.y + (0.5 - 0.5 * p.y) * rect.height)
}
const continuous = { left: [-1, 0], right: [1, 0], sweep: [1, 0], down: [0, 1], up: [0, -1] }
const portions = {
  7: 0.282,
  8: 0.25,
  14: 0.565,
  17: 0.228,
  34: 0.60,
  35: 0.002,
  47: 0.224,
  52: 0.3,
  119: 0.231,
  57: 0.44,
  58: 0.18,
  59: 0.49,
  72: 0.525,
  83: 0.619,
  95: 0.361,
  104: 0.43,
  105: 0.413,
}
const allowed = new Set(['fire', 'throw', 'pipette'])

// Project the tool's actual moving mesh every time the camera moves. Grab on
// a camera-facing plane and convert the release velocity to specimen space.
export function hands(v, fx, icon, commit, preview) {
  const canvas = v.canvas,
    view = canvas.parentElement
  const marker = document.createElement('div')
  marker.className = 'hotspots'
  marker.innerHTML = '<div class="pathline"></div><div class="goal"></div><div class="grip"></div>'
  view.append(marker)
  const aim = marker.querySelector('.goal'),
    grip = marker.querySelector('.grip'),
    path = marker.querySelector('.pathline')
  let hand,
    op,
    m,
    z,
    method,
    drag = null,
    armed = false,
    task,
    holdStart,
    rect,
    src,
    dest,
    dir
  const now = () => performance.now()
  const camera = v.camera
  function prompt() {
    if (!task) return
    const text = armed ? tr(op.guide, demo(z).gesture) : tr('重新动手操作', 'Try it yourself')
    task.classList.toggle('primed', armed)
    task.setAttribute(
      'aria-label',
      armed ? text + tr('，点击此处可示范', '. Click for a demonstration.') : text,
    )
    task.innerHTML =
      icon(armed ? 'Hand' : 'Undo2') +
      '<b>' +
      text +
      '</b><small>' +
      (armed ? tr('示范', 'Demo') : tr('复位', 'Reset')) +
      '</small>'
    canvas.setAttribute(
      'aria-label',
      text +
        tr(
          '。空格播放或暂停，拖动空白处转动，滚轮缩放',
          '. Space to play or pause. Drag the background to rotate. Scroll to zoom.',
        ),
    )
  }
  function place(el, point, origin) {
    el.style.left = point.x - origin.left + 'px'
    el.style.top = point.y - origin.top + 'px'
  }
  function points() {
    rect = canvas.getBoundingClientRect()
    const host = view.getBoundingClientRect()
    hand.space.updateWorldMatrix(true, true)
    camera.updateMatrixWorld()
    const original = hand.object.getWorldPosition(V())
    src = projected(original, camera, rect)
    dest = m.target ? projected(hand.space.localToWorld(m.target.clone()), camera, rect) : null
    if (z === 119)
      dest = projected(
        original
          .clone()
          .add(new T.Vector3(0, -1.33, 0).applyQuaternion(v.pivot.quaternion).multiplyScalar(v.pivot.scale.x)),
        camera,
        rect,
      )
    if (dir && !dest) {
      let span = Math.min(rect.height, rect.width) * 0.209
      // Te's dial is on the right edge of the bench. Keep the target
      // inside the canvas and the grip centred on the rotating dial.
      if (z === 52) span = Math.max(30, Math.min(span, rect.right - src.x - 8))
      dest = src.clone().addScaledVector(dir, span)
    }
    if (drag && dir) {
      dest = drag.end
      src = z === 52 ? drag.anchor : drag.anchor.clone().lerp(dest, drag.amount)
    }
    place(grip, src, host)
    if (dest) {
      place(aim, dest, host)
      const d = dest.clone().sub(src)
      path.style.width = Math.max(0, d.length() - 46) + 'px'
      path.style.transform = 'rotate(' + Math.atan2(d.y, d.x) + 'rad)'
      place(path, src.clone().addScaledVector(d.clone().normalize(), 23), host)
      path.hidden = drag != null || d.length() < 48
    } else path.hidden = true
    aim.hidden = !dest
  }
  function reset() {
    if (!hand) return
    drag = null
    armed = true
    v.dirty = true
    marker.hidden = false
    marker.className = 'hotspots ' + method
    marker.style.setProperty('--turn', '0deg')
    m.reset?.()
    v.model.resetLab?.()
    if (hand.space.userData.aim) hand.space.userData.aim.set(0, 0, 0)
    if (z === 10) hand.space.userData.touched = false
    if (z === 44) hand.space.userData.origin.set(-0.39, -0.15)
    v.model.seek(0)
    preview(0)
    v.idling = !!m.idle
    document.body.classList.add('armed')
    prompt()
    points()
  }
  function disengage() {
    drag = null
    armed = false
    v.idling = false
    marker.hidden = true
    document.body.classList.remove('armed')
    v.dirty = true
    if (task) prompt()
  }
  function planePoint(pos, plane) {
    const ray = new T.Raycaster()
    ray.setFromCamera(
      { x: (2 * (pos.x - rect.left)) / rect.width - 1, y: 1 - (2 * (pos.y - rect.top)) / rect.height },
      camera,
    )
    const hit = ray.ray.intersectPlane(plane, V())
    return hand.space.worldToLocal(hit || V())
  }
  function gestureProgress(part) {
    if (method === 'hold') return part * 0.16
    if (!dir || (method === 'dial' && z !== 52)) return 0
    return part * (portions[z] ?? 0.39)
  }
  function activate() {
    const part = drag?.amount || 0
    if (z === 119 && part) m.depth = 1 - ((1 - T.MathUtils.smoothstep(part, 0, 1)) * 1.33) / 0.65
    const progress = z === 10 ? clamp((now() - holdStart) / 1730, 0.014, 0.32) : gestureProgress(part)
    disengage()
    commit(z === 119 ? 0.231 : progress)
  }
  function touch(pos) {
    const a = planePoint(pos, drag.plane)
    if (z === 10) {
      const asset = hand.space,
        point = asset.worldToLocal(hand.space.localToWorld(a.clone()))
      point.y -= 0.128
      point.z = Math.sqrt(Math.max(0.012, 0.95 - point.x ** 2 - point.y ** 2))
      asset.userData.touched = true
      asset.userData.touchTarget.copy(point.normalize())
    }
    if (z === 44) hand.space.userData.origin.set(clamp(a.x, -0.91, 0.91), clamp(a.y, -0.86, 0.86))
    if (method === 'sky')
      hand.space.userData.aim?.set(clamp(a.x, -0.72, 0.72), clamp(a.y - 0.15, -0.45, 0.39), 0)
  }
  function press(e) {
    if (!armed || drag || e.button !== 0 || !e.isPrimary || v.drag.size) return
    points()
    const pt = new T.Vector2(e.clientX, e.clientY)
    const radius = Math.max(
      31,
      Math.min(rect.width, rect.height) *
        (allowed.has(method)
          ? 0.125
          : method === 'sky'
            ? 0.513
            : method === 'dial' || method === 'switch'
              ? 0.112
              : op.r * 0.354),
    )
    const delta = pt.distanceTo(src)
    let hit = delta <= radius
    if (!hit && allowed.has(method)) {
      const ray = new T.Raycaster()
      ray.setFromCamera(
        { x: (2 * (pt.x - rect.left)) / rect.width - 1, y: 1 - (2 * (pt.y - rect.top)) / rect.height },
        camera,
      )
      hit = ray
        .intersectObject(hand.object, true)
        .some(({ object: o }) => !o.isSprite && !o.material?.isShaderMaterial && o.visible)
    }
    if (!hit) return
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    fx.unlock()
    const anchor = hand.object.getWorldPosition(V())
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()), anchor)
    const local = hand.space.worldToLocal(anchor)
    drag = {
      id: e.pointerId,
      started: pt,
      last: pt,
      time: now(),
      anchor: src,
      end: dest,
      amount: 0,
      plane,
      point: local,
      velocity: V(),
      offset: local.clone().sub(planePoint(pt, plane)),
    }
    v.spin = v.look = false
    v.velocity.set(0, 0)
    v.dirty = true
    v.onChange?.(v)
    marker.classList.add('grabbing')
    holdStart = now()
    if (method === 'sky' || method === 'touch') touch(pt)
    if (z === 10 || method === 'fire') v.idling = true
    if (method === 'hold') {
      v.idling = true
      fx.cue('switch', 0.27)
    }
    if (method === 'switch') m.paint?.(1)
    if (method === 'dial') fx.cue('knob', 0.24)
    if (method === 'pipette' || method === 'throw' || method === 'fire')
      fx.cue(
        method === 'throw'
          ? 'metal'
          : method === 'pipette'
            ? 'glass'
            : op.acoustic === 'gas'
              ? 'metal'
              : 'lighter',
        0.22,
      )
  }
  function translate(pos) {
    const q = planePoint(pos, drag.plane).add(drag.offset)
    const elapsed = Math.max(0.01, (now() - drag.time) / 1000)
    q.x = clamp(q.x, -1.85, 1.85)
    q.y = clamp(q.y, -1.42, 1.48)
    if (q.distanceTo(drag.point) > 0.0001) {
      drag.velocity.lerp(q.clone().sub(drag.point).divideScalar(elapsed).clampLength(0, 6), 0.63)
      drag.time = now()
    }
    drag.point = q
    const d = projected(hand.space.localToWorld(q.clone()), camera, rect).distanceTo(dest)
    const limit = Math.max(26, m.radius * Math.min(rect.width, rect.height) * 0.347)
    drag.good =
      method === 'throw'
        ? Math.abs(q.x - m.target.x) < m.radius * 1.1 &&
          q.y > m.target.y - 0.22 &&
          (q.y < 0.64 || Math.abs(q.x) < 0.59 || drag.velocity.x < -0.5)
        : d < limit
    if (method === 'throw' && pos.y > dest.y + limit * 0.75) drag.good = false
    if (method !== 'throw' && drag.good) q.lerp(m.target, 0.41)
    m.move(q)
    if (method === 'fire') {
      if (!drag.good) drag.contact = 0
      else if (!drag.contact && drag.started.distanceTo(pos) > 5) drag.contact = now()
    }
    marker.classList.toggle('ready', drag.good)
  }
  function amount(n) {
    drag.amount = clamp(n, 0, 1)
    marker.style.setProperty('--turn', 360 * drag.amount + 'deg')
    preview(gestureProgress(drag.amount))
    // The Te preview already paints the dial from the live temperature
    // difference. A linear override here would snap back on release.
    if (z !== 52) m.paint?.(drag.amount)
    v.dirty = true
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return
    e.stopImmediatePropagation()
    const pt = new T.Vector2(e.clientX, e.clientY)
    drag.last = pt
    if (allowed.has(method)) translate(pt)
    else if (dir) {
      const d = pt.clone().sub(drag.started).dot(dir)
      const span = drag.end.clone().sub(drag.anchor)
      amount(
        z === 119
          ? pt.clone().sub(drag.started).dot(span) / Math.max(1156, span.lengthSq())
          : d / (z === 52 ? span.length() : Math.max(34, span.length())),
      )
    } else if (z === 10 || z === 44 || method === 'sky') touch(pt)
    v.dirty = true
  }
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return
    e.stopImmediatePropagation()
    const pt = new T.Vector2(e.clientX, e.clientY)
    if (e.type !== 'pointerup') {
      fx.silence()
      reset()
      return
    }
    if (allowed.has(method)) {
      translate(pt)
      if (drag.good && drag.started.distanceTo(pt) > 5) {
        if (now() - drag.time > 119) drag.velocity.set(0, 0, 0)
        m.drop(method === 'throw' ? drag.point : m.target, drag.velocity)
        activate()
        return
      }
    } else if (
      method === 'switch' ||
      method === 'sky' ||
      method === 'touch' ||
      (dir && drag.amount >= (z === 119 ? 0.65 : 0.59)) ||
      (method === 'hold' && drag.amount > 0.95)
    ) {
      activate()
      return
    }
    reset()
    marker.classList.add('retry')
    setTimeout(() => marker.classList.remove('retry'), 470)
  }
  for (const [type, fn] of Object.entries({
    pointerdown: press,
    pointermove: move,
    pointerup: release,
    pointercancel: release,
    lostpointercapture: release,
  }))
    canvas.addEventListener(type, fn, true)
  v.isGripping = () => !!drag
  v.operate = () => {
    if (!armed) return false
    if (drag?.contact && now() - drag.contact > 105) {
      m.drop(m.target, drag.velocity)
      activate()
      return true
    }
    if (drag && z === 10) {
      const p = clamp((now() - holdStart) / 1730, 0.014, 0.32)
      preview(p)
      fx.sync(0.014 + (((now() - holdStart) / 10000) % 0.78), 1, true, camera)
      v.idling = true
    }
    if (drag && method === 'hold') {
      amount((now() - holdStart) / 690)
      if (drag.amount >= 1) {
        activate()
        return true
      }
    }
    m.idle?.(v.t)
    return true
  }
  v.afterRender = () => {
    if (armed) points()
  }
  return {
    reset,
    refreshLanguage: prompt,
    disengage,
    get armed() {
      return armed
    },
    bind(model, id, button) {
      hand = model.hand
      z = id
      m = hand.part
      op = hand.spec
      method = op.method
      task = button
      if (z === 44 || z === 10 || method === 'sky') hand.space = model.root.children[0]
      dir =
        method === 'dial'
          ? new T.Vector2(m.reverse ? -1 : 1, 0)
          : continuous[method]
            ? new T.Vector2(...continuous[method])
            : null
      grip.innerHTML = icon(
        dir
          ? 'MousePointer2'
          : method === 'switch' || method === 'sky'
            ? 'MousePointerClick'
            : method === 'hold' || method === 'touch'
              ? 'Fingerprint'
              : 'Hand',
      )
      aim.innerHTML = dir ? '' : icon('Plus')
      fx.bind(z, hand)
    },
  }
}
