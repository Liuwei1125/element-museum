import { tr, nameOf, exhibit, modelHelp } from './i18n/index.js'
import { specimen, hasSample } from './models/index.js'
import { photos } from './specimen-photos.js'
import { plateBar, plateAdjustment, alignPlate } from './plate-align.js'
import './plates.css'

const photoKinds = {
  单质实拍: 'Element',
  放电实拍: 'Gas discharge',
  实物器件: 'Device',
  化合物: 'Compound',
  研究装置: 'Research apparatus',
  放射性样品: 'Radioactive sample',
  显微照片: 'Micrograph',
  合金实拍: 'Alloy',
  历史档案: 'Archive',
  相关材料: 'Related material',
}
const photoCredit = (a) => a.fullCredit || tr(a.credit, photoCredits[a.z] || a.credit)
const photoCredits = {
  43: 'Marco Cardin · cropped by Double sharp',
  47: 'Alchemist-hp · www.pse-mendelejew.de · edited by Waugsberg',
  84: 'Fan Haocheng',
  99: 'R. G. Haire · USDOE · retouched by Materialscientist',
  105: 'Committee for Inventions and Discoveries of the Council of Ministers of the USSR',
  106: 'Uncredited photographer · restored by Bammesk',
}
// Move the existing live canvas into the lightbox. Rotation, lamp angle and
// specimen-specific interactions survive entry and exit. No second GPU context.
export function comparePlate(e, viewer, icon, change) {
  const dialog = document.createElement('dialog')
  dialog.id = 'plates'
  dialog.setAttribute('aria-labelledby', 'plateName')
  const el = (s) => dialog.querySelector(s),
    c = viewer?.canvas || document.querySelector('.fallback')
  const anchor = document.createComment('specimen')
  const ref = (url, caption) =>
    '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + caption + icon('ExternalLink') + '</a>'
  dialog.innerHTML = `
 <div class="plateShell">
 <div class="plateHeading"><div><small>SPECIMEN  /  ARCHIVE</small><h2 id="plateName"></h2></div>
 <div class="plateStep"><button aria-label="${tr('上一件标本', 'Previous specimen')}">${icon('ChevronLeft')}</button><output></output><button aria-label="${tr('下一件标本', 'Next specimen')}">${icon('ChevronRight')}</button></div>
 <button class="dismiss" aria-label="${tr('关闭实物对照', 'Close comparison')}">${icon('X')}</button></div>
 ${plateBar(icon)}
 <div class="plateViews"><figure class="platePhoto"><div class="photoPan"><img draggable="false" alt=""></div>
 <figcaption></figcaption>
 <div class="plateZoom"><button aria-label="${tr('缩小照片', 'Zoom out photo')}">${icon('Minus')}</button><button aria-label="${tr('恢复照片比例', 'Reset photo zoom')}">100%</button><button aria-label="${tr('放大照片', 'Zoom in photo')}">${icon('Plus')}</button></div>
 </figure>
 <figure class="plateMesh"><div class="holder"></div><figcaption></figcaption>
 <button class="plateSwap" hidden></button>
 <div class="plateZoom"><button aria-label="${tr('缩小模型', 'Zoom out model')}">${icon('Minus')}</button><button aria-label="${tr('复位模型', 'Reset model')}">${icon('RotateCcw')}</button><button aria-label="${tr('放大模型', 'Zoom in model')}">${icon('Plus')}</button><button aria-label="${tr('旋转模型', 'Rotate model')}">${icon('Rotate3d')}</button><button aria-label="${tr('微距对焦', 'Macro focus')}" title="${tr('微距对焦 · 轻点表面选择焦点', 'Macro · Tap the surface to focus')}" aria-pressed="false">${icon('Scan')}</button><button aria-label="${tr('单独观察模型', 'View model alone')}" title="${tr('单独观察模型', 'View model alone')}">${icon('Maximize')}</button></div></figure></div>
 ${plateAdjustment(icon)}
 <section class="plateFoot"><h3></h3><p></p><div class="plateGuide"></div><div class="provenance"><span></span><nav></nav></div></section></div>`
  document.body.append(dialog)
  const img = el('img')
  c.before(anchor)
  el('.holder').append(c)
  const [prev, next] = dialog.querySelectorAll('.plateStep button')
  const [out, one, add, rotate, focus, solo] = dialog.querySelectorAll('.plateMesh .plateZoom button')
  const swap = el('.plateSwap')
  let restore
  function releaseSample() {
    restore?.()
    restore = null
  }
  function labelModel() {
    if (!viewer) return
    const a = viewer.model
    const title = tr(a.title.replace(e.name + ' · ', ''), exhibit(e.z)[restore ? 3 : 0])
    el('.plateMesh figcaption').textContent = viewer.microscope
      ? tr('微距 · 轻点对焦', 'Macro · Tap to focus')
      : '3D · ' + title
    swap.innerHTML =
      (restore ? tr('看主展品', 'Main exhibit') : tr('看对照样品', 'Photo match')) + icon('Repeat')
    swap.setAttribute('aria-pressed', !!restore)
    focus.setAttribute('aria-pressed', !!viewer.microscope)
    rotate.setAttribute('aria-pressed', !!viewer.spin)
    c.setAttribute('aria-label', modelHelp(tr(a.title, title)))
  }
  const alignment = alignPlate(dialog, viewer, icon, labelModel)
  swap.onclick = () => {
    alignment.resume()
    if (restore) releaseSample()
    else restore = viewer.previewSample(specimen(e.z, true))
    alignment.update(e.z, !!restore, false)
  }
  focus.onclick = () => {
    if (!viewer.microscope) alignment.showFocus()
    viewer.macroFocus(!viewer.microscope)
    labelModel()
  }
  solo.onclick = () => {
    const zoomed = dialog.classList.toggle('plateSolo')
    const label = zoomed ? tr('返回实物对照', 'Back to comparison') : tr('单独观察模型', 'View model alone')
    solo.innerHTML = icon(zoomed ? 'Minimize' : 'Maximize')
    solo.setAttribute('aria-label', label)
    solo.title = label
    viewer.resize()
  }
  dialog.oncancel = (ev) => {
    if (dialog.classList.contains('plateSolo')) {
      ev.preventDefault()
      solo.click()
    }
  }

  function refresh() {
    const a = photos[e.z]
    const title = tr(a.title, exhibit(e.z)[4])
    el('#plateName').textContent = e.symbol + '　' + nameOf(e) + tr(' · 实物对照', ' · Compare')
    el('output').textContent = String(e.z).padStart(3, '0') + ' / 118'
    el('.platePhoto figcaption').textContent = tr(a.kind, photoKinds[a.kind])
    el('.plateMesh figcaption').textContent = viewer
      ? tr('三维标本 · 拖动旋转', '3D model · Drag to rotate')
      : tr('三维标本 · 静态图', '3D model · Still')
    el('h3').textContent = title
    el('.plateFoot p').textContent = tr(a.note, exhibit(e.z)[5])
    el('.provenance span').title = a.fullCredit || a.credit
    el('.provenance span').textContent =
      photoCredit(a) + tr(' · 缩放转码为 WebP', ' · Resized and converted to WebP')
    el('nav').innerHTML =
      ref(a.url, tr('照片出处', 'Photo source')) +
      (a.attributionUrl ? ref(a.attributionUrl, 'Images of Elements') : '') +
      (a.licenseUrl
        ? ref(a.licenseUrl, a.license === '公有领域' ? tr('公有领域', 'Public domain') : a.license)
        : '') +
      ref(a.reference, tr('英国皇家化学学会', 'Royal Society of Chemistry'))
    img.alt = title
    img.src = a.src
    el('.plateMesh .plateZoom').hidden = !viewer
    swap.hidden = !viewer || !hasSample(e.z)
    if (!swap.hidden) restore = viewer.previewSample(specimen(e.z, true))
    alignment.update(e.z, !hasSample(e.z) || !!restore, true)
  }
  function shift(d) {
    alignment.resume()
    releaseSample()
    e = change(((e.z + 117 + d) % 118) + 1)
    refresh()
  }
  prev.onclick = () => shift(-1)
  next.onclick = () => shift(1)
  out.onclick = () => viewer.zoomBy(0.8)
  add.onclick = () => viewer.zoomBy(1.25)
  one.onclick = () => {
    viewer.reset()
    labelModel()
    rotate.setAttribute('aria-pressed', 'false')
  }
  rotate.onclick = () => {
    viewer.toggleSpin()
    rotate.setAttribute('aria-pressed', viewer.spin)
  }
  const sync = () => rotate.setAttribute('aria-pressed', 'false')
  c.addEventListener('pointerdown', sync)
  c.addEventListener('dblclick', labelModel)
  dialog.onkeydown = (ev) => {
    if (ev.defaultPrevented || ev.target.type === 'range') return
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault()
      shift(ev.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  el('.dismiss').onclick = () => dialog.close()
  dialog.onclick = (ev) => {
    if (ev.target === dialog) dialog.close()
  }
  dialog.onclose = () => {
    c.removeEventListener('pointerdown', sync)
    alignment.close()
    releaseSample()
    if (viewer)
      c.setAttribute('aria-label', modelHelp(tr(viewer.model.title, exhibit(viewer.model.element)[0])))
    c.removeEventListener('dblclick', labelModel)
    anchor.replaceWith(c)
    dialog.remove()
    viewer?.resize()
    document.querySelector('[data-cmd="plates"]')?.focus({ preventScroll: true })
  }
  dialog.showModal()
  refresh()
  el('.dismiss').focus()
}
