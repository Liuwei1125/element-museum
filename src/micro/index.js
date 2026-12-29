import * as T from 'three'
import { tr, english } from '../i18n/index.js'
import { elements } from '../data/elements.ts'
import { spectra } from './spectra.js'
import { protons } from './protons.js'
import { cloud } from './cloud.js'
import { atom } from './atom.js'
import {
  choices,
  linked,
  extended,
  lightLabs,
  crystals,
  transport,
  charge,
  thermal,
  induction,
} from './moments.js'
import { induction157 } from './induction157.js'
import { thermal156 } from './thermal156.js'
import { charge155 } from './charge155.js'
import { transport154 } from './transport154.js'
import { crystal153 } from './crystal153.js'
import { linkedScene } from './linked.js'
import { reaction } from './reaction.js'
import { makeBench } from './bench.js'
import './world.css'

const chapters = {
  atom: [atom, 'Fingerprint', '原子结构', 'Atom'],
  cloud: [cloud, 'Scan', '电子云', 'Cloud'],
  protons: [protons, 'Waypoints', '质子接力', 'Protons'],
  reaction: [reaction, 'FlaskConical', '实验联动', 'Lab link'],
  spectra: [spectra, 'Activity', '发射光谱', 'Spectra'],
}

export function openWorld({
  viewer,
  icon,
  z,
  tab,
  demo,
  track,
  phase,
  previous,
  storeTrack,
  pose,
  depth,
  returnToLab,
  throwPose,
  labOptions,
  gas,
}) {
  if (document.getElementById('micro-world')) return
  const win = document.createElement('dialog')
  win.id = 'micro-world'
  const opener = document.activeElement
  const lastHold = viewer.holdFrame

  const make = (className, tag = 'div') => Object.assign(document.createElement(tag), { className })
  const head = make('mw-bar'),
    body = make('mw-body'),
    display = make('mw-display')
  const stage = make('mw-stage'),
    canvas = make('mw-canvas', 'canvas'),
    panel = make('mw-panel', 'section')
  const topics = make('mw-topics')
  const tools = make('mw-tools')
  const mark = make('mw-mark')
  const deck = make('mw-deck')
  const lower = make('mw-lower')
  const wide = make('mw-wide')
  head.append(mark, topics, tools)
  display.append(wide, lower)
  wide.append(deck, stage)
  body.append(display, panel)
  win.append(head, body)
  document.body.append(win)
  const relevantLab = choices.includes(demo)
  const memo = {
    reaction: {
      id: relevantLab ? demo : 119,
      track,
      throwPose,
      sourceId: demo,
      sourcePhase: phase,
      sourcePose: pose,
      labOptions,
      phase:
        relevantLab &&
        !linked.includes(demo) &&
        !extended.includes(demo) &&
        !lightLabs[demo] &&
        !crystals.includes(demo) &&
        !transport.includes(demo) &&
        !charge.includes(demo) &&
        !thermal.includes(demo) &&
        !induction.includes(demo)
          ? phase
          : undefined,
      pose:
        relevantLab &&
        !linked.includes(demo) &&
        !extended.includes(demo) &&
        !lightLabs[demo] &&
        !crystals.includes(demo) &&
        !transport.includes(demo) &&
        !charge.includes(demo) &&
        !thermal.includes(demo) &&
        !induction.includes(demo)
          ? pose
          : undefined,
      depth,
    },
    atom: { z: demo === 119 ? 29 : z, ...(demo === 98 ? { mass: 252 } : {}) },
    spectra: {
      gas: gas || lightLabs[demo] || (z === 10 ? 'ne' : 'h'),
      off: !demo && [1, 10].includes(z) && !!viewer.target,
    },
  }
  const originalHash = previous ?? location.hash
  let renderer
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
  } catch (err) {
    win.remove()
    const status = document.querySelector('#status')
    status.textContent = tr(
      '无法打开 3D 视图，请关闭其他占用显卡的标签页后重试。',
      'Could not open a 3D context. Close other graphics tabs and try again.',
    )
    status.classList.add('on')
    setTimeout(() => status.classList.remove('on'), 5000)
    console.error(err)
    return
  }
  viewer.holdFrame = true
  const bench = makeBench(deck)
  let slot,
    frame,
    active,
    ended = false,
    lastTimestamp = 0
  const updateHash = () => {
    if (track) return
    const value =
      active === 'atom'
        ? elements[memo.atom.z - 1]?.symbol
        : active === 'reaction'
          ? memo.reaction.id
          : active === 'spectra'
            ? memo.spectra.gas
            : ''
    const hash = '#micro/' + active + (value ? '/' + value : '')
    if (location.hash !== hash)
      try {
        history.replaceState(history.state, '', hash)
      } catch {}
  }
  function header() {
    win.setAttribute('aria-label', tr('微观世界', 'Atomic world'))
    mark.innerHTML =
      '<img alt=""><div><b>' + tr('微观世界', 'Atomic World') + '</b><small>ELEMENT MUSEUM</small></div>'
    // Use the already resolved / inlined museum mark in the single-file build.
    mark.firstChild.src = document.querySelector('.brand img').src
    topics.setAttribute('role', 'group')
    topics.setAttribute('aria-label', tr('观察主题', 'Exhibits'))
    topics.innerHTML = Object.entries(chapters)
      .map(
        ([key, [, glyph, cn, en]]) =>
          '<button data-mw="' +
          key +
          '" aria-pressed="' +
          (key === active) +
          '">' +
          icon(glyph) +
          tr(cn, en) +
          '</button>',
      )
      .join('')
    tools.innerHTML =
      '<button class="mw-theme" aria-label="' +
      document.querySelector('#theme').title +
      '">' +
      document.querySelector('#theme').innerHTML +
      '</button>' +
      (track
        ? ''
        : '<button class="mw-lang" aria-label="' +
          tr('切换到英文', 'Switch to Chinese') +
          '">' +
          (english ? '中' : 'EN') +
          '</button>') +
      '<button class="mw-close" aria-label="' +
      tr('返回展厅', 'Back to gallery') +
      '">' +
      icon('X') +
      '</button>'
    tools.querySelector('.mw-close').onclick = () => close()
    tools.querySelector('.mw-theme').onclick = () => {
      document.querySelector('#theme').click()
      header()
    }
    const lang = tools.querySelector('.mw-lang')
    if (lang)
      lang.onclick = () => {
        document.querySelector('#language').click()
        show(active)
      }
    topics.onclick = (e) => {
      const key = e.target.closest('[data-mw]')?.dataset.mw
      if (key && key !== active) show(key)
    }
  }
  let width = 0,
    height = 0
  function size() {
    const w = stage.clientWidth,
      h = stage.clientHeight
    if (!w || !h || (w === width && h === height)) return
    width = w
    height = h
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1, 1740 / Math.max(w, h)))
    renderer.setSize(w, h, false)
  }
  function animate(now) {
    if (ended) return
    const dt = lastTimestamp ? Math.min(0.085, (now - lastTimestamp) / 1000) : 0
    lastTimestamp = now
    if (!document.hidden) {
      size()
      if (width && height) slot?.frame(dt, width, height)
    }
    frame = requestAnimationFrame(animate)
  }
  function show(key, patch) {
    if (ended) return
    if (!chapters[key]) key = Object.keys(chapters)[0]
    const keep = active === key && !patch?.id ? panel.scrollTop : 0
    slot?.dispose()
    slot = null
    bench.detach()
    active = key
    // A link to a specific atom starts a fresh inspection. A tab switch keeps the prior selection.
    if (key === 'atom' && patch?.z) memo.atom = { turn: memo.atom.turn }
    Object.assign((memo[key] ??= {}), patch)
    const link =
      key === 'reaction' && (linked.includes(memo.reaction.id) || extended.includes(memo.reaction.id))
    const phaseLab = key === 'reaction' && crystals.includes(memo.reaction.id)
    const flow = key === 'reaction' && transport.includes(memo.reaction.id)
    win.classList.toggle('mt154', flow)
    const electric = key === 'reaction' && charge.includes(memo.reaction.id)
    const magnetic = key === 'reaction' && induction.includes(memo.reaction.id)
    win.classList.toggle('im157', magnetic)
    const heat = key === 'reaction' && thermal.includes(memo.reaction.id)
    win.classList.toggle('mc155', electric || heat || magnetic)
    win.classList.toggle('tm156', heat || magnetic)
    win.classList.toggle('mc153', phaseLab || flow || electric || heat || magnetic)
    const lightKey = key === 'reaction' ? lightLabs[memo.reaction.id] : null
    win.classList.toggle('ml152', !!lightKey || key === 'spectra')
    win.dataset.screen = key
    win.classList.toggle('mx-linked', link || phaseLab || flow || electric || heat || magnetic)
    win.classList.toggle('mx-lab', key === 'reaction')
    const split = key === 'reaction' || key === 'spectra'
    deck.hidden = lower.hidden = !split
    stage.replaceChildren(canvas)
    panel.replaceChildren()
    lower.replaceChildren()
    canvas.className = 'mw-canvas'
    canvas.style.cssText = ''
    canvas.hidden = false
    canvas.setAttribute('aria-label', tr(chapters[key][2], chapters[key][3]))
    renderer.resetState()
    renderer.toneMapping = T.NoToneMapping
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.setClearColor(0, 0)
    renderer.clear()
    header()
    width = height = 0
    size()
    try {
      const factory = magnetic
        ? induction157
        : heat
          ? thermal156
          : electric
            ? charge155
            : flow
              ? transport154
              : phaseLab
                ? crystal153
                : lightKey
                  ? spectra
                  : link
                    ? linkedScene
                    : chapters[key][0]
      slot = factory({
        stage,
        panel,
        tr,
        renderer,
        canvas,
        state: memo[key],
        spectral: memo.spectra,
        labState: memo.reaction,
        lightKey,
        z,
        deck,
        lower,
        bench,
        show,
        icon,
        updateHash,
        returnToLab: track ? null : returnToLab,
        close,
      })
    } catch (e) {
      close()
      throw e
    }
    panel.scrollTop = keep
    lastTimestamp = 0
    updateHash()
    if (!viewer.reduced)
      display.animate(
        [
          { opacity: 0.32, filter: 'blur(4px)' },
          { opacity: 1, filter: 'blur(0)' },
        ],
        { duration: 340 },
      )
  }
  function close(navigating = false) {
    if (ended) return
    ended = true
    cancelAnimationFrame(frame)
    slot?.dispose()
    bench.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    if (win.open) win.close()
    win.remove()
    viewer.holdFrame = lastHold
    viewer.dirty = true
    if (!navigating && !track && location.hash.startsWith('#micro/'))
      try {
        history.replaceState(history.state, '', originalHash || location.pathname + location.search)
      } catch {}
    if (!navigating) {
      if (storeTrack && memo.reaction.apply) storeTrack(memo.reaction)
      opener?.focus({ preventScroll: true })
    }
  }
  win.leave = () => close(true)
  win.onclose = () => close()
  win.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  win.addEventListener('click', (e) => e.stopPropagation())
  win.addEventListener('change', updateHash)
  win.showModal()
  show(tab)
  tools.querySelector('.mw-close').focus({ preventScroll: true })
  frame = requestAnimationFrame(animate)
}
