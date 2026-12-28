import { tr } from '../i18n/index.js'
import { pageGeometry, describe, legend, exportWork } from './edition.js'
import { saveWork, openAlbum } from './album.js'
import './desk.css'

export function toolbar(icon, action) {
  return `<div class="print-toolbar"><div class="negative-modes" role="group" aria-label="${tr('作品形式', 'Media')}">
  <button data-negative="photo" aria-pressed="true">${icon('Camera')}${tr('照片', 'Photo')}</button>
  <button data-negative="poster" aria-pressed="false">${icon('Layers')}${tr('海报', 'Poster')}</button>
  <button data-negative="movie" aria-pressed="false">${icon('Clapperboard')}${tr('短片', 'Film')}</button>
  </div>
  <div class="negative-ratios" role="group" aria-label="${tr('构图比例', 'Aspect ratio')}">
  ${[
    ['wide', '16:9'],
    ['portrait', '9:16'],
    ['square', '1:1'],
  ]
    .map(
      ([key, label]) =>
        `<button data-format="${key}" aria-pressed="${key === 'wide'}" title="${label}"><i></i>${label}</button>`,
    )
    .join('')}
  </div></div>`
}
export function formats() {
  return `<div class="print-controls">
  <label>${tr('输出', 'Output')}<select id="print-size"><option value="1920">HD</option><option value="3840">4K</option><option value="7680">8K</option></select></label>
  <label>${tr('时长', 'Duration')}<select id="print-length"><option value="4">4 s</option><option value="8">8 s</option></select></label>
  <label>${tr('背景', 'Backdrop')}<select id="print-alpha"><option value="opaque">JPG</option><option value="clear">${tr('透明 PNG', 'Alpha PNG')}</option></select></label>
  <label>${tr('景深', 'Depth')}<select id="print-depth"><option value="fast">${tr('实时', 'Live')}</option><option value="lens">${tr('光圈采样', 'Lens samples')}</option></select></label>
  <output></output>
  </div>`
}

export function preview(action) {
  return `<div class="printView" hidden>
    <div class="print-media" tabindex="0"><img alt="${tr('三维模拟成片', 'Rendered image')}"><video playsinline controls muted hidden></video></div>
    <div class="print-actions">${action('resume', tr('继续取景', 'Back'))}${action('actual', '1:1')}${action('savework', tr('加入作品集', 'Collect'))}
    <a id="print-file" download>${tr('保存原件', 'Download')}</a><a id="print-meta" download>${tr('参数', 'JSON')}</a></div>
    <p class="print-result" role="status"></p></div>`
}

export function createDesk(win, view, element, icon, { pending, setFocus, onClose }) {
  const $ = (s) => win.querySelector(s)
  const button = (k) => $('[data-shoot=' + k + ']')
  const finder = $('.finder'),
    paper = $('.negative-paper'),
    gate = $('.negative-gate'),
    matte = $('.negative-matte')
  const controls = $('.print-controls'),
    size = $('#print-size'),
    duration = $('#print-length'),
    alpha = $('#print-alpha'),
    depth = $('#print-depth')
  const { booth } = view
  const result = $('.printView'),
    media = $('.print-media'),
    img = $('.print-media img'),
    video = $('.print-media video'),
    link = $('#print-file'),
    json = $('#print-meta')
  const bar = $('.studioProgress'),
    meter = $('.studioProgress progress'),
    notice = $('.viewHint output')
  let current = null,
    controller,
    closed = false,
    kind = 'photo',
    ratio = 'wide'
  const small = matchMedia('(pointer: coarse) and (max-width:1024px)').matches || navigator.deviceMemory <= 2
  if (small) size.querySelector('[value="7680"]').remove()
  const settings = () => ({
    kind,
    ratio,
    definition: +size.value,
    seconds: +duration.value,
    transparent: kind === 'photo' && alpha.value === 'clear',
    aperture: depth.value === 'lens',
  })
  function layout() {
    if (!win.open || closed || booth.busy || current) return
    const o = settings()
    const geo = pageGeometry(o)
    const { width, height, w, h, x } = geo
    const k = Math.min(finder.clientWidth / width, finder.clientHeight / height)
    if (k <= 0) return
    paper.style.width = width * k + 'px'
    paper.style.height = height * k + 'px'
    Object.assign(gate.style, {
      width: (100 * w) / width + '%',
      height: (100 * h) / height + '%',
      left: (100 * x) / width + '%',
    })
    const isVideo = kind === 'movie'
    const last = size.querySelector('[value="7680"]')
    if (last) last.textContent = ratio === 'square' ? '5760²' : '8K'
    size.parentNode.hidden = isVideo
    duration.parentNode.hidden = !isVideo
    depth.parentNode.hidden = isVideo
    alpha.parentNode.hidden = kind !== 'photo'
    controls.querySelector('output').value = width + ' × ' + height + (isVideo ? '  ·  24 fps' : '')
    win.dataset.mode = kind
    win.classList.toggle('print-clear', o.transparent)
    button('stack').hidden = isVideo
    button('shoot').innerHTML =
      icon(isVideo ? 'Clapperboard' : 'Camera') +
      (isVideo
        ? tr('生成短片', 'Make film')
        : kind === 'poster'
          ? tr('制作海报', 'Print poster')
          : tr('拍摄', 'Shoot'))
    matte.hidden = isVideo
    if (!isVideo) {
      const scale = Math.min(1, Math.max(k * 2, 0.16))
      matte.width = Math.round(width * scale)
      matte.height = Math.round(height * scale)
      const ctx = matte.getContext('2d')
      ctx.scale(matte.width / width, matte.height / height)
      legend(ctx, geo, describe(view, element, o))
    }
    if (booth.transparent !== o.transparent) view.dirty = true
    booth.transparent = o.transparent
    view.resize()
  }
  const observer = new ResizeObserver(layout)
  observer.observe(finder)
  const switchTo = (el, group, active) => {
    for (const b of win.querySelectorAll(group)) b.setAttribute('aria-pressed', b === el)
    const oldScale = view.pivot.scale.x
    layout()
    const factor = view.pivot.scale.x / oldScale
    if (active) {
      view.camera.position.x *= factor
      view.camera.position.y *= factor
      setFocus(factor)
    }
  }
  $('.print-toolbar').onclick = (e) => {
    const el = e.target.closest('button')
    if (!el || booth.busy || current) return
    if (el.dataset.negative) {
      kind = el.dataset.negative
      switchTo(el, '[data-negative]:is(button)', true)
    } else if (el.dataset.format) {
      ratio = el.dataset.format
      switchTo(el, '[data-format]', true)
    }
  }
  controls.onchange = layout
  const originalPending = (v) => {
    pending(v)
    controls.inert = $('.print-toolbar').inert = v
    button('album').disabled = !!controller
  }
  function revoke() {
    video.pause()
    if (video.hasAttribute('src')) {
      video.removeAttribute('src')
      video.load()
    }
    img.removeAttribute('src')
    for (const a of [link, json]) {
      if (a.hasAttribute('href')) URL.revokeObjectURL(a.href)
      a.removeAttribute('href')
    }
    current = null
  }
  function resume() {
    revoke()
    result.hidden = bar.hidden = true
    notice.textContent = ''
    media.classList.remove('native')
    button('actual').setAttribute('aria-pressed', 'false')
    originalPending(false)
    layout()
    if (!closed) button('shoot').focus({ preventScroll: true })
  }
  function check() {
    controller.signal.throwIfAborted()
    if (closed) throw new DOMException('Cancelled', 'AbortError')
  }
  function cancel() {
    booth.cancelled = true
    controller?.abort()
  }
  async function shoot(stack) {
    if (controller || current || closed) return
    const options = { ...settings(), stack }
    controller = new AbortController()
    const movie = options.kind === 'movie'
    const { width, height } = pageGeometry(options)
    const description = movie
      ? tr('生成短片', 'Rendering film')
      : stack
        ? tr('合成 11 层焦平面', 'Merging 11 focal planes')
        : options.aperture
          ? tr('光圈采样', 'Sampling aperture')
          : tr('渲染照片', 'Rendering still')
    booth.cancelled = false
    view.velocity.set(0, 0)
    view.spin = false
    view.zoom = view.camera.zoom = view.targetZoom
    view.camera.updateProjectionMatrix()
    view.pivot.updateMatrixWorld(true)
    view.holdFrame = booth.busy = true
    originalPending(true)
    notice.textContent = ''
    bar.hidden = false
    button('abort').focus({ preventScroll: true })
    function update(v) {
      meter.value = v
      $('.studioProgress span').textContent = description + '  ·  ' + Math.round(v * 100) + '%'
      $('.studioProgress small').textContent = width + ' × ' + height
    }
    update(0)
    let error = false
    try {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      check()
      const work = await exportWork(view, element, options, controller.signal, update)
      check()
      current = work
      img.hidden = movie
      video.hidden = !movie
      button('actual').hidden = movie
      media.classList.toggle('transparent', work.metadata.transparent)
      link.download = work.filename
      link.href = URL.createObjectURL(work.blob)
      json.download = work.filename.replace(/\.[^.]+$/, '.json')
      json.href = URL.createObjectURL(
        new Blob([JSON.stringify(work.metadata, null, 2)], { type: 'application/json' }),
      )
      if (movie) video.src = link.href
      else {
        img.src = link.href
        await img.decode()
      }
      check()
      button('savework').disabled = false
      button('savework').textContent = tr('加入作品集', 'Collect')
      $('.print-result').textContent =
        width +
        ' × ' +
        height +
        '   ·   ' +
        work.filename.split('.').pop().toUpperCase() +
        '   ·   ' +
        (work.blob.size / 1048576).toFixed(2) +
        ' MiB'
      result.hidden = false
      bar.hidden = true
      link.focus({ preventScroll: true })
    } catch (err) {
      error = !controller.signal.aborted
      if (error) console.warn('Studio export', err)
      revoke()
    } finally {
      view.holdFrame = booth.busy = false
      controller = null
      button('album').disabled = false
      view.dirty = true
      if (closed) onClose()
      else if (!current) {
        resume()
        if (error)
          notice.textContent = movie
            ? tr('短片编码失败，请换用照片', 'Film encoding failed')
            : tr('拍摄失败，请降低分辨率重试', 'Try a lower resolution')
      } else view.resize()
    }
  }
  button('savework').onclick = async () => {
    const work = current,
      btn = button('savework')
    if (!work || btn.disabled) return
    btn.disabled = true
    try {
      const { persistent } = await saveWork(work)
      if (current !== work) return
      btn.textContent = tr('已收录', 'Collected')
      $('.print-result').textContent = persistent
        ? tr('已保存至此浏览器的作品集', 'Saved to this browser’s collection')
        : tr('仅本页临时保留，请下载原件', 'This tab only. Download to keep a copy.')
    } catch {
      if (current !== work) return
      btn.disabled = false
      $('.print-result').textContent = tr(
        '存储不可用，请保存原件',
        'Storage unavailable. Download the original.',
      )
    }
  }
  button('album').onclick = () => {
    video.pause()
    openAlbum(win)
  }
  button('resume').onclick = resume
  button('abort').onclick = cancel
  button('actual').onclick = () => {
    const active = media.classList.toggle('native')
    button('actual').setAttribute('aria-pressed', active)
    media.scrollLeft = (media.scrollWidth - media.clientWidth) / 2
    media.scrollTop = (media.scrollHeight - media.clientHeight) / 2
  }
  let drag
  media.onpointerdown = (e) => {
    if (!media.classList.contains('native') || e.pointerType === 'touch') return
    media.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, left: media.scrollLeft, top: media.scrollTop }
  }
  media.onpointermove = (e) => {
    if (!drag) return
    media.scrollTo(drag.left + drag.x - e.clientX, drag.top + drag.y - e.clientY)
  }
  media.onlostpointercapture = () => (drag = null)
  img.draggable = false
  return {
    layout,
    shoot,
    escape() {
      if (controller) cancel()
      else if (current) resume()
      else return false
      return true
    },
    dispose() {
      closed = true
      observer.disconnect()
      document.querySelector('#photo-album[open]')?.close()
      cancel()
      revoke()
    },
  }
}
