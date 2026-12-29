import englishCredits from './i18n/credits.en.txt?raw'
import {
  preferences,
  english,
  tr,
  exhibit,
  demo as experimentInfo,
  experimentEn,
  family as cat,
  nameOf,
  phase,
  oxidation,
  dossier,
  modelHelp,
} from './i18n/index.js'
import { comparePlate } from './plates.js'
import { lensPanel, portfolio, refreshLensLabels } from './lens.js'
import { studyButton, studyCredits, openStudy } from './study.js'
import './data/elements-font.css'
import './museum.css'
import './lab.css'
import './hands.css'
import { credits } from './audio.js'
import { experiments, experiment } from './experiments/index.js'
import { theatre } from './theatre.js'
import { elements, categories, matchesElement, elementSource } from './data/elements.ts'
import inventory from '../docs/collection.json'
import thermal from './data/thermal.json'
import manifestUrl from '../docs/media-manifest.json?url'
import { Viewer } from './viewer.js'
import { specimen } from './models/index.js'
import {
  createElement,
  Search,
  Shuffle,
  Bookmark,
  CircleHelp,
  Rotate3d,
  Minus,
  Plus,
  RotateCcw,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  Scan,
  X,
  ArrowUpRight,
  LayoutGrid,
  Box,
  Layers,
  Flame,
  Thermometer,
  Weight,
  BookOpen,
  History,
  FlaskConical,
  Factory,
  Move3d,
  ExternalLink,
  Power,
  Sun,
  Moon,
  Languages,
  Waypoints,
  Play,
  Pause,
  Repeat,
  Activity,
  Clapperboard,
  Hand,
  Volume2,
  VolumeX,
  Fingerprint,
  MousePointerClick,
  Undo2,
  MousePointer2,
  Images,
  Grid2x2,
  SlidersHorizontal,
  ScanEye,
  Camera,
} from 'lucide'

import './appearance.css'
import { choices as linkedLabs, lightLabs } from './micro/moments.js'
import { openWorld } from './micro/index.js'
import { exploration } from './trail/index.js'
import { bindDeposits } from './trail/pick.js'
import { openCabinet } from './cabinet/index.js'
import { photoStudio } from './studio/index.js'
import { installShowcase } from './showcase/index.js'
import { trials } from './trials/index.js'
const glyphs = {
  Search,
  Shuffle,
  Bookmark,
  CircleHelp,
  Rotate3d,
  Minus,
  Plus,
  RotateCcw,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  Scan,
  X,
  ArrowUpRight,
  LayoutGrid,
  Box,
  Layers,
  Flame,
  Thermometer,
  Weight,
  BookOpen,
  History,
  FlaskConical,
  Factory,
  Move3d,
  ExternalLink,
  Power,
  Sun,
  Moon,
  Languages,
  Waypoints,
  Play,
  Pause,
  Repeat,
  Activity,
  Clapperboard,
  Hand,
  Volume2,
  VolumeX,
  Fingerprint,
  MousePointerClick,
  Undo2,
  MousePointer2,
  Images,
  Grid2x2,
  SlidersHorizontal,
  ScanEye,
  Camera,
}
const icon = (name) => createElement(glyphs[name], { 'aria-hidden': true, 'stroke-width': 1.65 }).outerHTML
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const el = (z) => elements[z - 1]
const labels = {}
const data = import.meta.glob('./data/labels*.txt', { query: '?raw', import: 'default', eager: true })
for (const text of Object.values(data))
  for (const row of text.trim().split(/\r?\n/)) {
    const [n, history, chemistry, usage] = row.split('|')
    if (n) labels[n] = { history, chemistry, usage }
  }
const photos = import.meta.glob('./thumbs/*.webp', { import: 'default', eager: true })
const photo = (z) => photos['./thumbs/' + z + '.webp']
const shots = import.meta.glob('./scenes/*.webp', { import: 'default', eager: true })
const macroPosters = import.meta.glob('./macro-posters/*.webp', { eager: true, import: 'default' })
const poster = (z) =>
  lab ? macroPosters['./macro-posters/' + z + '.webp'] || shots['./scenes/' + z + '.webp'] : photo(z)
const fromHome =
  /^https?:$/.test(location.protocol) && new URLSearchParams(location.search).get('from') === 'home'
if (fromHome) {
  const home = $('#home')
  home.title = '返回官网'
  home.setAttribute('aria-label', home.title)
  home.dataset.en = 'Back to homepage'
}
let activeDemo = 12,
  lab,
  player,
  tourIndex = -1
const reel = [1, 26, 16, 19, 7, 10, 6, 12, 22, 29, 47, 53, 82, 83, 25, 39, 56, 38]
function caption() {
  const active = tourIndex >= 0
  $('#tour-caption').hidden = !active
  document.body.classList.toggle('tour', active)
  if (active) {
    $('#tour-caption small').textContent =
      tr('精选连映   ', 'Highlights   ') + String(tourIndex + 1).padStart(2, '0') + ' / ' + reel.length
    $('#tour-caption span').textContent = experimentInfo(reel[tourIndex]).note
  }
}
function startShow(i) {
  if (!viewer) return
  player.unlock()
  tourIndex = (i + reel.length) % reel.length
  setFull(true)
  caption()
  select(reel[tourIndex], true, true)
  if (!viewer.playing) player.play()
  viewer.tour = true
  viewer.look = !viewer.reduced
  viewer.t = 0
  try {
    history.replaceState(null, '', '#show/' + current.symbol)
  } catch {}
  if (!viewer.reduced)
    $('#scene').animate([{ opacity: 0.12 }, { opacity: 1 }], { duration: 585, easing: 'ease-out' })
}
function stepShow(delta) {
  if (tourIndex >= 0) startShow(tourIndex + delta)
  else select(1 + ((current.z - 1 + delta + 118) % 118))
}
const specimenTitle = (e) => tr(inventory[e.z - 1].title.replace(e.name + ' · ', ''), exhibit(e.z)[0])
const titleFor = (e) => (lab ? experimentInfo(e.z).title : specimenTitle(e))
const noteFor = (e) => tr(model.note, exhibit(e.z)[1])
const actionFor = (e) => tr(model.action, exhibit(e.z)[2])
const galleryTitle = () => (lab ? tr('实验图鉴', 'Experiment gallery') : tr('标本图鉴', 'Specimen gallery'))
const colors = categories.map((_, i) => 'var(--family-' + i + ')')
const tint = (e) => colors[categories.indexOf(e.category)]
const pos = (e) =>
  e.group === null ? [e.z - (e.period === 6 ? 57 : 89) + 4, e.period + 3] : [e.group, e.period]
const esc = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const isMobile = () => matchMedia('(max-width:760px)').matches
let model,
  viewer,
  current,
  filter = '',
  cursor = 0,
  choices = [],
  timer,
  hoverTimer,
  prevFocus
const dialog = $('#drawer'),
  input = $('#query'),
  results = $('#results'),
  table = $('#periodic'),
  tip = $('#tip')
let saved = new Set()
try {
  saved = new Set(JSON.parse(localStorage.getItem('element-museum-bookmarks') || '[]').filter((n) => el(n)))
} catch {}
for (const node of $$('[data-i]')) node.outerHTML = icon(node.dataset.i)
function toast(msg) {
  clearTimeout(timer)
  $('#status').innerText = msg
  $('#status').classList.add('on')
  timer = setTimeout(() => $('#status').classList.remove('on'), 2200)
}
function setFull(on) {
  if (!on) document.body.classList.remove('unframed')
  if (!on && tourIndex >= 0) {
    tourIndex = -1
    if (viewer) {
      viewer.tour = false
      viewer.look = false
    }
    caption()
    if (location.hash.startsWith('#show/'))
      try {
        history.replaceState(null, '', '#lab/' + current.symbol)
      } catch {}
  }
  document.body.classList.toggle('full', on)
  $('.immersive').hidden = !on
  $('.quit').hidden = !on
  const b = $('.tools [data-cmd=expand]')
  b.innerHTML = icon(on ? 'Minimize' : 'Maximize')
  b.title = on ? tr('退出沉浸观察', 'Exit immersive view') : tr('沉浸观察', 'Immersive view')
  b.setAttribute('aria-label', b.title)
  requestAnimationFrame(dust)
}
function setBoard(on) {
  document.body.classList.toggle('big-table', on)
  const b = $('[data-cmd=table]')
  b.innerHTML = icon(on ? 'X' : 'Scan')
  b.title = on
    ? tr('返回展厅', 'Back to exhibits')
    : $('#gallery').hidden
      ? tr('展开周期表', 'Expand periodic table')
      : tr('展开', 'Expand ') + galleryTitle()
  b.setAttribute('aria-label', b.title)
  if (on)
    requestAnimationFrame(() => {
      const active = $('#gallery').hidden ? '.cell[aria-pressed=true]' : '.plate[aria-pressed=true]'
      $(active)?.scrollIntoView({ block: 'nearest', inline: 'center' })
    })
}
$('#angle').oninput = (e) => {
  viewer.relight(Number(e.target.value))
  $('#angleValue').textContent = e.target.value + '°'
}
function updateControls(v) {
  $('.focusPlate').setAttribute('aria-pressed', !!v.microscope)
  $('.focusPlate span').textContent = v.microscope ? tr('轻点对焦', 'Tap to focus') : tr('微距', 'Macro')
  $('#angle').value = v.lightAngle
  $('#angleValue').textContent = v.lightAngle + '°'
  $('#scale').textContent = Math.round(v.targetZoom * 100) + '%'
  $('[data-cmd=spin]').setAttribute('aria-pressed', v.spin)
  const a = $('[data-cmd=effect]')
  if (a && !lab) {
    a.setAttribute('aria-pressed', !!v.target)
    a.innerHTML = v.target
      ? icon('RotateCcw') + tr('还原展品', 'Reset specimen')
      : icon('Waypoints') + actionFor(current)
  }
}
function markSaved() {
  const b = $('[data-cmd=save]')
  b.setAttribute('aria-pressed', saved.has(current.z))
  b.title = saved.has(current.z) ? tr('取消收藏', 'Remove from saved') : tr('收藏元素', 'Save element')
  b.setAttribute('aria-label', b.title)
  $('#collection').classList.toggle('has-saved', !!saved.size)
}
function toggleSave(z) {
  if (saved.has(z)) {
    saved.delete(z)
    toast(tr('已移出收藏', 'Removed from saved'))
  } else {
    saved.add(z)
    toast(tr('已收藏「' + el(z).name + '」', el(z).english + ' saved'))
  }
  try {
    localStorage.setItem('element-museum-bookmarks', JSON.stringify([...saved]))
  } catch {
    toast(tr('浏览器限制了保存，收藏仅在本次有效', 'Storage unavailable. Bookmarks are temporary.'))
  }
  markSaved()
}
function physical(e) {
  const [m, b, d] = thermal[e.z - 1],
    sub = [6, 33].includes(e.z),
    gas = e.phase === '气态',
    mass = e.mass.startsWith('[')
  const units = (v, u) =>
    v
      ? `<strong>${v}</strong><small>${u}</small>`
      : tr('<small class="unknown">暂无数据</small>', '<small class="unknown">No data</small>')
  const list = [
    [
      'Weight',
      mass ? tr('同位素质量数', 'Mass number') : tr('相对原子质量', 'Atomic weight'),
      units(e.mass, ''),
    ],
    [
      'Box',
      e.z === 6
        ? tr('密度 · 金刚石', 'Density · diamond')
        : e.z === 15
          ? tr('密度 · 白磷', 'Density · white P')
          : tr('密度', 'Density'),
      units(gas ? Number((+d * 1000).toFixed(5)) : d, gas ? 'g/L' : 'g/cm³'),
    ],
    [
      'Thermometer',
      sub
        ? tr('升华点', 'Sublimation')
        : e.z === 15
          ? tr('熔点 · 白磷', 'Melting · white P')
          : tr('熔点', 'Melting point'),
      e.z === 2 ? tr('<small>常压不凝固</small>', '<small>Liquid at 1 atm</small>') : units(m, '°C'),
    ],
    [
      'Flame',
      sub
        ? tr('常压相变', 'At 1 atm')
        : e.z === 15
          ? tr('沸点 · 白磷', 'Boiling · white P')
          : tr('沸点', 'Boiling point'),
      sub ? tr('<small>固体直接升华</small>', '<small>Sublimes</small>') : units(b, '°C'),
    ],
  ]
  if (e.z >= 99 || [85, 87].includes(e.z))
    list.splice(
      1,
      3,
      ['Layers', tr('周期', 'Period'), units(e.period, '')],
      ['Box', e.group ? tr('族', 'Group') : tr('系列', 'Series'), units(e.group ?? cat(e.category), '')],
      [
        'FlaskConical',
        tr('常见氧化态', 'Oxidation states'),
        e.oxidation === '未知' ? tr('<small>未定</small>', '<small>Unknown</small>') : units(oxidation(e), ''),
      ],
    )
  return `<dl>${list.map(([i, n, value]) => `<div><dt>${icon(i)}${n}</dt><dd>${value}</dd></div>`).join('')}</dl>`
}
function card(e) {
  const title = lab ? experimentInfo(activeDemo).title : titleFor(e),
    demo = experiments[activeDemo]
  const reelLink =
    lab && viewer
      ? `<button data-cmd="reel" class="reel" title="${tr('沉浸观看 18 场精选实验', 'Play 18 selected experiments')}">${icon('Clapperboard')}${tr('精选连映', 'Play reel')}</button>`
      : ''
  const infoLink = `<button data-cmd="archive" class="primary">${tr('元素档案', 'Profile')} ${icon('ArrowUpRight')}</button>`
  $('#intro').innerHTML = `
   <div class="eyebrow"><span>NO. ${String(e.z).padStart(3, '0')}</span><b></b><em>${cat(e.category)}</em><i></i>${phase(e)}</div>
   <h1><span>${e.symbol}</span><b>${nameOf(e)}${english ? '' : '<small>' + e.english + '</small>'}</b></h1>
   ${lab ? `<h2 class="demo-title"><span class="lab-name">${title}</span>${[26, 29].includes(e.z) ? '<button class="back-to-demo" data-cmd="exchange">' + (activeDemo === 119 ? experimentInfo(e.z).title : tr('铁片析铜', 'Copper on iron')) + icon('ArrowUpRight') + '</button>' : ''}${studyButton(activeDemo, icon)}</h2>` : ''}
   <p>${lab ? experimentInfo(activeDemo).note : noteFor(e)}</p>
   <div class="actions">${infoLink}<button data-cmd="save" class="save">${icon('Bookmark')}</button>${reelLink}</div>`
  $('.hero').style.setProperty('--flame', demo.color)
  if (!lab)
    $('#properties').innerHTML = `<div class="spec-title">${icon('Layers')}<span>${title}</span></div>
   ${physical(e)}
   <button data-cmd="effect" class="effect">${icon('Waypoints')}${actionFor(e)}</button>`
  $('.immersive b').textContent = e.symbol + '  ·  ' + title
  $('.hero').style.setProperty('--cat', tint(e))
  $('#scene').setAttribute('aria-label', modelHelp(title))
  markSaved()
}
let guide
function select(z, initial = false, mode = lab, secondary = false) {
  guide?.record(mode ? 'x' + (secondary && [26, 29].includes(z) ? 119 : z) : String(z))
  document.querySelector('#cabinet[open]')?.endVisit?.()
  const demoId = mode && secondary && [26, 29].includes(z) ? 119 : z
  const sameDemo = activeDemo === demoId
  activeDemo = demoId
  document.body.classList.remove('unframed')
  document.querySelector('.comparePlate').hidden = !!mode
  const e = el(z)
  if (!e) return
  document.querySelector('#study[open]')?.close()
  if (dialog.open) dialog.close()
  if (document.body.classList.contains('big-table')) setBoard(false)
  hideSearch()
  hideTip()
  if (filter && e.category !== filter) focusCategory('')
  if (!initial) window.scrollTo({ top: 0, behavior: 'instant' })
  const welcome = !current && !location.hash
  const changed = lab !== mode
  if (changed) {
    lab = mode
    document.body.classList.toggle('lab', lab)
    for (const node of document.querySelectorAll('.modes button:not(#micro-open)'))
      node.setAttribute('aria-pressed', (node.dataset.cmd === 'laboratory') === lab)
    $('[data-cmd=gallery]').innerHTML = icon('LayoutGrid') + galleryTitle()
    $('#gallery').setAttribute('aria-label', galleryTitle())
    $('#gallery').innerHTML = ''
    drawBoard()
    table.setAttribute('aria-label', $('#gallery').hidden ? tr('元素周期表', 'Periodic table') : galleryTitle())
    focusCategory(filter)
    if (!$('#gallery').hidden) showGallery(true, true)
  }
  if (current === e && !changed && sameDemo) {
    viewer?.reset()
    if (lab && viewer) {
      player.start(activeDemo, false)
      lensPanel(viewer, activeDemo, icon)
    }
    if (viewer?.target) viewer.toggleAction()
    return
  }
  current = e
  model = viewer && !lab ? specimen(z) : inventory[z - 1]
  card(e)
  player.stop()
  if (viewer) viewer.show(lab ? experiment(activeDemo) : model)
  if (lab) player.start(activeDemo, welcome)
  lensPanel(viewer, lab ? activeDemo : null, icon)
  if (!viewer) {
    const fb = $('.fallback')
    fb.hidden = false
    fb.innerHTML = `<img src="${poster(activeDemo)}" alt="${lab ? experimentInfo(activeDemo).title : titleFor(e)}"><p>${tr('静态展图 · 交互观察需启用 WebGL 2', 'Still image · Enable WebGL 2 to interact')}</p>`
    if (!lab) $('[data-cmd=effect]').hidden = true
  }
  for (const b of $$('.cell,.plate')) b.setAttribute('aria-pressed', Number(b.dataset.z) === z)
  document.title = pageTitle(e)
  const dest = (lab ? '#lab/' : '#') + e.symbol + (activeDemo === 119 ? '/CuSO4' : '')
  if (!initial && location.hash !== dest)
    try {
      history.pushState(null, '', dest)
    } catch {}
  if (!initial && !matchMedia('(prefers-reduced-motion:reduce)').matches)
    for (const s of ['#intro', '#properties', '#scene'])
      $(s).animate(
        [
          { opacity: 0.35, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 310, easing: 'ease-out' },
      )
  if (isMobile() && $('#gallery').hidden) {
    const box = $('.cell[aria-pressed=true]'),
      p = $('.table-scroll')
    p.scrollLeft =
      initial && location.hash === '' ? 0 : box.offsetLeft - p.clientWidth / 2 + box.offsetWidth / 2
  }
}
function drawBoard() {
  $('#legend').innerHTML = categories
    .map(
      (c, i) =>
        `<button data-cat="${c}" style="--c:${colors[i]}" aria-pressed="false"><i></i>${cat(c)}</button>`,
    )
    .join('')
  $('#board').innerHTML =
    elements
      .map((e) => {
        const [x, y] = pos(e)
        return `<button class="cell" style="--c:${tint(e)};grid-area:${y}/${x}" data-z="${e.z}" aria-label="${e.z} ${e.symbol} ${tr(e.name + ' ', '')}${e.english}"><small>${e.z}</small><b>${e.symbol}</b><span>${nameOf(e)}</span></button>`
      })
      .join('') +
    `
  <button style="grid-area:6/3;--c:${colors[8]}" data-cat="镧系" class="range">57–71</button>
  <button style="grid-area:7/3;--c:${colors[9]}" data-cat="锕系" class="range">89–103</button>
  <button class="label" style="grid-area:9/1/10/4;--c:${colors[8]}" data-cat="镧系">${cat('镧系')} <small>57 – 71</small></button>
  <button class="label" style="grid-area:10/1/11/4;--c:${colors[9]}" data-cat="锕系">${cat('锕系')} <small>89 – 103</small></button>
  <div class="picks">${(lab ? [12, 19, 1, 26, 38] : [79, 80, 6, 16, 10]).map((z) => `<button data-z="${z}" aria-label="${tr('查看', 'View ')}${nameOf(el(z))}"><img title="${titleFor(el(z))}" src="${poster(z)}" alt=""><b>${nameOf(el(z))}</b><small>${el(z).symbol}</small></button>`).join('')}</div>`
}
function showGallery(on, quiet = false) {
  hideTip()
  const grid = $('#gallery')
  if (on && !grid.childElementCount) {
    grid.innerHTML = elements
      .map((e) => {
        const title = titleFor(e)
        return `<button data-z="${e.z}" style="--c:${tint(e)}" class="plate" aria-pressed="${e === current}"><em>${String(e.z).padStart(3, '0')}</em>
     <img loading="lazy" decoding="async" src="${poster(e.z)}" alt="">
     <div><b>${e.symbol}</b>${nameOf(e)}</div><small>${title}</small></button>`
      })
      .join('')
  }
  table.classList.toggle('is-gallery', on)
  $('.table-scroll').hidden = on
  grid.hidden = !on
  table.setAttribute('aria-label', on ? galleryTitle() : tr('元素周期表', 'Periodic table'))
  $('[data-cmd="gallery"]').setAttribute('aria-pressed', String(on))
  $('[data-cmd="grid"]').setAttribute('aria-pressed', String(!on))
  const expanded = document.body.classList.contains('big-table')
  if (!expanded) {
    const b = $('[data-cmd=table]')
    b.title = on ? tr('展开', 'Expand ') + galleryTitle() : tr('展开周期表', 'Expand periodic table')
    b.setAttribute('aria-label', b.title)
  }
  focusCategory(filter)
  if (on && !expanded && !quiet)
    requestAnimationFrame(() =>
      table.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      }),
    )
  if (!on) document.scrollingElement.scrollTo({ top: 0 })
  if (expanded) table.scrollTop = 0
}
function focusCategory(c) {
  filter = c
  for (const b of $$('[data-cat]')) b.setAttribute('aria-pressed', filter === b.dataset.cat)
  for (const b of $$('.plate')) b.hidden = !!c && el(+b.dataset.z).category !== c
  for (const b of $$('.cell')) b.classList.toggle('muted', !!c && el(+b.dataset.z).category !== c)
}
function hideTip() {
  clearTimeout(hoverTimer)
  tip.hidden = true
}
$('#board').addEventListener('pointerover', (ev) => {
  const b = ev.target.closest('.cell')
  if (!b || ev.pointerType !== 'mouse' || b.contains(ev.relatedTarget)) return
  const e = el(+b.dataset.z)
  hideTip()
  hoverTimer = setTimeout(() => {
    const r = b.getBoundingClientRect()
    tip.innerHTML = `<img src="${poster(e.z)}" alt=""><div><b>${english ? e.english + ' · ' + e.symbol : e.name + ' · ' + e.english}</b><small>${lab ? titleFor(e) : cat(e.category) + '　' + e.mass}</small></div>`
    tip.hidden = false
    tip.style.left =
      Math.min(innerWidth - tip.offsetWidth - 9, Math.max(9, r.left + (r.width - tip.offsetWidth) / 2)) + 'px'
    tip.style.top = (r.top > tip.offsetHeight + 12 ? r.top - tip.offsetHeight - 9 : r.bottom + 9) + 'px'
  }, 320)
})
$('#board').addEventListener('pointerout', (e) => {
  const b = e.target.closest('.cell')
  if (b && !b.contains(e.relatedTarget)) hideTip()
})
window.addEventListener('scroll', hideTip, true)
const ironSearch = () =>
  lab &&
  input.value.trim().length > 1 &&
  !matchesElement(el(29), input.value) &&
  !matchesElement(el(26), input.value) &&
  [
    '铁片上的铜',
    '铁片析铜',
    '铁置换铜',
    '硫酸铜',
    '铁片置换铜',
    'FeCu',
    'CuSO4',
    'copper on iron',
    'copper sulfate',
    'copper sulphate',
    'iron in copper',
    'copper deposition',
    experimentEn(119).title,
  ].some((s) => s.toLowerCase().includes(input.value.toLowerCase().trim()))
function row(e, remove = false) {
  if (!remove && e.z === 26 && ironSearch())
    return `<div class="item"><button data-cmd="findCopper" style="--c:${tint(e)}"><img src="${poster(119)}" alt=""><b>Fe</b>${tr('铁', 'Iron')}<small>${tr('铁片上的铜', experimentInfo(119).title)}</small><em>26</em></button></div>`
  return `<div class="item"><button data-z="${e.z}" style="--c:${tint(e)}"><img src="${poster(e.z)}" alt=""><b>${e.symbol}</b>${nameOf(e)}<small>${lab || english ? titleFor(e) : e.english}</small><em>${e.z}</em></button>${remove ? `<button class="remove" data-delete="${e.z}" aria-label="${tr('取消收藏', 'Remove from saved · ')}${nameOf(e)}">${icon('X')}</button>` : ''}</div>`
}
function hideSearch() {
  results.hidden = true
  input.value = ''
  input.blur()
}
$('.search').addEventListener('focusout', (e) => {
  if (!e.currentTarget.contains(e.relatedTarget))
    setTimeout(() => {
      if (!$('.search').contains(document.activeElement)) hideSearch()
    }, 180)
})
const aliases = {
  1: '氢气',
  2: '氦气',
  6: '钻石 金刚石 石墨',
  7: '氮气',
  8: '液氧 氧气',
  9: '氟气',
  10: '氖气 霓虹灯',
  16: '硫磺',
  17: '氯气',
  18: '氩气',
  26: '铁屑 磁铁',
  29: '紫铜 红铜',
  35: '溴素',
  47: '白银',
  78: '白金 铂金',
  79: '黄金 金子 狗头金',
  80: '水银',
  83: '铋晶体 阶梯晶体',
}
function search() {
  const s = input.value.trim(),
    exact = elements.filter((e) => matchesElement(e, s))
  choices = s
    ? [
        ...exact,
        ...elements.filter(
          (e) =>
            !exact.includes(e) &&
            (e.english.toLowerCase().includes(s.toLowerCase()) ||
              e.symbol.toLowerCase().startsWith(s.toLowerCase()) ||
              cat(e.category).toLowerCase().includes(s.toLowerCase()) ||
              e.category.includes(s) ||
              [exhibit(e.z)[0], exhibit(e.z)[3]].some((title) =>
                title.toLowerCase().includes(s.toLowerCase()),
              ) ||
              aliases[e.z]?.includes(s) ||
              (lab &&
                [
                  experiments[e.z].title,
                  experiments[e.z].kind,
                  ...experiments[e.z].stages,
                  experimentEn(e.z).title,
                  experimentEn(e.z).kind,
                  ...experimentEn(e.z).stages,
                ].some((word) => word.toLowerCase().includes(s.toLowerCase()))) ||
              inventory[e.z - 1].title.includes(s)),
        ),
      ]
    : [83, 6, 10, 16, 26, 79, 80].map(el)
  cursor = 0
  if (ironSearch()) choices = [el(26), ...choices.filter((e) => e.z !== 26)]
  results.hidden = false
  results.innerHTML =
    `<h4>${s ? tr('找到 ' + choices.length + ' 种元素', choices.length + ' element' + (choices.length === 1 ? '' : 's')) : tr('精选展品', 'Highlights')}</h4>` +
    choices.map((e) => row(e)).join('') +
    (!choices.length
      ? `<p>${tr('未找到「' + esc(s) + '」，可以试试 Au 或 79。', 'No matches for “' + esc(s) + '”. Try Au or 79.')}</p>`
      : '')
  results.scrollTop = 0
  activeOption()
}
function activeOption() {
  const r = $$('#results .item')
  r.forEach((v, i) => v.classList.toggle('picked', i === cursor))
  r[cursor]?.scrollIntoView({ block: 'nearest' })
}
input.onfocus = input.oninput = search
input.onkeydown = (e) => {
  if (e.isComposing) return
  if (e.key === 'Escape') hideSearch()
  else if (e.key === 'Enter' && choices[cursor])
    select(choices[cursor].z, false, lab, ironSearch() && cursor === 0)
  else if (choices.length && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault()
    cursor = (cursor + choices.length + (e.key === 'ArrowDown' ? 1 : -1)) % choices.length
    activeOption()
  }
  e.stopPropagation()
}
document.addEventListener('pointerdown', (e) => {
  if (!results.hidden && !e.target.closest('.search')) hideSearch()
})
function panel(which) {
  hideTip()
  const e = current,
    l = dossier(e.z, labels)
  let title, content
  const section = (glyph, h, p) => `<section><h3>${icon(glyph)}${h}</h3><p>${p}</p></section>`
  const link = (url, n) =>
    `<a href="${url}" rel="noopener noreferrer" target="_blank">${n}${icon('ExternalLink')}</a>`
  const thermalSources =
    link(
      'https://github.com/Bowserinator/Periodic-Table-JSON/tree/a4859536499c2cb7ddf2666d8273e4ec98084d0a',
      'Bowserinator &amp; contributors · Periodic Table JSON',
    ) +
    link(
      'https://creativecommons.org/licenses/by-sa/3.0/',
      tr('CC BY-SA 3.0 · 物性摘录与单位换算', 'CC BY-SA 3.0 · Selected physical data, units converted'),
    )
  if (which === 'archive') {
    title = tr('元素档案', 'Element profile')
    const mass = e.mass.startsWith('[')
    const physicalNote =
      e.z >= 99 || [85, 87].includes(e.z)
        ? tr(
            '尚缺可靠的宏观样品物性数据。展品呈现实验线索，设备材质和信号颜色仅用于说明。',
            'Reliable bulk properties are unavailable. Materials and signal colours in the apparatus are illustrative.',
          )
        : e.z === 6
          ? tr(
              '密度取金刚石，常压下碳直接升华。石墨的密度约为 2.2 g/cm³。',
              'Density is for diamond. Carbon sublimes at atmospheric pressure. Graphite has a density of about 2.2 g/cm³.',
            )
          : e.z === 15
            ? tr(
                '温度与密度数据对应白磷，展品展示的是另一种同素异形体。',
                'The temperatures and density refer to white phosphorus. The specimen shows a different allotrope.',
              )
            : e.z === 2
              ? tr(
                  '常压下液氦在接近绝对零度时仍不凝固，固化需要加压。',
                  'At atmospheric pressure helium remains liquid near absolute zero. It solidifies under pressure.',
                )
              : e.z === 33
                ? tr('灰砷在常压下直接由固态升华为气态。', 'Grey arsenic sublimes at atmospheric pressure.')
                : e.z >= 89 || e.z === 61
                  ? tr(
                      '放射性元素的部分物性来自有限样品或估算，数据仅供参考。',
                      'Some properties of radioactive elements are estimates or come from very small samples.',
                    )
                  : tr(
                      '物态按 20 °C、常压标注，气体密度按 0 °C、1 atm。',
                      'Phase at 20 °C and atmospheric pressure. Gas density at 0 °C and 1 atm.',
                    )
    content = `<div class="bio"><img src="${photo(e.z)}" alt=""><div><h2>${nameOf(e)} <b>${e.symbol}</b></h2><span>${tr(e.english + ' · ', '')}${cat(e.category)}</span></div></div>
   <div class="tagline"><span>${tr('原子序数', 'Atomic number')} ${e.z}</span><span>${tr('第 ' + e.period + ' 周期', 'Period ' + e.period)}</span><span>${e.group ? tr('第 ' + e.group + ' 族', 'Group ' + e.group) : cat(e.category)}</span><span>${phase(e)}</span></div>
   ${section('Box', tr(model.title, specimenTitle(e)), noteFor(e))}
   ${section('Flame', tr('虚拟实验 · ', 'Virtual experiment · ') + experimentInfo(activeDemo).title, experimentInfo(activeDemo).note)}
   ${studyButton(activeDemo, icon)}
   <section><h3>${icon('Thermometer')}${tr('物理性质', 'Physical properties')}</h3>${physical(e)}<p class="fine">${physicalNote}${mass ? tr(' 方括号内为所选同位素的质量数。', ' Brackets indicate the mass number of a selected isotope.') : ''}</p></section>
   ${section('FlaskConical', tr('化学性质', 'Chemical properties'), l.chemistry)}
   <div class="ox">${tr('常见氧化态', 'Common oxidation states')}　${e.oxidation === '未知' ? tr('未定', 'Unknown') : oxidation(e)}</div>
   ${section('History', tr('发现与历史', 'Discovery and history'), l.history)}
   ${section('Factory', e.z >= 99 ? tr('科研用途', 'Research uses') : tr('实际用途', 'Applications'), l.usage)}
   <section class="references"><h3>${icon('BookOpen')}${tr('延伸阅读', 'Further reading')}</h3>
   ${thermalSources}
   ${e.z === 6 ? link('https://srdata.nist.gov/CeramicDataPortal/Scd/Z00220', tr('NIST · 金刚石密度', 'NIST · Density of diamond')) : ''}
   ${link(elementSource(e), tr('英国皇家化学学会 · ', 'Royal Society of Chemistry · ') + e.english)}
   ${link('https://pubchem.ncbi.nlm.nih.gov/element/' + e.z, tr('PubChem · 元素数据', 'PubChem · Element data'))}
   ${link('https://periodic-table.rsc.org/video/' + e.z + '/' + e.english.toLowerCase(), tr('诺丁汉大学 · 元素影像', 'University of Nottingham · Periodic Videos'))}
   </section><div class="footnav"><button data-cmd="before">${icon('ChevronLeft')}${nameOf(el(e.z === 1 ? 118 : e.z - 1))}</button><span>${e.z} / 118</span><button data-cmd="after">${nameOf(el((e.z % 118) + 1))}${icon('ChevronRight')}</button></div>`
  } else if (which === 'saved') {
    title = tr('我的收藏', 'Saved elements')
    content = saved.size
      ? [...saved].map((n) => row(el(n), true)).join('')
      : `<div class="empty">${icon('Bookmark')}<h3>${tr('还没有收藏', 'No saved elements yet')}</h3><p>${tr('点元素档案旁的书签，即可把展品留在这里。', 'Select the bookmark next to Profile to save an element here.')}</p></div>`
  } else {
    title = tr('参观指南', 'Visitor guide')
    const embedded = document.getElementById('licenses')
    const licenceUrl = embedded
      ? 'data:text/plain;charset=utf-8,' + encodeURIComponent(embedded.textContent)
      : './licenses.txt'
    const download = (url, file, text) =>
      `<a href="${url}" download="${file}">${text} ${icon('ArrowUpRight')}</a>`
    content =
      section(
        'Flame',
        tr('实验剧场', 'Experiments'),
        tr(
          '从发光的手势标记开始。拖动火柴、投下金属、旋转旋钮或触碰装置。点示范可自动完成操作，点重新动手操作可复位。音效由实录与拟音混合，非各实验现场同步录音。铁和铜还共享一场「铁片上的铜」。点击微距精选可直达八个微距实验。跟焦随进度移动，手动缩放会交还控制。纯净画面轻触可退出。「精选连映」连续播放 18 场，按 Esc 或右上角的关闭按钮即可返回。用空格暂停或继续，拖动进度条逐帧回看，点进程名称可停在对应时刻。速度按钮可切换慢放和快放。10 秒是演示时长，色彩、光强和时间均经过调整。部分场景含强光、燃烧与爆闪，请勿模仿。',
          'Follow the glowing marker to drag, drop, turn or touch a tool. Choose Demo to see the action, then Reset to try it yourself. Sound combines recordings and Foley. Iron and copper share a second experiment. Close-ups opens eight macro scenes. Zoom manually to take over the camera. Tap to exit clean view. The reel plays 18 scenes. Press Esc to leave. Use Space to pause or play, drag the timeline to scrub, or select a stage to jump. Each ten-second scene adjusts colour, time and intensity for clarity. Some scenes include bright flashes and combustion. Do not attempt these experiments.',
        ),
      ) +
      section(
        'Clapperboard',
        tr('专题展映与圆厅', 'Showcase & rotunda'),
        tr(
          '按 G 进入专题展映，拖动接管镜头，按 H 隐藏控件。按 R 从主馆进入圆厅，左右滑动环顾，点展台走近。方向键可以移动，点相机直接为标本拍照。按 Esc 返回。',
          'Press G for Showcase. Drag to take control and press H to hide controls. Press R from the main museum for the rotunda. Swipe to look around, tap a plinth to approach or use the arrow keys. Select the camera to make a photograph. Esc returns.',
        ),
      ) +
      section(
        'Move3d',
        tr('近距离观察', 'Inspect a specimen'),
        tr(
          '拖动旋转展品，滚轮或双指缩放。按住 Shift 拖动或用鼠标右键拖动可以平移。双击展品恢复视角。点击取景框图标进入沉浸观察，可拖动展灯滑块改变入射方向。',
          'Drag to rotate. Scroll or pinch to zoom. Shift-drag or use the right mouse button to pan. Double-click to reset the view. Open immersive view to adjust the lighting angle.',
        ),
      ) +
      section(
        'Waypoints',
        tr('展品互动', 'Interactive exhibits'),
        tr(
          '点「微距」后，轻点标本上的细节来对焦。点击「实物对照」并排观察授权照片与三维标本。部分条目还可切换对照样品与主展品，点击照片放大，再点还原。也可以滚轮或双指缩放，放大后拖动查看细节。研究装置与化合物均按实际拍摄对象标注。每件展品都有专属操作。试试晃动汞珠、让镓熔化，或改变铋表面的氧化膜厚度。再点一次可还原展品，方便对照。',
          'Choose Macro and tap the surface to focus. Compare shows the photograph alongside the model. Some entries also have a separate reference specimen. Click the photo to zoom and drag to pan. Captions identify apparatus and compounds. Try merging mercury droplets, melting gallium or changing the oxide film on bismuth. Select the action again to reset.',
        ),
      ) +
      section(
        'Search',
        tr('寻找元素', 'Finding elements'),
        tr(
          '按 / 搜索中文名、英文名、元素符号或原子序数。在实验剧场还可以搜焰色、结晶或光谱。选择「标本图鉴」可按外观挑选展品。点击图例可突出同类元素，再点一次恢复。← 和 → 按序切换展品，按 Esc 返回。',
          'Press / to search by Chinese or English name, symbol or atomic number. In Experiments you can search for spectra, flames or crystals. Browse the gallery by appearance, or select a family to highlight related elements. Use the left and right arrows to move between exhibits. Press Esc to return.',
        ),
      ) +
      section(
        'BookOpen',
        tr('展品与数据', 'About the exhibits'),
        tr(
          '全馆 118 件展品均为程序生成的三维模型，尺寸各自归一化。物态按常温常压列示，所示装置、材料与温度以展签为准。色彩、时间和动作是观察示意，不能作为实验测量或操作依据。没有可见样品的元素通过研究设备或信号来介绍。',
          'All 118 elements have procedurally modelled exhibits, individually scaled to fit the display. Phase refers to room conditions. See each label for the material and temperature shown. Colours, timing and motion are illustrative. Where no visible bulk sample exists, the exhibit shows research equipment or signals.',
        ),
      ) +
      `<section class="references">
       ${download(licenceUrl, 'licenses.txt', tr('下载署名与许可说明 · TXT', 'Download credits and licences · TXT'))}
       ${download(manifestUrl, 'media-manifest.json', tr('下载逐项素材清单 · JSON', 'Download the media manifest · JSON'))}
       ${thermalSources}${link('https://periodic-table.rsc.org/', tr('英国皇家化学学会 · 物性与历史', 'Royal Society of Chemistry · Properties and history'))}${link('https://ciaaw.org/abridged-atomic-weights.htm', tr('CIAAW · 简化标准原子量', 'CIAAW · Abridged atomic weights'))}${link('https://iupac.org/what-we-do/periodic-table-of-elements/', tr('IUPAC · 元素周期表', 'IUPAC · Periodic table'))}${link('https://www.periodicvideos.com/', tr('诺丁汉大学 · 元素视频', 'University of Nottingham · Periodic Videos'))}</section>`
  }
  if (which === 'help')
    content +=
      '<details class="recordings"><summary>' +
      tr('实录音效与授权', 'Sound credits and licences') +
      '</summary><p>' +
      tr(
        '实验片原声、器材与环境录音和 Sound 生成的拟音，经分层混合和程序声学处理。仪器提示音只辅助辨别事件，光、晶体颜色、放射性粒子本身没有相应的可听音。',
        'The mix combines film sound, recordings of apparatus and ambience, and generated Foley effects. Instrument cues mark events. Light, crystal colours and individual radioactive particles have no corresponding audible sound.',
      ) +
      '</p><pre>' +
      esc(tr(credits, englishCredits)) +
      '</pre></details>' +
      studyCredits()
  dialog.innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${title}</h2><button data-cmd="close" aria-label="${tr('关闭', 'Close')}">${icon('X')}</button></div><div class="scroll">${content}</div>`
  if (!dialog.open) {
    prevFocus = document.activeElement
    dialog.showModal()
  }
  dialog.querySelector('[data-cmd=close]').focus()
}
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close()
}
dialog.onclose = () => {
  if (!dialog.open) {
    prevFocus?.focus({ preventScroll: true })
  }
}
function micro(tab, previous, gas) {
  if (!viewer) return
  if (viewer.playing && lab) player.play()
  const demo = lab ? activeDemo : null
  tab ??= linkedLabs.includes(demo)
    ? 'reaction'
    : demo === 10 || (!lab && [10, 1].includes(current.z))
      ? 'spectra'
      : 'atom'
  const phase = lab ? player.phase : 0
  openWorld({
    viewer,
    icon,
    z: current.z,
    tab,
    demo,
    previous,
    gas,
    phase: previous || !lab ? undefined : phase,
    pose: viewer.capturePose(),
    labOptions: lab ? viewer.model.labOptions?.() : undefined,
    returnToLab(id, time, pose, options) {
      if (!lab || activeDemo !== id) select(id, false, true)
      if (options) viewer.model.configureLab?.(options)
      player.seekPhase(time)
      if (pose) viewer.restorePose({ ...pose, nd: viewer.model.nd ?? 0 })
    },
    throwPose: demo === 19 ? viewer.model.handle?.throwPose : undefined,
    depth: viewer.model.handle?.depth,
  })
}
const cmds = {
  micro: () => micro(),
  cabinet: () => {
    if (viewer && !lab) openCabinet(viewer, current, icon, (z) => select(z, false, false))
  },
  studio: () => photoStudio(viewer, current, icon),
  trials: () => {
    if (viewer?.playing) player.play()
    trials(icon, viewer, lab ? activeDemo : current.z, lab, (z, mode, pose) => {
      select(z === 119 ? 26 : z, false, mode, z === 119)
      if (viewer && pose) {
        if (mode) {
          const slider = $('#scrub')
          slider.value = Math.round(1000 * pose.phase)
          slider.dispatchEvent(new Event('input'))
        }
        viewer.restorePose(pose)
      } else if (!mode) cmds.plates()
    })
  },
  focusPlate: () => {
    if (!lab && viewer) viewer.macroFocus(!viewer.microscope)
  },
  plates: () => {
    if (!lab)
      comparePlate(current, viewer, icon, (z) => {
        select(z, false, false)
        return el(z)
      })
  },
  findCopper: () => select(26, false, true, true),
  exchange: () => select(current.z, false, true, activeDemo !== 119),
  portfolio: () => {
    if (viewer?.playing) player.play()
    portfolio(icon, experimentInfo, poster, (id) => {
      if (tourIndex >= 0) setFull(false)
      select(id === 119 ? 26 : id, false, true, id === 119)
      if (viewer) {
        player.unlock()
        player.play()
      }
    })
  },
  laboratory: () => select(current.z, false, true),
  specimens: () => select(current.z, false, false),
  reel: () => startShow(0),
  gallery: () => showGallery(true),
  grid: () => showGallery(false),
  spin: () => viewer.toggleSpin(),
  out: () => viewer.zoomBy(1 / 1.22),
  in: () => viewer.zoomBy(1.22),
  one: () => viewer.zoomBy(1 / viewer.targetZoom),
  reset: () => viewer.reset(true),
  expand: () => setFull(!document.body.classList.contains('full')),
  effect: () => viewer.toggleAction(),
  save: () => toggleSave(current.z),
  table: () => setBoard(!document.body.classList.contains('big-table')),
  reference: () => {
    if (lab && viewer?.playing) player.play()
    openStudy(
      activeDemo === 119 ? { z: 119, name: '铁与铜', english: 'Iron and copper' } : current,
      icon,
      shots['./scenes/' + activeDemo + '.webp'],
      !!viewer,
    )
  },
  archive: () => panel('archive'),
  close: () => dialog.close(),
  prev: () => stepShow(-1),
  next: () => stepShow(1),
  before: () => {
    cmds.prev()
    panel('archive')
  },
  after: () => {
    cmds.next()
    panel('archive')
  },
  random: () => select(((current.z + Math.floor(Math.random() * 117)) % 118) + 1),
  help: () => panel('help'),
  collection: () => panel('saved'),
  home: () => {
    if (fromHome) {
      location.assign(english ? '../' : '../zh/')
      return
    }
    focusCategory('')
    showGallery(false)
    select(lab ? 12 : 83)
  },
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.z) select(+b.dataset.z)
  else if (b.dataset.cat) focusCategory(filter === b.dataset.cat ? '' : b.dataset.cat)
  else if (b.dataset.delete) {
    toggleSave(+b.dataset.delete)
    panel('saved')
  } else cmds[b.dataset.cmd || b.id]?.()
})
document.addEventListener('keydown', (e) => {
  if (!viewer && ['=', '+', '-'].includes(e.key)) return
  if (e.defaultPrevented || document.querySelector('dialog[open]') || e.metaKey || e.altKey || e.ctrlKey) return
  if (e.key === 'Escape') {
    if (document.body.classList.contains('unframed')) {
      document.body.classList.remove('unframed')
      return
    }
    setFull(false)
    setBoard(false)
    hideSearch()
    focusCategory('')
  } else if (e.key === '/') {
    e.preventDefault()
    setFull(false)
    setBoard(false)
    input.focus()
  } else if (e.target.type === 'range') return
  else if (e.key === ' ' && lab && viewer && !e.target.closest('button,input')) {
    e.preventDefault()
    player.play()
  } else if (e.key === 'ArrowRight') cmds.next()
  else if (e.key === 'ArrowLeft') cmds.prev()
  else if (viewer && ['=', '+', '-'].includes(e.key)) cmds[e.key === '-' ? 'out' : 'in']()
})
function dust() {
  const c = $('#dust'),
    ctx = c.getContext('2d')
  const w = (c.width = c.clientWidth * 2),
    h = (c.height = c.clientHeight * 2)
  let seed = 2817
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < (w * h) / 2300; i++) {
    let x = (rnd() + rnd()) * 0.5 * w,
      y = rnd() * h
    if (Math.abs(x / w - 0.5) > 0.37) continue
    const s = 0.36 + Math.pow(rnd(), 5) * 2
    ctx.beginPath()
    ctx.fillStyle = (x > w * 0.5 ? 'rgba(188,167,255,' : 'rgba(159,227,255,') + (rnd() * 0.57 + 0.04) + ')'
    ctx.arc(x, y, s, 0, Math.PI * 2)
    ctx.fill()
  }
}
let openRotunda
function route() {
  const path = location.hash.slice(1).toLowerCase()
  if (path.startsWith('micro/') && viewer) {
    if (tourIndex >= 0 || document.body.classList.contains('full')) setFull(false)
    const [, tab, value] = path.split('/')
    let z = elements.find((e) => e.symbol.toLowerCase() === value)?.z ?? current?.z ?? 29
    if (tab === 'reaction') {
      const which = Number(value) || elements.find((e) => e.symbol.toLowerCase() === value)?.z
      const id = linkedLabs.includes(which) ? which : 119
      z = id === 119 ? 26 : id
      select(z, true, true, id === 119)
      micro(tab, '#lab/' + el(z).symbol + (id === 119 ? '/CuSO4' : ''))
    } else {
      const lampId =
        tab === 'spectra' &&
        (value === 'k' ? 19 : Number(Object.keys(lightLabs).find((k) => lightLabs[k] === value)))
      const mix = !!lampId
      if (tab === 'cloud' || tab === 'protons') z = 1
      if (tab === 'spectra') z = lampId || (value === 'ne' ? 10 : 1)
      select(z, true, mix)
      micro(tab, (mix ? '#lab/' : '#') + el(z).symbol, value)
    }
    return
  }
  if (path.startsWith('show/')) {
    const index = Math.max(
      0,
      reel.findIndex((z) => el(z).symbol.toLowerCase() === path.slice(5)),
    )
    if (viewer) startShow(index)
    else select(reel[index], true, true)
    return
  }
  if (tourIndex >= 0) setFull(false)
  if (viewer && (path === 'hall' || path === 'showcase')) {
    if (document.body.classList.contains('full')) setFull(false)
    select(83, true, false)
    if (path === 'hall') openRotunda()
    else $('#showcase-open').click()
    return
  }
  if (path.startsWith('studio/')) {
    const e = elements.find((e) => e.symbol.toLowerCase() === path.slice(7)) ?? el(83)
    select(e.z, true, false)
    if (viewer) photoStudio(viewer, e, icon)
    return
  }
  const mode = path.startsWith('lab/')
  const z = elements.find((e) => e.symbol.toLowerCase() === path.replace(/^lab\//, '').split('/')[0])?.z
  select(z ?? (mode ? 12 : 83), true, mode, path.endsWith('/cuso4'))
}
$('#scene').addEventListener('click', () => document.body.classList.remove('unframed'))
document.addEventListener('pointerdown', (ev) => {
  const pop = $('#lens .settings')
  if (pop && !ev.target.closest('#lens')) {
    pop.hidden = true
    $('#lens .lens-options').setAttribute('aria-expanded', false)
  }
})
window.onhashchange = () => {
  $('#micro-world')?.leave()
  if ($('#dip[open]')) $('#dip [data-dip="close"]').click()
  // Hand back the shared canvas synchronously before another route acquires it.
  $('#showcase[open],#rotunda[open]')?.leaveForNavigation()
  const cameraDialog = $('#studio')
  if (cameraDialog?.cancelStudio()) {
    cameraDialog.onRestored = route
    return
  }
  $('#trials[open]')?.close()
  $('#plates[open]')?.close()
  $('#portfolio[open]')?.close()
  route()
}
function pageTitle(e) {
  return nameOf(e) + ' ' + e.symbol + tr(' · 元素博物馆', ' · Element Museum')
}
function refreshLanguage() {
  hideTip()
  $('#status').classList.remove('on')
  const grid = $('#gallery')
  $('[data-cmd=gallery]').innerHTML = icon('LayoutGrid') + galleryTitle()
  grid.setAttribute('aria-label', galleryTitle())
  grid.replaceChildren()
  drawBoard()
  if (!grid.hidden) showGallery(true, true)
  else {
    table.setAttribute('aria-label', tr('元素周期表', 'Periodic table'))
    focusCategory(filter)
  }
  for (const b of $$('.cell')) b.setAttribute('aria-pressed', +b.dataset.z === current.z)
  setBoard(false)
  card(current)
  guide?.showBar()
  document.title = pageTitle(current)
  if (viewer) {
    updateControls(viewer)
    if (lab) {
      player.refreshLanguage()
      refreshLensLabels()
    }
  } else {
    $('.fallback img').alt = lab ? experimentInfo(activeDemo).title : titleFor(current)
    $('.fallback p').textContent = tr(
      '静态展图 · 交互观察需启用 WebGL 2',
      'Still image · Enable WebGL 2 to interact',
    )
    if (!lab) $('[data-cmd=effect]').hidden = true
  }
  dust()
}
preferences(icon, refreshLanguage)
window.addEventListener('resize', dust)
dust()
try {
  viewer = new Viewer($('#scene'), updateControls)
} catch (err) {
  console.error(err)
  document.body.classList.add('static')
}
player = theatre(viewer, icon, () => {
  if (tourIndex >= 0) stepShow(1)
})
const guidePoster = (z, mode) =>
  mode ? macroPosters['./macro-posters/' + z + '.webp'] || shots['./scenes/' + z + '.webp'] : photo(z)
guide = exploration(icon, (z, mode) => select(z === 119 ? 26 : z, false, mode, z === 119), guidePoster)
if (viewer) {
  bindDeposits(viewer, (z) => select(z, false, false))
  openRotunda = installShowcase({ viewer, player, icon, select, poster: guidePoster })
}
$('#trail-open').onclick = () => {
  if (viewer?.playing) player.play()
  guide.open()
}
route()
setBoard(false)
$('#museum-loading')?.remove()
