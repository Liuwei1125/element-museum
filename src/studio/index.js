import { hasSample, specimen } from '../models/index.js'
import { tr, nameOf } from '../i18n/index.js'
import { rigs, lightStand } from './environment.js'
import './style.css'
import { createDesk, toolbar, formats, preview } from './desk.js'

const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const stops = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22]
const rigsLabel = () => ({
  gallery: tr('展柜', 'Gallery'),
  silk: tr('柔光棚', 'Softbox'),
  lab: tr('实验室', 'Laboratory'),
  daylight: tr('窗边', 'Window'),
  dark: tr('暗场', 'Dark field'),
  backlit: tr('逆光', 'Backlight'),
})
function range(key, title, min, max, step) {
  return `<label class="exposure-control"><span>${title}</span><output for="shoot-${key}"></output><input id="shoot-${key}" type="range" min="${min}" max="${max}" step="${step}"></label>`
}
export function photoStudio(view, element, icon) {
  if (!view || view.model.seek || view.booth) return
  const win = document.createElement('dialog')
  const naming = nameOf(element)
  const rigNames = rigsLabel()
  win.id = 'studio'
  win.setAttribute('aria-labelledby', 'studio-name')
  const $ = (s) => win.querySelector(s)
  const action = (key, label, text = label) =>
    `<button data-shoot="${key}" aria-label="${label}" title="${label}">${text}</button>`
  win.innerHTML = `<div class="studio-top">
 <div><small>ELEMENT MUSEUM　/　STUDIO</small><h2 id="studio-name">${tr('微距摄影', 'Macro studio')} <b>${element.symbol}　${naming}</b></h2></div>
 ${action('album', tr('作品集', 'Collection'), icon('Images') + '<span>' + tr('作品集', 'Collection') + '</span>')}
 ${action('reset', tr('重置', 'Reset'), icon('RotateCcw') + tr('重置', 'Reset'))}
 ${action('close', tr('关闭', 'Close'), icon('X'))}</div>
 <div class="studio-body"><div class="photobox">
   ${toolbar(icon, action)}
   <div class="finder"><div class="negative-paper"><div class="negative-gate"><div class="thirds" hidden></div><div class="focusMark" hidden></div></div><canvas class="negative-matte" aria-hidden="true"></canvas></div>
     <div class="frameStatus"></div>
   ${hasSample(element.z) ? action('sample', tr('切换主展品与对照样品', 'Switch specimen'), icon('Layers') + '<span></span>') : ''}
     <div class="studioProgress" hidden><span role="status"></span><small></small><progress max="1" value="0"></progress>${action('abort', tr('取消拍摄', 'Cancel exposure'))}</div>
     ${preview(action)}
   </div>
   ${formats()}
   <div class="viewHint">${icon('Scan')}<span>${tr('点标本对焦 · 拖动旋转 · 滚轮或双指缩放', 'Tap to focus · Drag to rotate · Pinch or scroll to zoom')}</span><output></output></div>
 </div>
 <div class="studio-panel">
   <div class="studio-group"><h3>${tr('布光', 'Lighting')}</h3><div class="rigs">${Object.entries(rigNames)
     .map(
       ([k, v]) =>
         `<button data-rig="${k}"><i style="background:radial-gradient(circle at 34% 28%,${rigs[k][0]},${rigs[k][1]})"></i>${v}</button>`,
     )
     .join('')}</div>
   ${range('light', tr('灯光角度', 'Light angle'), -180, 180, 1)}</div>
   <div class="studio-group">
   <h3>${tr('镜头', 'Lens')}${action('auto', tr('自动焦点', 'Auto focus'), icon('Scan') + tr('自动焦点', 'Auto focus'))}</h3>
   ${range('focus', tr('焦平面', 'Focus plane'), -200, 200, 1)}
   ${range('stop', tr('光圈', 'Aperture'), 0, stops.length - 1, 1)}
   ${range('ev', tr('曝光补偿', 'Exposure'), -3, 3, 0.1)}
   ${range('zoom', tr('放大倍率', 'Magnification'), 0.42, 5, 0.01)}
   </div>
   <div class="studio-aids">${action('pan', tr('平移', 'Pan'))}${action('peaking', tr('峰值对焦', 'Peaking'))}${action('grid', tr('构图线', 'Grid'))}${action('fringe', tr('色差', 'Fringing'))}</div>
   <p class="studio-note">${tr('焦平面以展台中心为零。玻璃与辉光可能无法锁焦。', 'Focus is relative to the exhibit centre. Glass and glow may not lock focus.')}</p>
   <div class="shutter">${action('shoot', tr('拍摄', 'Shoot'), icon('Camera') + tr('拍摄', 'Shoot'))}${action('stack', tr('景深合成', 'Focus stack'), icon('Layers') + tr('景深合成', 'Focus stack'))}</div>
 </div></div>`
  document.body.append(win)
  const anchor = document.createComment('view')
  const canvas = view.canvas
  canvas.before(anchor)
  const finder = $('.negative-gate')
  finder.prepend(canvas)
  const old = view.capturePose()
  const start = {
    look: view.look,
    spin: view.spin,
    manual: view.manual,
    velocity: view.velocity.clone(),
    pointer: { ...view.pointer },
  }
  let stand = lightStand(view),
    revert = null
  let target,
    markTimer = 0,
    desk,
    closed = false
  const input = (key) => $('#shoot-' + key)
  const control = (key) => $('[data-shoot=' + key + ']')
  const write = (key, v, text) => {
    const node = input(key)
    if (+node.value !== v) node.value = v
    node.previousElementSibling.value = text
  }
  const format = (n) => (n > 0 ? '+' : '') + n.toFixed(1)
  const autoPlane = () =>
    5 -
    (view.model.focus ?? Math.min(0.63, view.size.z * view.pivot.scale.x * (element.z === 83 ? 0.355 : 0.276)))
  function focus(value, manual) {
    target = clamp(value, 3, 7)
    if (view.reduced || booth.focus == null) booth.focus = target
    view.targetPlane = target
    const n = Math.round(100 * (5 - target))
    write('focus', n, (n > 0 ? '+' : '') + n + ' ' + (n > 0 ? tr('近', 'near') : n < 0 ? tr('远', 'far') : ''))
    control('auto').setAttribute('aria-pressed', !manual)
    view.dirty = true
  }
  const booth = (view.booth = {
    pointer: start.pointer,
    pick(z, x, y) {
      focus(z, true)
      const mark = $('.focusMark')
      mark.hidden = false
      mark.style.left = x + 'px'
      mark.style.top = y + 'px'
      clearTimeout(markTimer)
      markTimer = setTimeout(() => (mark.hidden = true), 1150)
    },
    resetFocus() {
      focus(autoPlane(), false)
      view.look = false
    },
    step(dt) {
      if (Math.abs(booth.focus - target) > 0.0002) {
        booth.focus += (target - booth.focus) * (1 - Math.exp(-17 * dt))
        view.dirty = true
      }
      if (Math.abs(view.targetZoom - +input('zoom').value) > 0.005)
        write('zoom', view.targetZoom, view.targetZoom.toFixed(2) + '×')
      if (+input('light').value !== view.lightAngle) write('light', view.lightAngle, view.lightAngle + '°')
    },
  })
  function toggleSample() {
    const light = view.lightAngle
    stand.dispose()
    if (revert) {
      revert()
      revert = null
    } else revert = view.previewSample(specimen(element.z, true))
    stand = lightStand(view)
    view.relight(light)
    view.spin = view.look = false
    view.velocity.set(0, 0)
    view.microscope = true
    view.manual = true
    booth.focus = null
    focus(autoPlane(), false)
    write('zoom', view.targetZoom, view.targetZoom.toFixed(2) + '×')
    scene()
  }
  function scene() {
    const change = control('sample')
    if (change) {
      change.setAttribute('aria-pressed', !!revert)
      change.querySelector('span').textContent = revert
        ? tr('返回主展品', 'Main exhibit')
        : tr('拍对照样品', 'Other sample')
    }
    const [a, b] = rigs[booth.rig]
    finder.style.background = `radial-gradient(circle farthest-corner at 42% 36%,${a},${b})`
    stand.set(booth.rig, booth.ev)
    for (const el of win.querySelectorAll('[data-rig]'))
      el.setAttribute('aria-pressed', el.dataset.rig === booth.rig)
    $('.frameStatus').textContent = `ƒ/${booth.stop}　 ${format(booth.ev)} EV`
    for (const key of ['pan', 'peaking', 'grid', 'fringe'])
      control(key).setAttribute('aria-pressed', booth[key])
    canvas.style.cursor = booth.pan ? 'move' : ''
    $('.thirds').hidden = !booth.grid
    desk?.layout()
  }
  function init(reset = false) {
    if (reset) view.reset(true)
    view.look = view.spin = false
    view.microscope = true
    view.velocity.set(0, 0)
    Object.assign(booth, {
      rig: 'gallery',
      stop: 4,
      ev: 0,
      pan: false,
      peaking: false,
      grid: false,
      fringe: false,
      focus: null,
    })
    focus(view.targetPlane ?? autoPlane(), !!view.targetPlane)
    write('light', view.lightAngle, view.lightAngle + '°')
    write('zoom', view.targetZoom, view.targetZoom.toFixed(2) + '×')
    write('stop', stops.indexOf(booth.stop), 'ƒ/' + booth.stop)
    write('ev', 0, '0.0 EV')
    scene()
  }
  const controls = {
    focus: (n) => focus(5 - n / 100, true),
    light(n) {
      view.relight(n)
      write('light', n, n + '°')
    },
    stop(n) {
      booth.stop = stops[n]
      write('stop', n, 'ƒ/' + booth.stop)
      scene()
    },
    ev(n) {
      booth.ev = n
      write('ev', n, format(n) + ' EV')
      scene()
    },
    zoom(n) {
      view.zoomBy(n / view.targetZoom)
      write('zoom', n, n.toFixed(2) + '×')
    },
  }
  for (const [key, update] of Object.entries(controls)) input(key).oninput = (e) => update(+e.target.value)
  function pending(value) {
    win.classList.toggle('developing', value)
    $('.studio-panel').inert = value
    control('reset').disabled = value
    if (control('sample')) control('sample').hidden = value
    canvas.inert = value
  }
  function restore() {
    if (view.booth !== booth) return
    clearTimeout(markTimer)
    canvas.style.cursor = ''
    anchor.replaceWith(canvas)
    view.booth = null
    stand.dispose()
    revert?.()
    if (!view.model.seek && view.model.element === element.z) {
      view.restorePose(old)
      view.look = start.look
      view.spin = start.spin
      view.manual = start.manual
      view.velocity.copy(start.velocity)
      view.pointer = start.pointer
      view.onChange?.(view)
    }
    view.resize()
    win.remove()
    if (location.hash.toLowerCase() === '#studio/' + element.symbol.toLowerCase()) {
      try {
        history.replaceState(null, '', '#' + element.symbol)
      } catch {}
    }
    win.onRestored?.()
  }
  function close() {
    if (closed) return
    closed = booth.cancelled = true
    desk.dispose()
    if (win.open) win.close()
    if (!booth.busy) restore()
  }
  win.cancelStudio = () => {
    close()
    return booth.busy
  }
  win.oncancel = (e) => {
    e.preventDefault()
    if (!desk.escape()) close()
  }
  win.onclose = close
  win.onclick = (e) => {
    const el = e.target.closest('button')
    if (!el) return
    const { rig, shoot: key } = el.dataset
    if (rig) {
      booth.rig = rig
      scene()
    }
    if (['pan', 'peaking', 'grid', 'fringe'].includes(key)) {
      booth[key] = !booth[key]
      scene()
    }
    if (key === 'close') close()
    if (key === 'reset') init(true)
    if (key === 'sample') toggleSample()
    if (key === 'auto') booth.resetFocus()
    if (key === 'shoot' || key === 'stack') {
      booth.focus = target
      desk.shoot(key === 'stack')
    }
  }
  desk = createDesk(win, view, element, icon, {
    pending,
    onClose: restore,
    setFocus(factor) {
      const manual = control('auto').getAttribute('aria-pressed') === 'false'
      focus(manual ? 5 - (5 - target) * factor : autoPlane(), manual)
    },
  })
  win.showModal()
  init()
  if (!view.targetPlane || control('auto').getAttribute('aria-pressed') === 'true') focus(autoPlane(), false)
}
