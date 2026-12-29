import { Vector3, Raycaster } from 'three'
import { probeX } from './plume151-model.js'
import { sampleColors, emissions } from './nanolight151-optics.js'

export function probePanel(id, config, state, tr) {
  return `<section class="mx-probe">
 <div class="mw-split"><label for="probe-input">${tr(...config.slider)}</label><output data-mx="setting"></output></div>
 <input id="probe-input" type="range" min="0" max="1000" step="${id === 48 ? 250 : 1}" data-mx="probe" value="${Math.round(state.value * 1000)}">
 ${id === 48 ? '<div class="mx-dots">' + emissions.map((n, i) => '<button aria-label="' + n + ' nm" style="--sample:#' + sampleColors[i].toString(16) + '" data-dot="' + i + '">' + n + '</button>').join('') + '</div>' : ''}
 <div class="mw-split"><small>${tr(...config.metric)}</small><output data-mx="metric"></output></div>
 <button data-mx="guide"></button></section>`
}

// Project the sampling position from specimen space, even as the lens orbits.
// Only short taps select a sample. OrbitControls keeps its drag gestures.
export function macroProbe({ c, deck, v, model, id, state, changeProbe, tr, release }) {
  if (id === 39)
    return pushMagnet(c, v, model.root.getObjectByName('levitated-magnet'), changeProbe, release, state)
  if (![1, 26, 44, 48].includes(id)) return
  const marker = document.createElement('div')
  marker.className = 'mx-target'
  marker.setAttribute('aria-hidden', 'true')
  const caption = document.createElement('span')
  marker.append(caption)
  deck.append(marker)
  const root = model.root.children[0],
    face = model.root.getObjectByName('reaction-surface')
  const vials = id === 48 ? emissions.map((_, i) => model.root.getObjectByName('vial-' + i)) : []
  const p = new Vector3(),
    ray = new Raycaster()
  function project(u) {
    const object = id === 44 ? face : id === 48 ? vials[Math.round(u * 4)] : root
    if (id === 44) p.set(probeX(u), 0, 0.024)
    if (id === 48) p.set(0, -0.29, 0.16)
    if (id === 1) p.set(0.52 - 1.04 * u, -0.07, 0.32)
    if (id === 26) p.set(0.76 * (u - 0.5), 0.02, 0.28)
    return p.applyMatrix4(object.matrixWorld).project(v.camera)
  }
  let at
  function start(e) {
    at = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null
  }
  function end(e) {
    if (!at || !e.isPrimary || Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 6) return
    at = null
    const b = c.getBoundingClientRect(),
      x = (2 * (e.clientX - b.left)) / b.width - 1,
      y = 1 - (2 * (e.clientY - b.top)) / b.height
    if (id === 44) {
      ray.setFromCamera({ x, y }, v.camera)
      const point = ray.intersectObject(face, false)[0]?.point
      if (!point) return
      const q = face.worldToLocal(point)
      if (q.x * q.x + q.y * q.y < 1.12) changeProbe(state.value, [q.x, q.y])
      return
    }
    let best = id === 48 ? Math.max(34, b.width * 0.085) : 32,
      u
    const count = id === 48 ? 4 : 100
    for (let i = 0; i <= count; i++) {
      const m = project(i / count),
        d = Math.hypot(((m.x - x) * b.width) / 2, ((m.y - y) * b.height) / (id === 48 ? 5 : 2))
      if (d < best) {
        best = d
        u = i / count
      }
    }
    if (u != null) changeProbe(u)
  }
  c.addEventListener('pointerdown', start, true)
  c.addEventListener('pointerup', end, true)
  return {
    draw() {
      const q = project(state.value)
      marker.hidden = Math.abs(q.x) > 0.98 || Math.abs(q.y) > 0.96 || Math.abs(q.z) > 1
      const w = c.clientWidth,
        x = w * 0.5 * (q.x + 1)
      caption.style.marginLeft = Math.min(w - 32, Math.max(32, x)) - x + 'px'
      marker.style.left = 50 * (1 + q.x) + '%'
      marker.style.top = 50 * (1 - q.y) + '%'
      const label =
        id === 48
          ? emissions[Math.round(4 * state.value)] + ' nm'
          : id === 44
            ? tr('探针', 'Probe')
            : tr('取样', 'Sample')
      if (caption.textContent !== label) caption.textContent = label
    },
    dispose() {
      c.removeEventListener('pointerdown', start, true)
      c.removeEventListener('pointerup', end, true)
      marker.remove()
    },
  }
}

// Project the travel axis to CSS pixels. Rotating the apparatus reverses
// the direction of the gesture when viewed from behind.
function pushMagnet(canvas, v, mag, change, release, state) {
  const ray = new Raycaster(),
    pt = new Vector3()
  let drag = null
  const down = (e) => {
    if (!mag || !e.isPrimary || e.button !== 0 || e.shiftKey || drag || state.t < 0.31) return
    const b = canvas.getBoundingClientRect()
    ray.setFromCamera(
      { x: ((e.clientX - b.left) * 2) / b.width - 1, y: 1 - (2 * (e.clientY - b.top)) / b.height },
      v.camera,
    )
    if (!ray.intersectObject(mag, true).length) return
    const project = (x) =>
      pt.copy(mag.position).setX(x).applyMatrix4(mag.parent.matrixWorld).project(v.camera).clone()
    const d = project(0.204).sub(project(-0.204)),
      dx = d.x * b.width * 0.5,
      dy = -d.y * b.height * 0.5
    if (Math.hypot(dx, dy) < 12) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, value: 0.5 + mag.position.x / 0.408, dx, dy }
    v.velocity.set(0, 0)
    canvas.setPointerCapture(e.pointerId)
    e.stopImmediatePropagation()
    change(drag.value)
  }
  const move = (e) => {
    if (e.pointerId !== drag?.id) return
    e.stopImmediatePropagation()
    const { x, y, value, dx, dy } = drag
    change(value + ((e.clientX - x) * dx + (e.clientY - y) * dy) / (dx * dx + dy * dy))
  }
  const up = (e) => {
    if (e.pointerId !== drag?.id) return
    e.stopImmediatePropagation()
    drag = null
    if (e.type === 'pointerup') release()
  }
  const listeners = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    lostpointercapture: up,
  }
  for (const [k, f] of Object.entries(listeners)) canvas.addEventListener(k, f, true)
  return {
    draw() {},
    dispose() {
      for (const [k, f] of Object.entries(listeners)) canvas.removeEventListener(k, f, true)
    },
  }
}
