import { tr, nameOf, demo } from '../i18n/index.js'
import { elements } from '../data/elements.ts'
import { routes } from './routes.js'
import './style.css'

const key = 'element-museum/exploration/11'
const isLab = (id) => id.startsWith('x')
const idNumber = (id) => Number(id.replace(/^x/, ''))
const valid = (id) =>
  typeof id === 'string' && /^x?[1-9]\d{0,2}$/.test(id) && idNumber(id) <= (isLab(id) ? 119 : 118)
const title = (id) => (isLab(id) ? demo(idNumber(id)).title : nameOf(elements[idNumber(id) - 1]))
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {}
  } catch {
    return {}
  }
}
export function exploration(icon, visit, poster) {
  const old = read()
  const seen = new Set(Array.isArray(old.seen) ? old.seen.filter(valid) : [])
  const notes = new Map(
    Object.entries(old.notes || {}).filter(([id, value]) => valid(id) && typeof value === 'string'),
  )
  const answers = new Map(
    Object.entries(old.answers || {}).filter(([, v]) => Number.isInteger(v) && v >= 0 && v < 3),
  )
  const drafts = new Map()
  const state = () => ({
    version: 11,
    seen: [...seen],
    notes: Object.fromEntries(notes),
    answers: Object.fromEntries(answers),
  })
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(state()))
      return true
    } catch {
      return false
    }
  }
  let current = '1',
    active,
    chosen = 'metals'
  const bar = document.createElement('section')
  bar.id = 'trail-bar'
  bar.hidden = true
  document.querySelector('.hero').after(bar)
  const button = (k, label, g) =>
    `<button data-trail="${k}" aria-label="${label}" title="${label}">${icon(g)}</button>`
  function go(id) {
    if (valid(id)) visit(idNumber(id), isLab(id))
  }
  function showBar() {
    const r = routes(tr).find((x) => x.id === active)
    if (!r) {
      bar.hidden = true
      return
    }
    const i = r.stops.findIndex((s) => s.id === current)
    const next = i < 0 ? r.stops.findIndex((s) => !seen.has(s.id)) : i + 1
    const finish = next < 0 || next >= r.stops.length
    bar.hidden = false
    bar.innerHTML = `<div class="wrap">
      <button data-trail="map">${icon('Waypoints')}<span>${r.title}</span> ${i < 0 ? '' : i + 1 + ' / ' + r.stops.length}</button>
      <p>${i < 0 ? tr('正在自由观察，可随时返回路线。', 'Explore freely or return to your trail.') : r.stops[i].hint}</p>
      ${button('prev', tr('上一站', 'Previous stop'), 'ChevronLeft')}
      <button data-trail="next">${finish ? tr('答题', 'Quiz') : tr('下一站', 'Next')}${icon('ChevronRight')}</button>
      ${button('end', tr('结束导览', 'End trail'), 'X')}</div>`
    const get = (k) => bar.querySelector('[data-trail=' + k + ']')
    get('prev').disabled = i <= 0
    get('prev').onclick = () => go(r.stops[i - 1].id)
    get('next').onclick = () => (finish ? open(true) : go(r.stops[next].id))
    get('map').onclick = () => open()
    get('end').onclick = () => {
      active = null
      showBar()
    }
  }
  function record(id) {
    current = id
    if (!seen.has(id)) {
      seen.add(id)
      persist()
    }
    showBar()
  }
  function open(quiz = false) {
    if (document.querySelector('#trail')) return
    const win = document.createElement('dialog')
    win.id = 'trail'
    win.setAttribute('aria-labelledby', 'trail-title')
    const $ = (sel) => win.querySelector(sel)
    const gallery = routes(tr)
    chosen = active || chosen
    function close() {
      win.close()
      win.remove()
    }
    win.onclose = () => win.remove()
    const count = Array.from(seen).filter((id) => !isLab(id)).length
    win.innerHTML = `<div class="trail-top"><div><small>ELEMENT MUSEUM　 /　 FIELD NOTES</small>
   <h2 id="trail-title">${tr('探索手册', 'Field guide')}</h2></div>
   <span>${tr('标本', 'Specimens')} ${count}/118　${tr('实验', 'Labs')} ${seen.size - count}/119</span>
   ${button('export', tr('导出参观记录', 'Export journal'), 'ArrowUpRight')}${button('close', tr('关闭', 'Close'), 'X')}</div>
   <div class="trail-scroll"><div class="trail-main"><section>
   <div class="trail-tabs">${gallery.map((r) => `<button data-route="${r.id}">${r.title}</button>`).join('')}</div>
   <p class="trail-intro"></p><div class="trail-stops"></div><div class="trail-quiz"><h3></h3><div></div><p data-result role="status"></p></div>
   </section>
   <section class="trail-paper">
    <small>${isLab(current) ? tr('实验记录', 'Lab journal') : tr('观察笔记', 'Observation')}</small>
    <label for="trail-note">${title(current)}</label>
    <textarea id="trail-note" maxlength="1500" rows="5" placeholder="${tr('记下颜色、纹理或反应中的发现…', 'Record a colour, texture or change…')}"></textarea>
    <div class="trail-save"><span role="status"></span><button data-trail="save">${icon('Bookmark')}${tr('保存笔记', 'Save note')}</button></div>
    <h3>${tr('我的笔记', 'My notes')}</h3><div class="trail-saved"></div>
   </section></div>
   <section class="trail-map"><div><h3>${tr('参观地图', 'Visit map')}</h3><span>${tr('亮起的格子表示已打开，记录保存在本机。', 'Lit cells mark visits. Data stays in this browser.')}</span></div>
   <div class="trail-map-tabs"><button data-atlas="sample">${tr('标本馆', 'Specimens')}</button><button data-atlas="lab">${tr('实验剧场', 'Experiments')}</button></div>
   <div class="trail-grid"></div></section></div>`
    document.body.append(win)
    const action = (k) => $('[data-trail=' + k + ']')
    action('close').onclick = close
    action('export').onclick = () => {
      const data = { ...state(), labels: Object.fromEntries([...seen].map((id) => [id, title(id)])) }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'Element-Museum-Journal.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    }
    const jump = (id) => {
      close()
      go(id)
    }
    const field = $('#trail-note')
    field.value = drafts.get(current) ?? notes.get(current) ?? ''
    field.oninput = () => {
      drafts.set(current, field.value)
      $('.trail-save span').textContent = tr('尚未保存', 'Unsaved')
    }
    function archive() {
      const node = $('.trail-saved')
      node.replaceChildren()
      if (!notes.size)
        node.textContent = tr(
          '保存第一条观察记录后，可以从这里回到展品。',
          'Save a note to return to its exhibit from here.',
        )
      for (const [id, text] of Array.from(notes).reverse()) {
        const entry = document.createElement('button')
        const name = document.createElement('b'),
          snippet = document.createElement('span')
        name.textContent = title(id)
        snippet.textContent = text
        entry.append(name, snippet)
        entry.onclick = () => jump(id)
        node.append(entry)
      }
    }
    archive()
    action('save').onclick = () => {
      const text = field.value.trim()
      notes.delete(current)
      if (text) notes.set(current, text)
      drafts.delete(current)
      $('.trail-save span').textContent = persist()
        ? text
          ? tr('已存本机', 'Saved locally')
          : tr('笔记已清空', 'Note cleared')
        : tr('仅本次浏览有效', 'Session only')
      archive()
    }
    function atlas(lab) {
      for (const b of win.querySelectorAll('[data-atlas]'))
        b.setAttribute('aria-pressed', String((b.dataset.atlas === 'lab') === lab))
      $('.trail-grid').innerHTML = Array.from({ length: lab ? 119 : 118 }, (_, i) => {
        const id = (lab ? 'x' : '') + (i + 1)
        const word = title(id)
        return `<button data-visit="${id}" class="${seen.has(id) ? 'seen' : ''}" title="${word}" aria-label="${word}">${elements[i]?.symbol || 'Fe/Cu'}</button>`
      }).join('')
      for (const b of win.querySelectorAll('[data-visit]')) b.onclick = () => jump(b.dataset.visit)
    }
    for (const b of win.querySelectorAll('[data-atlas]')) b.onclick = () => atlas(b.dataset.atlas === 'lab')
    atlas(isLab(current))
    function display(id) {
      chosen = id
      const route = gallery.find((r) => r.id === id) || gallery[0]
      for (const b of win.querySelectorAll('[data-route]'))
        b.setAttribute('aria-pressed', String(b.dataset.route === route.id))
      $('.trail-intro').textContent = route.intro
      const stops = $('.trail-stops')
      stops.innerHTML = route.stops
        .map(
          (
            { id: dest, hint },
            i,
          ) => `<button data-stop="${dest}" class="${seen.has(dest) ? 'seen' : ''}" aria-current="${dest === current ? 'step' : 'false'}">
        <img alt="" src="${poster(idNumber(dest), isLab(dest))}"><span><b>${title(dest)}</b><small>${hint}</small></span><em>${seen.has(dest) ? '✓' : '0' + (i + 1)}</em></button>`,
        )
        .join('')
      for (const b of stops.children)
        b.onclick = () => {
          active = route.id
          jump(b.dataset.stop)
        }
      $('.trail-quiz h3').textContent = route.question
      $('.trail-quiz div').innerHTML = route.options
        .map((word, i) => `<button data-answer="${i}">${word}</button>`)
        .join('')
      function answer(index) {
        for (const b of win.querySelectorAll('[data-answer]'))
          b.setAttribute('aria-pressed', String(Number(b.dataset.answer) === index))
        const result = $('[data-result]')
        result.textContent =
          index == null
            ? ''
            : (route.answer === index ? tr('答对了。', 'Correct. ') : tr('再看一眼。', 'Look again. ')) +
              route.why
        result.classList.toggle('correct', route.answer === index)
      }
      for (const b of win.querySelectorAll('[data-answer]'))
        b.onclick = () => {
          const i = Number(b.dataset.answer)
          answers.set(route.id, i)
          persist()
          answer(i)
        }
      answer(answers.get(route.id))
    }
    for (const b of win.querySelectorAll('[data-route]')) b.onclick = () => display(b.dataset.route)
    display(chosen)
    win.showModal()
    if (quiz) $('.trail-quiz').scrollIntoView({ block: 'center' })
  }
  return { record, open, showBar }
}
