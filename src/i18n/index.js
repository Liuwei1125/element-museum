import englishExperiments from './experiments.en.json'
import englishSpecimens from './specimens.en.json'
import englishDossiers from './dossiers.en.json'
import { experiments } from '../experiments/index.js'

const root = document.documentElement
export let english = root.lang === 'en'
export const tr = (zh, en) => (english ? en : zh)
export const nameOf = (e) => tr(e.name, e.english)
export const exhibit = (z) => englishSpecimens[z - 1]
export const experimentEn = (z) => englishExperiments[z - 1]
export const demo = (z) => tr(experiments[z], experimentEn(z))
export function dossier(z, labels) {
  if (!english) return labels[z]
  const [history, chemistry, usage, fact] = englishDossiers[z - 1]
  return { history, chemistry, usage, fact }
}

const categories = {
  碱金属: 'Alkali metals',
  碱土金属: 'Alkaline earths',
  过渡金属: 'Transition metals',
  其他金属: 'Post-transition metals',
  类金属: 'Metalloids',
  其他非金属: 'Other nonmetals',
  卤素: 'Halogens',
  稀有气体: 'Noble gases',
  镧系: 'Lanthanides',
  锕系: 'Actinides',
}
export const family = (c) => tr(c === '其他金属' ? '后过渡金属' : c, categories[c])
export const phase = (e) =>
  tr(
    e.phase,
    { 固态: 'Solid', '固态（预测）': 'Solid (predicted)', 液态: 'Liquid', 气态: 'Gas', 未知: 'Unknown' }[
      e.phase
    ] || 'Unknown',
  )
export const oxidation = (e) =>
  e.oxidation === '未知'
    ? tr('未定', 'Unknown')
    : tr(e.oxidation, e.oxidation.replaceAll('、', ', ').replaceAll('（预测）', ' (predicted)'))
export const modelHelp = (title) =>
  title + tr('。拖动旋转，滚轮缩放，双击复位', '. Drag to rotate, scroll to zoom and double-click to reset.')

// Only mark static control labels. Keep the DOM nodes holding gesture handlers,
// sliders and canvases intact when a visitor changes language.
const originals = new WeakMap()
export function translateControls(container) {
  for (const node of container.querySelectorAll('[data-en]')) {
    let targets = originals.get(node)
    if (!targets) {
      targets = []
      const label = Array.from(node.childNodes).find(
        (n) => n.nodeType === Node.TEXT_NODE && /\p{L}/u.test(n.data),
      )
      if (label) targets.push([label, label.data])
      for (const key of ['aria-label', 'title', 'placeholder', 'alt']) {
        const attr = node.getAttributeNode(key)
        if (attr) targets.push([attr, attr.value])
      }
      originals.set(node, targets)
    }
    for (const [target, zh] of targets) target.nodeValue = tr(zh, node.dataset.en)
  }
}
function remember(key, value) {
  try {
    localStorage.setItem('element-museum-' + key, value)
  } catch {
    /* in-memory preferences still work */
  }
}
export function preferences(icon, refresh) {
  const theme = document.querySelector('#theme')
  const language = document.querySelector('#language')
  const meta = document.querySelector('meta[name=theme-color]')
  function labels() {
    const light = root.dataset.theme === 'light'
    meta.content = light ? '#f5f7fc' : '#080b10'
    theme.innerHTML = icon(light ? 'Moon' : 'Sun')
    theme.title = light
      ? tr('切换到深色主题', 'Switch to dark mode')
      : tr('切换到浅色主题', 'Switch to light mode')
    theme.setAttribute('aria-label', theme.title)
    language.innerHTML = icon('Languages') + '<b>' + tr('EN', '中') + '</b>'
    language.title = tr('切换到英文 · English', 'Switch to Chinese · 中文')
    language.setAttribute('aria-label', language.title)
  }
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'
    remember('theme', root.dataset.theme)
    labels()
  }
  language.onclick = () => {
    english = !english
    root.lang = english ? 'en' : 'zh-CN'
    remember('lang', root.lang)
    if (location.protocol !== 'file:') {
      const page = new URL(location.href)
      page.searchParams.set('lang', english ? 'en' : 'zh')
      history.replaceState(history.state, '', page)
    }
    labels()
    translateControls(document)
    refresh()
  }
  labels()
  translateControls(document)
}
