import { tr, translateControls } from './i18n/index.js'
import * as T from 'three'
import './lens.css'
// [target magnification, x/y of focus in camera space, distance from centre]
export const lenses = {
  119: [1.73, -0.055, -0.14, 0.046],
  47: [3.27, 0.09, 0.2, 0.05],
  50: [3.31, 0.0, 0.193, 0.14],
  51: [2.1, 0, -0.115, 0],
  82: [2.44, 0, -0.12, 0.22],
  12: [3.3, 0, 0, 0],
  19: [2.48, 0, -0.18, 0],
  83: [2.18, -0.095, 0.104, 0.328],
}
export const featured = [119, 47, 12, 19, 82, 83, 51, 50]
const pos = new T.Vector3()
export function takeLens(view) {
  const m = view.model,
    id = m.hand.z,
    row = lenses[id]
  if (!row) return
  const [zoom, x, y, z] = row
  const p = m.phase || 0
  const loose =
    id === 119 ? 0.085 : id === 19 ? 0.218 : id === 47 ? 0.116 : id === 12 ? 0.01 : id === 83 ? 0.31 : 0.015
  let f =
    view.macro && !view.isGripping?.()
      ? T.MathUtils.smoothstep(p, loose, loose + (id === 19 ? 0.117 : 0.179))
      : 0

  if (m.focusPoint) {
    m.root.updateWorldMatrix(true, false)
    pos.copy(m.focusPoint).applyMatrix4(m.root.matrixWorld)
    // A fixed perspective is retained when handling the rig. Follow a moving
    // reaction in the plane of the tray without following high-frequency jitter.
    if (id === 19) {
      pos.x *= 0.71
      pos.y = pos.y * 0.76 - 0.015
    }
    if (id === 119) {
      pos.x = x
      pos.y = y + 0.13 * (1 - T.MathUtils.smoothstep(p, 0.12, 0.24))
    }
    if (id === 83) {
      pos.copy(m.focusPoint)
    }
  } else pos.set(x, y, z)
  if (id === 51) pos.y -= 0.332 * T.MathUtils.smoothstep(p, 0.535, 0.895)
  m.focalDepth = pos.z * f + (view.rack || 0)
  if (view.manual || (!view.macro && !view.tracking)) return
  view.tracking = f !== 0
  view.camera.position.x = pos.x * f
  view.camera.position.y = pos.y * f
  const mobile = Math.min(1, view.camera.aspect * 0.85)
  const mag = zoom * (0.92 + mobile * 0.08) + (m.nd || 0) * 0.53
  view.camera.zoom = view.zoom = view.targetZoom = 1 + (mag - 1) * f
  view.camera.updateProjectionMatrix()
  view.onLens?.(view.zoom)
}
export function lensPanel(view, id, icon) {
  const bar = document.querySelector('#lens')
  const focus = !!lenses[id]
  if (!view || !id) {
    bar.hidden = true
    return
  }
  bar.hidden = false
  bar.innerHTML =
    `<button class="films" data-en="Close-ups" data-cmd="portfolio">${icon('Grid2x2')}微距精选 <small>08</small></button>` +
    (focus
      ? `<button class="macro-switch" aria-pressed="true" data-en="Track the reaction during playback" title="播放时跟随反应区域">${icon('Scan')}<span data-en="Track">跟焦</span></button>
 <button class="lens-options" data-en="Lens settings" aria-label="镜头设置" aria-expanded="false">${icon('SlidersHorizontal')}${id === 12 ? '<span data-en="ND">减光</span>' : ''}</button>
 <div class="settings" hidden><label data-en="Focus">焦平面<input aria-label="焦平面" data-en="Focal plane" data-control="focus" type="range" min="-74" max="74" value="0"><output>自动</output></label>
 ${id === 12 ? '<label data-en="ND filter">减光镜<input type="range" aria-label="减光镜" data-en="ND filter" data-control="nd" min="0" max="100" value="0"><output>正常</output></label>' : ''}
 <label data-en="Light">展灯<input type="range" aria-label="展灯方向" data-en="Light direction" data-control="angle" min="-180" max="180" value="0"><output>0°</output></label>
 <button class="clean-view" data-en="Hide controls">${icon('Maximize')}纯净画面</button>
 </div>`
      : '')
  translateControls(bar)
  view.macro = focus
  view.manual = false
  view.rack = 0
  view.onLens = (z) => {
    document.querySelector('#scale').textContent = Math.round(100 * z) + '%'
  }
  view.lensChange = () => {
    bar.querySelector('.macro-switch')?.setAttribute('aria-pressed', view.macro && !view.manual)
  }
  if (!focus) return
  const toggle = bar.querySelector('.macro-switch')
  const settings = bar.querySelector('.settings')
  const open = bar.querySelector('.lens-options')
  toggle.onclick = () => {
    view.macro = !view.macro || view.manual
    view.manual = false
    if (!view.macro) {
      view.camera.position.x = view.camera.position.y = 0
      view.model.focalDepth = 0
      view.targetZoom = 1
      view.onChange(view)
    }
    if (view.macro && !view.model.phase) view.onPlay?.()
    view.dirty = true
    view.lensChange()
  }
  open.onclick = () => {
    settings.hidden = !settings.hidden
    open.setAttribute('aria-expanded', !settings.hidden)
  }
  bar.querySelector('.clean-view').onclick = () => {
    settings.hidden = true
    open.setAttribute('aria-expanded', false)
    if (!document.body.classList.contains('full')) document.querySelector('[data-cmd=expand]').click()
    document.body.classList.add('unframed')
    if (document.body.classList.contains('armed')) view.onPlay?.()
  }
  refreshLensLabels()
  for (const input of settings.querySelectorAll('input')) {
    input.oninput = () => {
      const value = +input.value
      if (input.dataset.control === 'nd') {
        view.model.setND?.(value / 100)
      } else if (input.dataset.control === 'angle') {
        view.relight(value)
      } else {
        view.rack = value / 100
      }
      refreshLensLabels()
      view.dirty = true
    }
  }
}
export function refreshLensLabels() {
  for (const input of document.querySelectorAll('#lens [data-control]')) {
    const value = +input.value
    const out = input.nextElementSibling
    switch (input.dataset.control) {
      case 'nd':
        out.value = value ? (value / 10).toFixed(1) + tr(' 档', ' stops') : tr('正常', 'Off')
        break
      case 'angle':
        out.value = value + '°'
        break
      default:
        out.value = value
          ? value > 0
            ? tr('近 ', 'Near ') + value
            : tr('远 ', 'Far ') + -value
          : tr('自动', 'Auto')
    }
  }
}
export function portfolio(icon, experiments, poster, open) {
  const dialog = document.createElement('dialog')
  dialog.id = 'portfolio'
  dialog.setAttribute('aria-label', tr('微距精选', 'Macro collection'))
  dialog.innerHTML = `<div class="plateHeading"><div><small>MACRO CINEMA　 /　 01 — 08</small><h2>${tr('微距精选', 'Macro collection')}</h2></div><button style="margin-left:auto" aria-label="${tr('关闭精选', 'Close collection')}" class="dismiss">${icon('X')}</button></div><div class="films-grid">${featured.map((z, i) => `<button data-film="${z}"><img alt="" src="${poster(z)}"><span><small>0${i + 1}</small>${experiments(z).title}</span>${icon('Play')}</button>`).join('')}</div>`
  document.body.append(dialog)
  dialog.onclick = (ev) => {
    const item = ev.target.closest('[data-film]')
    if (item) {
      dialog.close()
      open(+item.dataset.film)
    } else if (ev.target === dialog || ev.target.closest('.dismiss')) dialog.close()
  }
  dialog.onclose = () => dialog.remove()
  dialog.showModal()
}
