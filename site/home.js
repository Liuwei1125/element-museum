const $ = (s) => document.querySelector(s)
const all = (s) => [...document.querySelectorAll(s)]
const list = JSON.parse($('#data').textContent)
let current = 0
async function rotate(d) {
  const ix = (current + d + list.length) % list.length
  current = ix
  const item = list[ix],
    img = new Image()
  img.src = item.file
  $('#mineral').classList.add('wait')
  try {
    await img.decode()
  } catch {
    $('#mineral').classList.remove('wait')
    return
  }
  if (current !== ix) return
  $('#mineral').src = item.file
  $('#mineral').alt = item.desc
  $('#piece').href = $('#caption').href = $('.actions .enter').href = item.href
  $('#piece').setAttribute('aria-label', item.title)
  $('.tile strong').textContent = item.sy
  $('.number').textContent = item.n
  $('#caption b').textContent = item.title
  $('.cut').textContent = item.desc
  $('#mineral').classList.remove('wait')
  document.documentElement.style.setProperty(
    '--tint',
    ['#7585b0', '#b88b40', '#b9a357', '#ac6342', '#92b8ca', '#ab3e29'][ix],
  )
}
$('#prev').onclick = () => rotate(-1)
$('#next').onclick = () => rotate(1)
$('.exhibit').onkeydown = (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    rotate(e.key === 'ArrowLeft' ? -1 : 1)
  }
}
let x = null
$('#piece').style.touchAction = 'pan-y pinch-zoom'
$('#piece').addEventListener('pointerdown', (e) => {
  x = e.clientX
})
$('#piece').addEventListener('click', (e) => {
  if (x !== null && e.detail > 0 && Math.abs(x - e.clientX) > 42) {
    e.preventDefault()
    rotate(x > e.clientX ? 1 : -1)
  }
  x = null
})
$('.toggle').onclick = (event) => {
  const e = event.currentTarget,
    open = $('#other').hidden
  $('#other').hidden = !open
  e.setAttribute('aria-expanded', String(open))
  e.querySelector('span').textContent = open ? e.dataset.less : e.dataset.more
  if (!open) $('#experiments').scrollIntoView()
}
const find = $('#find'),
  q = $('#query'),
  empty = $('#results p')
const showSearch = () => {
  find.showModal()
  q.focus()
  q.select()
}
all('.search').forEach((b) => (b.onclick = showSearch))
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !$('dialog[open]') && !e.metaKey && !e.ctrlKey) {
    e.preventDefault()
    showSearch()
  }
})
const cells = all('#results a')
q.oninput = () => {
  let n = 0,
    term = q.value.toLowerCase().trim()
  for (const a of cells) {
    const [z, name, sym, word] = a.dataset.match.split(' ')
    const score = term === sym || term === name || term === z ? 0 : word.startsWith(term) ? 1 : 2
    a.hidden = !!term && (isFinite(Number(term)) ? term !== z : !a.dataset.match.includes(term))
    a.style.order = term ? score : 0
    if (!a.hidden) n++
  }
  empty.hidden = n > 0
  $('#results').scrollTop = 0
}
q.onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === 'ArrowDown') {
    const first = cells
      .filter((c) => !c.hidden)
      .sort((a, b) => Number(a.style.order) - Number(b.style.order))[0]
    if (first) {
      e.preventDefault()
      e.key === 'Enter' ? first.click() : first.focus()
    }
  }
}
const film = $('#film'),
  v = $('video')
$('.filmopen').onclick = () => {
  film.showModal()
  if (!v.src) {
    v.poster = v.dataset.poster
    v.src = v.dataset.file
  }
}
film.onclose = () => {
  v.pause()
  v.currentTime = 0
}
for (const d of [find, film])
  d.onclick = (e) => {
    const r = d.getBoundingClientRect()
    if (
      e.target === d &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      d.close()
  }

if (location.hash === '#film') $('.filmopen').click()
$('#respond').onclick = () => $('#notes').showModal()
if (location.hash === '#feedback') $('#respond').click()
$('#response').onsubmit = (e) => {
  e.preventDefault()
  const form = e.currentTarget
  const note = {
    version: form.dataset.version,
    lang: document.documentElement.lang,
    ...Object.fromEntries(new FormData(form)),
  }
  const link = document.createElement('a')
  link.download = 'element-museum-visit.json'
  link.href = URL.createObjectURL(new Blob([JSON.stringify(note, null, 2)], { type: 'application/json' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  form.querySelector('[role=status]').textContent =
    note.lang === 'en' ? 'Saved locally. Nothing was sent.' : '已在本机保存，未发送。'
}
