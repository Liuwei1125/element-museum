import {
  createElement,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  Images,
  Play,
  Trash2,
  X,
} from 'lucide'
import { tr } from '../i18n/index.js'
import './album.css'

// Small contact sheets can be browsed without opening all the original photos
// or allocating a video decoder per card. Save both stores in one transaction.
const temporary = new Map()
function connect() {
  return new Promise((resolve, reject) => {
    let pending = true
    const req = indexedDB.open('element-museum-studio', 1)
    const fail = () => {
      pending = false
      clearTimeout(timer)
      reject(new Error('Album storage unavailable'))
    }
    const timer = setTimeout(fail, 5000)
    req.onblocked = req.onerror = fail
    req.onupgradeneeded = () => {
      if (!pending) return req.transaction.abort()
      req.result.createObjectStore('cards')
      req.result.createObjectStore('originals')
    }
    req.onsuccess = () => {
      clearTimeout(timer)
      if (!pending) return req.result.close()
      req.result.onversionchange = () => req.result.close()
      resolve(req.result)
    }
  })
}

async function database(readStore, apply) {
  const db = await connect()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(readStore || ['cards', 'originals'], readStore ? 'readonly' : 'readwrite')
      let request
      tx.oncomplete = () => resolve(request?.result)
      tx.onabort = () => reject(tx.error || new Error('Album transaction aborted'))
      try {
        request = apply((name) => tx.objectStore(name))
      } catch (e) {
        tx.abort()
        reject(e)
      }
    })
  } finally {
    db.close()
  }
}

async function thumbnail(blob, movie) {
  const source = document.createElement(movie ? 'video' : 'img')
  const url = URL.createObjectURL(blob)
  let timer
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(reject, 4500)
      if (movie) {
        source.muted = true
        source.preload = 'auto'
        source.playsInline = true
        source.onloadeddata = resolve
      } else source.onload = resolve
      source.onerror = reject
      source.src = url
    })
    const w = movie ? source.videoWidth : source.naturalWidth
    const h = movie ? source.videoHeight : source.naturalHeight
    if (!w || !h) return null
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 512 / w, 420 / h)
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.84))
  } catch {
    // An unavailable codec must never prevent the original being saved.
    return null
  } finally {
    clearTimeout(timer)
    source.removeAttribute('src')
    if (movie) source.load()
    URL.revokeObjectURL(url)
  }
}

export async function saveWork({ blob, filename, metadata }) {
  if (
    !(blob instanceof Blob) ||
    !blob.size ||
    !/^(image\/(jpeg|png|webp)|video\/(webm|mp4))($|;)/i.test(blob.type)
  )
    throw new TypeError('Expected a rendered image or film')
  const id = globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2)
  const movie = blob.type.startsWith('video/')
  const card = {
    id,
    filename,
    savedAt: Date.now(),
    movie,
    bytes: blob.size,
    metadata: JSON.parse(JSON.stringify(metadata)),
    thumb: await thumbnail(blob, movie),
  }
  try {
    await database(null, (store) => {
      store('cards').add(card, id)
      store('originals').add(blob, id)
    })
    return { persistent: true }
  } catch {
    temporary.set(id, { card, blob })
    return { persistent: false }
  }
}

function node(tag, cls, label) {
  const el = document.createElement(tag)
  if (cls) el.className = 'album-' + cls
  if (label != null) el.textContent = label
  return el
}
const icon = (glyph) => createElement(glyph, { 'aria-hidden': true, 'stroke-width': 1.65 })
function button(key, label, glyph, short = false) {
  const el = node('button', key, short ? '' : label)
  el.type = 'button'
  if (glyph) el.prepend(icon(glyph))
  if (short) {
    el.setAttribute('aria-label', label)
    el.title = label
  }
  return el
}
function title({ metadata: m }) {
  const name = [m.symbol, tr(m.name, m.english)].filter(Boolean).join(' · ') || tr('未命名', 'Untitled')
  return m.sample ? name + '  Ⅱ' : name
}
function category(card) {
  if (card.movie) return tr('短片', 'Film')
  if (card.metadata.kind === 'poster') return tr('海报', 'Poster')
  if (card.metadata.focusStack) return tr('景深合成', 'Focus stack')
  return tr('照片', 'Photo')
}
const dimensions = ({ metadata: m }) => m.width + ' × ' + m.height
function dateOf(card) {
  const date = new Date(card.metadata.createdAt || card.savedAt)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(tr('zh-CN', 'en-GB'), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}
function lighting(name) {
  return (
    {
      gallery: tr('展柜', 'Gallery'),
      silk: tr('柔光棚', 'Softbox'),
      lab: tr('实验室', 'Laboratory'),
      daylight: tr('窗边', 'Window'),
      dark: tr('暗场', 'Dark field'),
      backlit: tr('逆光', 'Backlight'),
    }[name] || name
  )
}

// Use the decoded image directly. A second 8K canvas would add another large
// backing store just to inspect a small patch of the original.
function mountPrint(preview, image, transparent) {
  const plane = node('div', 'image-plane')
  const inspect = button('inspect', '1:1')
  inspect.hidden = true
  inspect.setAttribute('aria-pressed', 'false')
  inspect.title = tr('切换原尺寸与全图', 'Toggle actual size and fit')
  plane.setAttribute('aria-label', tr('拖动或用方向键平移原图', 'Drag or use arrow keys to pan'))
  image.draggable = false
  image.onload = () => {
    inspect.hidden = false
  }
  function toggle(x = 0.5, y = 0.5) {
    const active = plane.classList.toggle('actual')
    inspect.setAttribute('aria-pressed', String(active))
    inspect.textContent = active ? tr('全图', 'Fit') : '1:1'
    plane.tabIndex = active ? 0 : -1
    if (active) {
      plane.scrollLeft = image.naturalWidth * x - plane.clientWidth / 2
      plane.scrollTop = image.naturalHeight * y - plane.clientHeight / 2
      plane.focus({ preventScroll: true })
    } else {
      plane.scrollTo(0, 0)
      inspect.focus({ preventScroll: true })
    }
  }
  inspect.onclick = () => toggle()
  image.ondblclick = (e) => {
    const ratio = Math.min(image.width / image.naturalWidth, image.height / image.naturalHeight)
    toggle(
      0.5 + (e.offsetX - image.width / 2) / (ratio * image.naturalWidth),
      0.5 + (e.offsetY - image.height / 2) / (ratio * image.naturalHeight),
    )
  }
  let drag
  image.onpointerdown = (e) => {
    if (!plane.classList.contains('actual') || e.pointerType !== 'mouse' || e.button !== 0) return
    image.setPointerCapture(e.pointerId)
    drag = { x: plane.scrollLeft + e.clientX, y: plane.scrollTop + e.clientY }
  }
  image.onpointermove = (e) => {
    if (drag) plane.scrollTo(drag.x - e.clientX, drag.y - e.clientY)
  }
  image.onlostpointercapture = () => {
    drag = null
  }
  plane.append(image)
  preview.append(plane, inspect)
  if (transparent) {
    const matte = button('matte', tr('透明网格', 'Checkerboard'))
    matte.setAttribute('aria-pressed', 'false')
    matte.onclick = () => matte.setAttribute('aria-pressed', String(plane.classList.toggle('checkered')))
    preview.append(matte)
  }
}

export function openAlbum(parentDialog) {
  if (!parentDialog?.open) return
  const current = document.querySelector('#photo-album[open]')
  if (current) return current
  const opener = document.activeElement
  const win = document.createElement('dialog')
  win.id = 'photo-album'
  win.setAttribute('aria-labelledby', 'album-heading')
  const top = node('div', 'top')
  const head = node('div', 'title')
  const heading = node('h2', null, tr('我的作品集', 'My portfolio'))
  heading.id = 'album-heading'
  head.append(node('small', null, 'ELEMENT MUSEUM　/　PORTFOLIO'), heading)
  const close = button('close', tr('关闭作品集', 'Close portfolio'), X, true)
  const back = button('back', tr('返回作品集', 'Back to collection'), ArrowLeft, true)
  const prev = button('prev', tr('上一件', 'Previous work'), ChevronLeft, true)
  const next = button('next', tr('下一件', 'Next work'), ChevronRight, true)
  const count = node('span', 'count')
  const status = node('p', 'status', tr('正在读取本地作品…', 'Reading your collection…'))
  status.setAttribute('role', 'status')
  const grid = node('div', 'grid')
  const viewer = node('div', 'viewer')
  const preview = node('div', 'preview')
  const info = node('div', 'info')
  const tools = node('div', 'tools')
  const original = node('a', 'download', tr('保存原件', 'Download original'))
  const params = node('a', 'params', tr('参数', 'Metadata'))
  original.prepend(icon(Download))
  params.prepend(icon(FileJson))
  const remove = button('remove', tr('移除', 'Remove'), Trash2)
  const confirm = node('div', 'confirm')
  const keep = button('keep', tr('取消', 'Cancel'))
  const erase = button('erase', tr('确认移除', 'Confirm removal'))
  confirm.setAttribute('role', 'alertdialog')
  confirm.setAttribute('aria-labelledby', 'album-confirm')
  const prompt = node(
    'p',
    null,
    tr(
      '从此作品集移除这一件？已下载的文件会保留。',
      'Remove this work from your portfolio? Downloaded files will be kept.',
    ),
  )
  prompt.id = 'album-confirm'
  confirm.append(prompt, keep, erase)
  tools.append(original, params, remove)
  top.append(back, head, prev, count, next, close)
  viewer.append(preview, info, tools, confirm)
  win.append(top, status, grid, viewer)
  back.hidden = prev.hidden = next.hidden = viewer.hidden = confirm.hidden = true
  document.body.append(win)

  let records = [],
    index = -1,
    revision = 0,
    failed = false,
    deleting = false
  const thumbs = []
  let mediaURL, dataURL
  function release() {
    revision++
    const video = preview.querySelector('video')
    if (video) {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    preview.replaceChildren()
    if (mediaURL) URL.revokeObjectURL(mediaURL)
    if (dataURL) URL.revokeObjectURL(dataURL)
    mediaURL = dataURL = null
    original.removeAttribute('href')
    params.removeAttribute('href')
  }
  function clearGrid() {
    for (const url of thumbs) URL.revokeObjectURL(url)
    thumbs.length = 0
    grid.replaceChildren()
  }
  function homeMessage() {
    if (failed)
      return tr(
        '暂时无法读取本地作品集。当前页收录的临时作品请及时下载。',
        'Local storage is unavailable. Download any temporary works before leaving.',
      )
    if (temporary.size)
      return tr(
        '标记为「临时」的作品仅在当前页面可用，请在离开前下载。',
        'Temporary works are available on this page only. Download them before leaving.',
      )
    return tr(
      '作品保存在当前浏览器中。清除站点数据后将无法找回，请另存重要原件。',
      'Works are stored in this browser. Download originals before clearing site data.',
    )
  }
  function drawGrid() {
    clearGrid()
    if (!records.length) {
      const empty = node('div', 'empty')
      const shoot = button('start', tr('返回摄影棚', 'Back to studio'))
      shoot.onclick = () => win.close()
      empty.append(
        icon(Images),
        node(
          'h3',
          null,
          failed ? tr('暂时无法显示作品', 'Portfolio unavailable') : tr('还没有收录作品', 'No works yet'),
        ),
        node(
          'p',
          null,
          failed
            ? tr('请检查浏览器的存储权限或稍后再试。', 'Check browser storage permissions or try again.')
            : tr('拍摄后，在成片预览中选择收录。', 'Capture a photo or film and add it from the preview.'),
        ),
        shoot,
      )
      grid.append(empty)
      return
    }
    records.forEach((card, i) => {
      const el = button('card', '')
      const plate = node('span', 'plate')
      const name = node('span', 'name', title(card))
      const kind = node('span', 'kind', category(card))
      if (card.movie) kind.prepend(icon(Play))
      if (card.thumb) {
        const img = node('img')
        img.alt = ''
        img.loading = 'lazy'
        img.src = URL.createObjectURL(card.thumb)
        thumbs.push(img.src)
        plate.append(img)
      } else plate.append(node('b', 'placeholder', card.metadata.symbol))
      plate.append(kind)
      if (temporary.has(card.id)) plate.append(node('span', 'temp', tr('临时', 'Temporary')))
      el.append(plate, name, node('span', 'size', dimensions(card)), node('span', 'date', dateOf(card)))
      el.onclick = () => show(i)
      grid.append(el)
    })
  }
  function overview() {
    const from = index
    release()
    index = -1
    status.textContent = homeMessage()
    back.hidden = prev.hidden = next.hidden = viewer.hidden = true
    grid.hidden = false
    count.textContent = records.length ? String(records.length).padStart(2, '0') : ''
    if (from !== -1) (grid.children[Math.min(from, records.length - 1)] || close).focus()
  }
  function requestRemoval(open) {
    confirm.hidden = !open
    top.inert = tools.inert = preview.inert = open
    if (open) keep.focus()
    else remove.focus()
  }
  function details(card) {
    const m = card.metadata
    info.replaceChildren()
    const titleLine = node('div', 'meta-title')
    titleLine.append(
      node('h3', null, title(card)),
      node('span', null, category(card) + ' · ' + tr('三维模拟', '3D simulation')),
    )
    const strip = node('div', 'specs')
    const add = (value) => strip.append(node('span', null, value))
    add(dimensions(card))
    if (m.transparent) add(tr('透明 PNG', 'Transparent PNG'))
    if (m.rig) add(lighting(m.rig))
    if (m.stop) add('ƒ/' + m.stop)
    if (Number.isFinite(m.ev)) add((m.ev > 0 ? '+' : '') + m.ev.toFixed(1) + ' EV')
    if (Number.isFinite(m.zoom)) add(m.zoom.toFixed(2) + '×')
    add(
      card.bytes < 1048576 ? Math.ceil(card.bytes / 1024) + ' KiB' : (card.bytes / 1048576).toFixed(1) + ' MiB',
    )
    add(dateOf(card))
    info.append(titleLine, strip)
  }
  async function show(i) {
    if (!records[i] || deleting || !confirm.hidden) return
    release()
    const token = revision
    const card = records[i]
    index = i
    back.hidden = prev.hidden = next.hidden = viewer.hidden = false
    grid.hidden = true
    prev.disabled = i === 0
    next.disabled = i === records.length - 1
    count.textContent = i + 1 + ' / ' + records.length
    status.textContent = temporary.has(card.id)
      ? tr('临时作品，请在离开页面前保存原件。', 'Temporary work. Download the original before leaving.')
      : tr('正在打开原件…', 'Opening the original…')
    details(card)
    dataURL = URL.createObjectURL(
      new Blob([JSON.stringify(card.metadata, null, 2)], { type: 'application/json' }),
    )
    params.href = dataURL
    params.download = card.filename.replace(/\.[^.]+$/, '') + '.json'
    original.hidden = true
    back.focus({ preventScroll: true })
    try {
      const blob =
        temporary.get(card.id)?.blob ||
        (await database('originals', (store) => store('originals').get(card.id)))
      if (!win.open || token !== revision) return
      if (!blob?.size) throw new Error('Missing original')
      mediaURL = URL.createObjectURL(blob)
      original.href = mediaURL
      original.download = card.filename
      original.hidden = false
      if (!temporary.has(card.id))
        status.textContent = tr('原件保存在当前浏览器中。', 'Original stored in this browser.')
      const media = node(card.movie ? 'video' : 'img')
      if (card.movie) {
        media.controls = true
        media.playsInline = true
        media.setAttribute('aria-label', title(card))
      } else media.alt = title(card)
      media.onerror = () => {
        if (token === revision)
          status.textContent = tr(
            '当前浏览器无法预览，可以下载原件。',
            'Preview unsupported. You can still download the original.',
          )
      }
      if (card.movie) preview.append(media)
      else mountPrint(preview, media, card.metadata.transparent)
      media.src = mediaURL
    } catch {
      if (token === revision)
        status.textContent = tr('无法打开原件，请稍后重试。', 'Could not open the original. Try again later.')
    }
  }
  erase.onclick = async () => {
    const card = records[index]
    if (deleting || !card) return
    deleting = keep.disabled = erase.disabled = true
    try {
      if (!temporary.delete(card.id)) {
        await database(null, (store) => {
          store('cards').delete(card.id)
          store('originals').delete(card.id)
        })
      }
      if (!win.open) return
      records.splice(index, 1)
      requestRemoval(false)
      drawGrid()
      overview()
    } catch {
      if (win.open) {
        requestRemoval(false)
        status.textContent = tr('未能移除，作品仍在。请稍后再试。', 'Removal failed. Please try again.')
      }
    } finally {
      deleting = keep.disabled = erase.disabled = false
    }
  }
  keep.onclick = () => requestRemoval(false)
  remove.onclick = () => requestRemoval(true)
  close.onclick = () => win.close()
  back.onclick = overview
  prev.onclick = () => show(index - 1)
  next.onclick = () => show(index + 1)
  win.onkeydown = (e) => {
    if (index < 0 || e.target.matches('video,.album-image-plane.actual') || e.ctrlKey || e.altKey || e.metaKey)
      return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      show(index + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  }
  win.oncancel = (e) => {
    if (index === -1) return
    e.preventDefault()
    if (deleting) return
    if (!confirm.hidden) requestRemoval(false)
    else overview()
  }
  const leave = () => win.close()
  parentDialog.addEventListener('close', leave, { once: true })
  const observer = new MutationObserver(() => {
    if (!parentDialog.isConnected || !parentDialog.open) leave()
  })
  observer.observe(parentDialog, { attributes: true, attributeFilter: ['open'] })
  observer.observe(document.body, { childList: true })
  win.onclose = () => {
    parentDialog.removeEventListener('close', leave)
    observer.disconnect()
    clearGrid()
    release()
    win.remove()
    if (parentDialog.open && parentDialog.contains(opener)) opener.focus({ preventScroll: true })
  }
  win.showModal()
  close.focus()
  database('cards', (store) => store('cards').getAll())
    .catch(() => {
      failed = true
      return []
    })
    .then((cards) => {
      if (!win.open) return
      records = cards.concat([...temporary.values()].map((t) => t.card)).sort((a, b) => b.savedAt - a.savedAt)
      drawGrid()
      overview()
    })
  return win
}
