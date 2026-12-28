import { Group } from 'three'
import { Viewer } from '../viewer.js'
import { elements } from '../data/elements.ts'
import { nameOf, tr, exhibit } from '../i18n/index.js'
import { photos } from '../specimen-photos.js'
import { plateGuide } from '../plate-guide.js'
import { hasSample, specimen } from '../models/index.js'
import records from '../../docs/collection.json'
import alternate from './alternates.json'
import { carbon } from './carbon.js'
import { copper } from './copper.js'
import './style.css'

function catalogue() {
  const items = new Map()
  function add(z, id, title, kind, make, action, tip) {
    items.set(id, { z, id, title, kind, make, action, tip, element: elements[z - 1] })
  }
  for (const e of elements) {
    const z = e.z,
      en = exhibit(z),
      r = records[z - 1]
    const kind = z === 6 || z === 29 ? tr('单质', 'Element') : tr('主展品', 'Main exhibit')
    add(
      z,
      String(z),
      tr(r.title.replace(e.name + ' · ', ''), en[0]),
      kind,
      () => specimen(z),
      tr(r.action, en[2]),
      tr(r.note, en[1]),
    )
    if (hasSample(z))
      add(
        z,
        z + '-b',
        tr(alternate[z], en[3]),
        tr('对照样品', 'Photo study'),
        () => specimen(z, true),
        null,
        tr(photos[z].note, en[5]),
      )
    if (z === 6) {
      add(
        z,
        'charcoal',
        tr('木炭的断面', 'Charcoal section'),
        tr('含碳材料', 'Carbon-rich material'),
        () => carbon('charcoal'),
        tr('沿裂隙分开', 'Open fissure'),
        tr(
          '端面保留了木材的孔隙。剖视展示孔隙的延伸方向。木炭含有灰分等其他成分。',
          'The pores retain the structure of the wood. Open the section to follow them. Charcoal also contains ash and other constituents.',
        ),
      )
      add(
        z,
        'fiber',
        tr('斜纹碳纤维板', 'Carbon-fibre twill'),
        tr('复合材料', 'Composite'),
        () => carbon('fiber'),
        tr('展开铺层', 'Separate plies'),
        tr(
          '纤维束的方向决定亮带走向。展开显示铺层结构，板材还含有树脂。',
          'Highlights run along bundles of fibres. Open this cutaway to see the layers in a resin matrix.',
        ),
      )
    }
    if (z === 29) {
      add(
        z,
        'wire',
        tr('铜漆包线', 'Enamelled copper wire'),
        tr('制品', 'Manufactured'),
        () => copper('wire'),
        tr('剥开端部漆层', 'Strip the ends'),
        tr(
          '观察绝缘漆与导体交界处的高光。线圈外层的漆膜与内部金属不同。',
          'Follow the highlight across the boundary between the insulating coat and bare copper.',
        ),
      )
      add(
        z,
        'oxide',
        tr('局部氧化的铜片', 'Oxidised copper'),
        tr('铜与氧化铜', 'Copper and CuO'),
        () => copper('oxide'),
        tr('对比裸铜', 'Show bare copper'),
        tr(
          '黑色区域表示氧化铜表层。切换到裸铜比较光泽。实际氧化层成分并不唯一。',
          'Dark patches model a CuO surface. Compare with bare copper. Real oxide films can have multiple constituents.',
        ),
      )
    }
  }
  return items
}
const sets = {
  carbon: ['6', 'charcoal', 'fiber'],
  copper: ['29', '29-b', 'wire', 'oxide'],
  metals: ['29', '47', '79'],
  crystals: ['6', '16', '83'],
  light: ['2', '10', '18', '36'],
}
const fallback = ['79', '47', '29', '83', '6', '16', '80']
const selectionKey = 'element-museum/cabinet/v10'
const clamp = (x) => Math.max(0.48, Math.min(4.8, x))

export function openCabinet(host, current, icon, visit) {
  const win = document.createElement('dialog')
  win.id = 'cabinet'
  const catalog = catalogue()
  const $ = (selector) => win.querySelector(selector)
  const btn = (k) => $('[data-cab="' + k + '"]')
  const words = [
    tr('碳', 'Carbon'),
    tr('铜', 'Copper'),
    tr('金属', 'Metals'),
    tr('晶体', 'Crystals'),
    tr('辉光', 'Glow'),
  ]
  const command = (k, g, text, shown = false) =>
    `<button data-cab="${k}" title="${text}" aria-label="${text}">${icon(g)}${shown ? '<span>' + text + '</span>' : ''}</button>`
  win.setAttribute('aria-labelledby', 'cab-title')
  win.innerHTML = `<div class="cab-head"><div><small>ELEMENT MUSEUM　/　197</small><h2 id="cab-title">${tr('标本对比台', 'Specimen table')}</h2></div>
   <div class="cab-presets">${Object.keys(sets)
     .map((k, i) => `<button data-set="${k}">${words[i]}</button>`)
     .join('')}</div>
   <div class="cab-end">${command('save', 'Bookmark', tr('在本机保存这组展品', 'Save selection locally'))}${command('load', 'History', tr('恢复上次保存的组合', 'Recall selection'))}${command('close', 'X', tr('关闭', 'Close'))}</div></div>
   <div class="cab-track"></div>
   <div class="cab-tools">
    ${command('add', 'Plus', tr('添加', 'Add'), true)}
    ${command('sync', 'Waypoints', tr('同步', 'Link'), true)}
    ${command('spin', 'Rotate3d', tr('转台', 'Turntable'), true)}
    ${command('out', 'Minus', tr('缩小', 'Zoom out'))}
    ${command('in', 'Plus', tr('放大', 'Zoom in'))}
    ${command('reset', 'RotateCcw', tr('复位', 'Reset'))}
    <label>${icon('Sun')}${tr('展灯', 'Light')}<input id="cab-angle" type="range" min="-180" max="180" value="0"><output>0°</output></label>
   </div>
   <div class="cab-bottom"><span role="status"></span><span>${tr('同一布光 · 各自适配画幅 · 不代表实际大小', 'Shared light · Fitted individually · Not to scale')}</span></div>`
  document.body.append(win)
  const track = $('.cab-track'),
    angle = $('#cab-angle')
  const entries = Array.from(catalog.values())
  const options = entries
    .map(({ element: e, id, title }) => `<option value="${id}">${e.symbol}　${title}</option>`)
    .join('')
  const slots = []
  const renderer = host.renderer,
    screen = host.canvas
  const was = {
    exposure: renderer.toneMappingExposure,
    hold: host.holdFrame,
    pixel: renderer.getPixelRatio(),
    visibility: screen.style.visibility,
  }
  host.holdFrame = true
  screen.style.visibility = 'hidden'
  renderer.setPixelRatio(1)
  let linked = true,
    spin = false,
    focused,
    queued,
    closed = false,
    last = 0,
    toast
  function message(text) {
    clearTimeout(toast)
    const note = $('.cab-bottom [role=status]')
    note.textContent = text
    if (text) toast = setTimeout(() => message(''), 1900)
    else
      note.textContent = tr(
        '拖动旋转 · 滚轮或双指缩放 · 点选名称换样',
        'Drag to rotate · Pinch to zoom · Select a name to swap',
      )
  }
  function saved() {
    try {
      const row = JSON.parse(localStorage.getItem(selectionKey))
      if (Array.isArray(row) && row.length >= 2 && row.length <= 4 && row.every((x) => catalog.has(x)))
        return row
    } catch {}
  }
  function request() {
    if (!closed && !queued) queued = requestAnimationFrame(paint)
  }
  function invalidate() {
    for (const s of slots) s.dirty = true
    request()
  }
  function paint(now) {
    queued = null
    if (closed) return
    const dt = last ? Math.min(0.064, (now - last) / 1000) : 0.016
    last = now
    let again = false
    for (const s of slots) {
      const { v, canvas, context } = s
      if (spin && (linked || s === focused)) {
        v.rotate(0.4 * dt, 0)
        s.dirty = again = true
      }
      const running = !!v.target && !s.turn && /^\d+$/.test(s.label.id)
      if (running && !host.reduced) {
        s.dirty = again = true
        v.t += dt
      }
      const d = v.target - v.amount
      if (Math.abs(d) > 0.00001) {
        v.amount = Math.abs(d) < 0.009 ? v.target : v.amount + d * (1 - Math.exp(-6 * dt))
        s.dirty = again = true
      }
      if (!s.dirty || !canvas.clientWidth || !canvas.clientHeight) continue
      s.dirty = false
      const width = canvas.clientWidth,
        height = canvas.clientHeight
      const density = Math.min(1.8, Math.max(1.25, devicePixelRatio), 1120 / Math.max(width, height))
      const w = 2 * Math.round((width * density) / 2),
        h = 2 * Math.round((height * density) / 2)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      if (screen.width !== w || screen.height !== h) renderer.setSize(w, h, false)
      v.camera.aspect = w / h
      v.camera.zoom = v.zoom
      v.fit()
      renderer.toneMappingExposure = v.model.exposure ?? 1.05
      if (s.turn) s.turn.rotation.y = Math.PI * v.amount
      v.model.update?.(v.t, s.turn ? 0 : v.amount, v.pointer)
      v.render()
      context.clearRect(0, 0, w, h)
      context.drawImage(screen, 0, 0)
    }
    if (again) request()
  }
  const observer = new ResizeObserver(invalidate)
  const select = (s) => {
    focused = s
    for (const a of slots) a.el.classList.toggle('is-hot', a === s)
  }
  function move(s, f) {
    select(s)
    for (const a of linked ? slots : [s]) {
      f(a.v)
      a.dirty = true
    }
    request()
  }
  function zoom(s, n) {
    move(s, (v) => (v.zoom = clamp(v.zoom * n)))
  }
  function rotate(s, x, y) {
    move(s, (v) => v.rotate(x, y))
  }
  function spinTo(on) {
    spin = on
    btn('spin').setAttribute('aria-pressed', String(on))
    if (on) request()
  }
  function align(s) {
    if (!linked || !focused) return
    s.v.pivot.quaternion.copy(focused.v.pivot.quaternion)
    s.v.zoom = focused.v.zoom
    s.dirty = true
  }
  const getIds = () => slots.map((s) => s.label.id)
  function update() {
    const ids = getIds()
    track.dataset.count = ids.length
    btn('add').disabled = ids.length >= 4
    btn('load').disabled = !saved()
    btn('sync').setAttribute('aria-pressed', linked)
    for (const p of win.querySelectorAll('[data-set]'))
      p.setAttribute('aria-pressed', sets[p.dataset.set].join() === ids.join())
    for (const [i, s] of slots.entries()) {
      s.el.querySelector('select').setAttribute('aria-label', tr('展品 ', 'Specimen ') + (i + 1))
      s.el.querySelector('[data-slot=remove]').hidden = ids.length === 2
    }
    invalidate()
  }
  function detach(s) {
    observer.unobserve(s.canvas)
    s.v.releaseSlot()
    s.el.remove()
    slots.splice(slots.indexOf(s), 1)
    if (focused === s) focused = slots[0]
  }
  function attach(id, replace) {
    const label = catalog.get(id),
      z = label.z
    const v = new Viewer(screen, null, host)
    const model = label.make()
    v.show(model)
    v.look = false
    v.scene.environmentIntensity = 0.94
    renderer.toneMappingExposure = 1.05
    v.relight(Number(angle.value))
    const el = document.createElement('article')
    el.className = 'cab-slot'
    const action = label.action || tr('转看背面', 'Reverse view')
    let turn
    if (!label.action) {
      turn = new Group()
      turn.add(v.pivot.children[0])
      v.pivot.add(turn)
    }
    const plate = plateGuide[z]?.[0] && (id === z + '-b' || (id === String(z) && !hasSample(z)))
    const ref = photos[z]
    el.innerHTML = `<div class="cab-pick"><select>${options}</select><button data-slot="remove" aria-label="${tr('移除展品', 'Remove specimen')}">${icon('X')}</button></div>
    <div class="cab-window"><canvas tabindex="0"></canvas>
    <div class="cab-kind"><span>${label.kind}</span><span>3D</span></div>
    <aside hidden><p></p></aside>
    ${plate ? `<div hidden class="cab-photo"><img draggable="false" alt=""><a href="${ref.url}" rel="noopener noreferrer" target="_blank"></a></div>` : ''}
    </div>
    <div class="cab-controls">
    <button data-slot="action" aria-pressed="false"></button>
    ${plate ? `<button data-slot="photo" title="${tr('原照', 'Reference')}" aria-label="${tr('原照', 'Reference')}" aria-pressed="false">${icon('Images')}</button>` : ''}
    <button data-slot="details" aria-label="${tr('展签', 'Label')}" aria-pressed="false">${icon('BookOpen')}</button>
    <button data-slot="visit" title="${nameOf(label.element)}" aria-label="${nameOf(label.element)}">${icon('ArrowUpRight')}</button>
    </div>`
    const canvas = el.querySelector('canvas'),
      context = canvas.getContext('2d')
    const s = { el, canvas, context, v, label, turn, dirty: true }
    const choice = el.querySelector('select'),
      b = (k) => el.querySelector('[data-slot=' + k + ']')
    choice.value = id
    canvas.setAttribute('aria-label', label.title)
    if (replace) {
      const i = slots.indexOf(replace)
      replace.el.before(el)
      v.zoom = replace.v.zoom
      v.pivot.quaternion.copy(replace.v.pivot.quaternion)
      detach(replace)
      slots.splice(i, 0, s)
    } else {
      track.append(el)
      slots.push(s)
      align(s)
    }
    select(s)
    observer.observe(canvas)
    choice.onchange = () => {
      attach(choice.value, s)
      update()
    }
    b('remove').onclick = () => {
      if (slots.length > 2) {
        detach(s)
        select(focused)
        update()
      }
    }
    b('visit').onclick = () => {
      close()
      visit(z)
    }
    el.querySelector('aside p').textContent = label.tip
    const flip = (button) => {
      const open = button.getAttribute('aria-pressed') !== 'true'
      button.setAttribute('aria-pressed', open)
      return open
    }
    b('details').onclick = () => {
      if (b('photo')?.getAttribute('aria-pressed') === 'true') b('photo').click()
      el.querySelector('aside').hidden = !flip(b('details'))
    }
    if (plate)
      b('photo').onclick = () => {
        if (b('details').getAttribute('aria-pressed') === 'true') b('details').click()
        const ph = el.querySelector('.cab-photo'),
          show = flip(b('photo'))
        ph.hidden = !show
        ph.querySelector('img').src = ref.src
        ph.querySelector('img').alt = tr(ref.title, exhibit(z)[4])
        ph.querySelector('a').textContent = ref.credit + ' · ' + ref.license + ' ↗'
      }
    b('action').textContent = action
    b('action').title = action
    b('action').onclick = () => {
      if (b('photo')?.getAttribute('aria-pressed') === 'true') b('photo').click()
      if (b('details').getAttribute('aria-pressed') === 'true') b('details').click()
      select(s)
      v.target = flip(b('action')) ? 1 : 0
      if (host.reduced) {
        v.amount = v.target
        if (v.amount && !turn) {
          v.t += 0.09
          v.model.update?.(v.t, v.amount, v.pointer)
        }
      }
      b('action').textContent = v.target
        ? [111, 116, 117].includes(z) && !turn
          ? tr('停止', 'Stop')
          : tr('复原', 'Restore')
        : action
      s.dirty = true
      request()
    }
    const pointers = new Map(),
      distance = () => {
        const [a, c] = pointers.values()
        return Math.hypot(a.x - c.x, a.y - c.y)
      }
    canvas.onpointerdown = (e) => {
      spinTo(false)
      select(s)
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    canvas.onpointermove = (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      const prev = pointers.size === 2 ? distance() : 0
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (prev > 1) zoom(s, distance() / prev)
      else {
        const scale = 3.65 / Math.min(canvas.clientWidth, canvas.clientHeight)
        rotate(s, scale * dx, scale * dy)
      }
    }
    canvas.onpointercancel =
      canvas.onlostpointercapture =
      canvas.onpointerup =
        (e) => pointers.delete(e.pointerId)
    canvas.onwheel = (e) => {
      e.preventDefault()
      zoom(s, Math.exp(-0.002 * e.deltaY))
    }
    canvas.onkeydown = (e) => {
      const delta = { ArrowLeft: [-0.18, 0], ArrowRight: [0.18, 0], ArrowUp: [0, -0.18], ArrowDown: [0, 0.18] }[
        e.key
      ]
      if (delta) rotate(s, ...delta)
      else if (['+', '-', '='].includes(e.key)) zoom(s, e.key === '-' ? 0.83 : 1.2)
      else return
      e.preventDefault()
    }
  }
  function load(ids) {
    for (const s of [...slots]) detach(s)
    for (const id of ids) attach(id)
    select(slots[0])
    update()
  }
  function close() {
    if (closed) return
    closed = true
    cancelAnimationFrame(queued)
    clearTimeout(toast)
    observer.disconnect()
    for (const s of [...slots]) detach(s)
    renderer.toneMappingExposure = was.exposure
    renderer.setPixelRatio(was.pixel)
    screen.style.visibility = was.visibility
    host.holdFrame = was.hold
    host.resize()
    host.dirty = true
    host.last = performance.now()
    if (win.open) win.close()
    win.remove()
  }
  win.endVisit = close
  win.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  win.onclose = btn('close').onclick = close
  btn('out').onclick = () => zoom(focused, 1 / 1.2)
  btn('in').onclick = () => zoom(focused, 1.2)
  btn('sync').onclick = () => {
    linked = !linked
    if (linked) for (const s of slots) align(s)
    update()
  }
  btn('spin').onclick = () => spinTo(!spin)
  btn('add').onclick = () => {
    if (slots.length < 4) {
      attach(fallback.find((id) => !getIds().includes(id)))
      update()
    }
  }
  btn('reset').onclick = () => {
    spinTo(false)
    angle.value = 0
    angle.oninput()
    for (const s of slots) {
      s.v.pivot.quaternion.identity()
      s.v.zoom = 1
    }
    invalidate()
  }
  btn('save').onclick = () => {
    try {
      localStorage.setItem(selectionKey, JSON.stringify(getIds()))
      update()
      message(tr('展品组合已保存', 'Selection saved'))
    } catch {
      message(tr('无法本地保存', 'Storage unavailable'))
    }
  }
  btn('load').onclick = () => {
    const ids = saved()
    if (ids) load(ids)
  }
  angle.oninput = () => {
    for (const s of slots) s.v.relight(+angle.value)
    angle.nextElementSibling.value = angle.value + '°'
    invalidate()
  }
  for (const p of win.querySelectorAll('[data-set]')) p.onclick = () => load(sets[p.dataset.set])
  win.showModal()
  spinTo(false)
  message('')
  const first = String(current.z)
  load(
    current.z === 6
      ? sets.carbon
      : current.z === 29
        ? sets.copper
        : [first, fallback.find((key) => key !== first)],
  )
}
