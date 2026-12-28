import { tr } from './i18n/index.js'
import { plateGuide } from './plate-guide.js'

export function plateBar(icon) {
  return `<div class="plateBar">
    <div class="plateModes" role="group" aria-label="${tr('比较方式', 'Comparison mode')}">
      <button data-plate-mode="pair">${icon('Images')}${tr('并排', 'Pair')}</button>
      <button data-plate-mode="wipe"><i></i>${tr('划动对照', 'Wipe')}</button>
      <button data-plate-mode="blend">${icon('Layers')}${tr('叠印对齐', 'Overlay')}</button>
    </div>
    <div class="plateCue"></div>
  </div>`
}

export function plateAdjustment(icon) {
  return `<div class="plateAdjustment" hidden>
    <label>${tr('旋转照片', 'Angle')}<input type="range" min="-180" max="180" step="1" value="0" aria-label="${tr('旋转照片', 'Photo rotation')}"><output></output></label>
    <label hidden>${tr('不透明度', 'Opacity')}<input type="range" min="5" max="95" value="50" aria-label="${tr('照片不透明度', 'Photo opacity')}"><output></output></label>
    <button class="plateFit">${icon('Scan')}${tr('恢复对齐', 'Realign')}</button>
  </div>`
}

// The photograph stays in its own layer. It never becomes the model's texture
// and no rendered pixel or second rendering context is needed to align the pair.
export function alignPlate(dialog, viewer, icon, labelModel) {
  const el = (selector) => dialog.querySelector(selector)
  const views = el('.plateViews'),
    img = el('.photoPan img'),
    pan = el('.photoPan')
  const [less, reset, more] = dialog.querySelectorAll('.platePhoto .plateZoom button')
  const controls = el('.plateAdjustment')
  const [angle, opacity] = controls.querySelectorAll('input')
  const [degree, alpha] = controls.querySelectorAll('output')
  const divider = document.createElement('div')
  divider.className = 'plateDivider'
  divider.hidden = true
  divider.tabIndex = 0
  divider.setAttribute('role', 'slider')
  divider.setAttribute('aria-label', tr('实拍与模型分割线', 'Photo and model divider'))
  divider.setAttribute('aria-valuemin', '0')
  divider.setAttribute('aria-valuemax', '100')
  divider.innerHTML = '<i>' + icon('ChevronLeft') + icon('ChevronRight') + '</i>'
  views.append(divider)

  let mode = 'pair',
    wanted = 'pair',
    fraction = 50,
    crop,
    available = false
  let pair,
    overlay,
    frame,
    travel = 0,
    frozen = null
  const blank = () => ({ zoom: 1, dx: 0, dy: 0, angle: 0 })
  const pointers = new Map()
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max))

  function setDivider(value) {
    fraction = clamp(Math.round(value), 0, 100)
    views.style.setProperty('--seam', fraction + '%')
    divider.setAttribute('aria-valuenow', fraction)
    divider.setAttribute('aria-valuetext', tr('实拍 ', 'Photo ') + fraction + '%')
  }
  function dragSeam(ev) {
    const rect = views.getBoundingClientRect()
    setDivider(((ev.clientX - rect.left) * 100) / rect.width)
  }
  divider.onpointerdown = (ev) => {
    divider.setPointerCapture(ev.pointerId)
    dragSeam(ev)
  }
  divider.onpointermove = (ev) => {
    if (divider.hasPointerCapture(ev.pointerId)) dragSeam(ev)
  }
  divider.onkeydown = (ev) => {
    const step = ev.shiftKey ? 10 : 2
    const dest = {
      ArrowLeft: fraction - step,
      ArrowDown: fraction - step,
      ArrowRight: fraction + step,
      ArrowUp: fraction + step,
      Home: 0,
      End: 100,
      PageUp: fraction + 10,
      PageDown: fraction - 10,
    }
    if (!(ev.key in dest)) return
    ev.preventDefault()
    setDivider(dest[ev.key])
  }

  // All shifts are normalised to the reference frame, so rotating a phone
  // preserves the focal point even if its letterboxing changes.
  function measure() {
    const w = pan.clientWidth,
      h = pan.clientHeight
    const ratio = img.naturalWidth / img.naturalHeight || 1
    const contain = Math.min(h, w / ratio)
    let unit = contain
    if (mode !== 'pair') {
      const { x, y, z } = viewer.size
      const offset = z * (viewer.model.fit ?? 1) * 1.98 * 0.042
      const fit = (aspect) => Math.max(y, x / aspect, z * 0.55) + offset
      unit = (h * fit(4 / 3)) / fit(w / h)
    }
    return { w, h, ratio, contain, unit }
  }
  function display() {
    if (!frame || !pan.clientHeight || !img.naturalWidth) return
    const { w, h, ratio, contain, unit } = measure()
    const r = (frame.angle * Math.PI) / 180
    const H = unit * frame.zoom,
      W = ratio * H
    const margin = mode === 'pair' ? -1 : 0.74
    const hx = Math.abs(Math.cos(r) * W) + Math.abs(Math.sin(r) * H)
    const hy = Math.abs(Math.sin(r) * W) + Math.abs(Math.cos(r) * H)
    const mx = Math.max(0, ((hx + margin * w) / unit) * 0.5)
    const my = Math.max(0, ((hy + margin * h) / unit) * 0.5)
    frame.dx = clamp(frame.dx, -mx, mx)
    frame.dy = clamp(frame.dy, -my, my)
    img.style.transform = `translate3d(${frame.dx * unit}px,${frame.dy * unit}px,0) rotate(${frame.angle}deg) scale(${H / contain})`
    pan.style.cursor = mode === 'pair' && frame.zoom === 1 ? 'zoom-in' : 'grab'
    reset.textContent = Math.round(100 * (mode === 'pair' ? frame.zoom : (frame.zoom * 100) / crop[0])) + '%'
    degree.value = frame.angle + '°'
    angle.value = frame.angle
    alpha.value = opacity.value + '%'
    pan.style.opacity = mode === 'blend' ? opacity.value / 100 : 1
  }
  let initialCrop = false
  function setCrop() {
    const [height, rotation = 0, cx = 50, cy = 50] = crop
    const ratio = img.naturalWidth / img.naturalHeight
    if (!ratio) {
      initialCrop = true
      return
    }
    initialCrop = false
    const a = (rotation * Math.PI) / 180
    const x = ((50 - cx) / 100) * ratio,
      y = (50 - cy) / 100
    const zoom = height / 100
    overlay = {
      zoom,
      angle: rotation,
      dx: zoom * (x * Math.cos(a) - y * Math.sin(a)),
      dy: zoom * (y * Math.cos(a) + x * Math.sin(a)),
    }
    frame = overlay
    display()
  }
  function scale(factor, point) {
    const { w, h, unit } = measure()
    const z = frame.zoom
    const rect = pan.getBoundingClientRect()
    const dx = point ? (point.clientX - rect.left - w * 0.5) / unit : 0
    const dy = point ? (point.clientY - rect.top - h * 0.5) / unit : 0
    frame.zoom = mode === 'pair' ? clamp(z * factor, 1, 6) : clamp(z * factor, 0.25, 8)
    frame.dx = dx + ((frame.dx - dx) * frame.zoom) / z
    frame.dy = dy + ((frame.dy - dy) * frame.zoom) / z
    display()
  }
  angle.oninput = () => {
    const a = ((+angle.value - frame.angle) * Math.PI) / 180
    const x = frame.dx,
      y = frame.dy
    frame.dx = x * Math.cos(a) - y * Math.sin(a)
    frame.dy = y * Math.cos(a) + x * Math.sin(a)
    frame.angle = +angle.value
    display()
  }
  opacity.oninput = display
  more.onclick = () => scale(1.4)
  less.onclick = () => scale(1 / 1.4)
  reset.onclick = () => {
    if (mode === 'pair') scale(1 / frame.zoom)
    else setCrop()
  }
  el('.plateFit').onclick = () => {
    viewer.reset()
    viewer.look = false
    frozen = { model: viewer.model, spin: false, look: true }
    labelModel()
    setDivider(50)
    opacity.value = 50
    setCrop()
  }
  pan.tabIndex = 0
  pan.setAttribute('role', 'group')
  pan.setAttribute(
    'aria-label',
    tr(
      '照片。按加减键缩放，方向键移动，Home 复位',
      'Photo. Use plus and minus to zoom, arrow keys to move or Home to reset.',
    ),
  )
  pan.onkeydown = (ev) => {
    const amount = ev.shiftKey ? 0.04 : 0.008
    if (ev.key === 'Home') reset.click()
    else if (ev.key === '+' || ev.key === '=') scale(1.08)
    else if (ev.key === '-') scale(1 / 1.08)
    else if (ev.key.startsWith('Arrow')) {
      frame.dx += { ArrowLeft: -amount, ArrowRight: amount }[ev.key] || 0
      frame.dy += { ArrowUp: -amount, ArrowDown: amount }[ev.key] || 0
      display()
    } else return
    ev.preventDefault()
  }
  pan.onwheel = (ev) => {
    ev.preventDefault()
    scale(Math.exp(-0.002 * ev.deltaY), ev)
  }
  const distance = () => {
    const [a, b] = [...pointers.values()]
    return b ? Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY) : 0
  }
  pan.onclick = (ev) => {
    if (mode === 'pair' && travel < 5 && ev.detail <= 1) scale(frame.zoom === 1 ? 2.4 : 1 / frame.zoom, ev)
  }
  pan.onpointerdown = (ev) => {
    travel = pointers.size ? Infinity : 0
    pan.setPointerCapture(ev.pointerId)
    pointers.set(ev.pointerId, ev)
  }
  pan.onpointermove = (ev) => {
    const a = pointers.get(ev.pointerId)
    if (!a) return
    const d = distance(),
      dx = ev.clientX - a.clientX,
      dy = ev.clientY - a.clientY
    travel += Math.hypot(dx, dy)
    pointers.set(ev.pointerId, ev)
    if (d > 0) {
      const [p, q] = [...pointers.values()]
      scale(distance() / d, { clientX: (p.clientX + q.clientX) / 2, clientY: (p.clientY + q.clientY) / 2 })
    } else {
      const { unit } = measure()
      frame.dx += dx / unit
      frame.dy += dy / unit
      display()
    }
  }
  pan.onlostpointercapture = pan.onpointercancel = pan.onpointerup = (ev) => pointers.delete(ev.pointerId)
  img.onload = () => (initialCrop && mode !== 'pair' ? setCrop() : display())
  const obs = new ResizeObserver(display)
  obs.observe(pan)

  function resume() {
    if (frozen && viewer?.model === frozen.model && !viewer.spin && !viewer.look) {
      viewer.look = frozen.look
      viewer.spin = frozen.spin
    }
    frozen = null
  }
  const unfreeze = () => {
    frozen = null
  }
  viewer?.canvas.addEventListener('pointerdown', unfreeze)
  viewer?.canvas.addEventListener('keydown', unfreeze)
  el('.plateMesh .plateZoom').addEventListener('click', unfreeze)
  function choose(next) {
    const entering = mode === 'pair' || !overlay
    mode = available ? next : 'pair'
    const paired = mode === 'pair'
    dialog.dataset.align = mode
    for (const b of dialog.querySelectorAll('[data-plate-mode]')) {
      b.setAttribute('aria-pressed', b.dataset.plateMode === mode)
    }
    el('.plateModes').hidden = !available
    el('.plateCue').textContent =
      mode === 'blend'
        ? tr(
            '拖动照片找准轮廓，切到划动可旋转模型。',
            'Drag the photo into place. Switch to Wipe to rotate the model.',
          )
        : mode === 'wipe'
          ? tr(
              '拖动中线对照。左侧移照片，右侧转模型。',
              'Drag the divider. Move the photo on the left, rotate the model on the right.',
            )
          : !crop
            ? tr(
                '资料不足以对齐轮廓，仅供并排查阅。',
                'Insufficient detail for alignment. Side-by-side viewing only.',
              )
            : !viewer
              ? tr('静态预览。可放大原照。', 'Still preview. Zoom the photo for detail.')
              : !available
                ? tr(
                    '主展品与原照形态不同。切回对照样品以重叠观察。',
                    'The exhibit differs. Select Photo match to align the images.',
                  )
                : tr(
                    '可比较局部形态。两侧比例、视角与光源各异。',
                    'Compare local features. Scale, angle and lighting vary.',
                  )
    divider.hidden = mode !== 'wipe'
    controls.hidden = paired
    opacity.parentElement.hidden = mode !== 'blend'
    if (paired) {
      resume()
      frame = pair
    } else {
      if (entering) {
        frozen = { model: viewer.model, spin: viewer.spin, look: viewer.look }
        viewer.look = viewer.spin = false
        viewer.velocity.set(0, 0)
      }
      frame = overlay || blank()
      if (!overlay) setCrop()
    }

    initialCrop = !paired && !overlay
    viewer?.resize()
    labelModel()
    display()
  }
  for (const b of dialog.querySelectorAll('[data-plate-mode]')) {
    b.onclick = () => {
      wanted = b.dataset.plateMode
      choose(wanted)
    }
  }
  return {
    showFocus() {
      if (mode === 'blend') choose('wipe')
    },
    update(z, matches, changed) {
      const [preset, zh, en] = plateGuide[z]
      crop = preset
      available = Boolean(viewer && crop && matches)
      if (changed) {
        pointers.clear()
        pair = blank()
      }
      setDivider(50)
      opacity.value = 50
      overlay = null
      el('.plateGuide').textContent = tr(zh, en)
      el('.plateGuide').hidden = Boolean(crop && !available)
      choose(wanted)
    },
    resume,
    close() {
      resume()
      viewer?.canvas.removeEventListener('pointerdown', unfreeze)
      viewer?.canvas.removeEventListener('keydown', unfreeze)
      obs.disconnect()
    },
  }
}
