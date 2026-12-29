import * as T from 'three'
import { gallery, bindGallery } from './moments.js'
import { interfaceScene, metals } from './metal.js'
import { s } from '../experiments/energy.js'
import './reaction.css'

const hz = 30,
  cap = hz * 90
const clamp = T.MathUtils.clamp
function preset() {
  return Array.from({ length: 435 }, (_, k) =>
    Math.round(500 * s(k, 1, 34) - 500 * s(k, 147, 173) + 1000 * s(k, 195, 225) - 1000 * s(k, 391, 428)),
  )
}
export function reaction(env) {
  const { stage, deck, lower, bench, state: r, show, icon, panel, tr: t } = env
  const id = r.id,
    copper = id === 119
  const names = {
    119: t('铁片上的铜', 'Copper on iron'),
    47: t('生长的银树', 'Silver tree'),
    50: t('金属锡刺猬', 'Tin crystals'),
  }
  const { donor, acceptor, n, z } = metals[id]
  const acceptIon = acceptor + (n === 2 ? '⁺' : '²⁺')
  const { v, c, model, draw } = bench.load(id)
  const picture = interfaceScene(env, id)
  r.water ??= true
  r.index ??= 0
  r.sites ??= [-0.785, -0.084]
  r.rate ??= 1
  r.dip ??= r.track
    ? { at: r.track.frame, samples: r.track.samples.slice(), manual: true }
    : { samples: preset(), at: 94, manual: r.id !== 119 || r.phase == null }
  const d = r.dip
  const manual = copper && d.manual
  const events = (r.events ??= {})
  const initial = typeof r.phase === 'number' && !r.initialized
  r.initialized = true
  let at = manual ? d.at : (events[id] ?? (initial ? Math.round(300 * r.phase) : 140))
  let playing = false,
    live = false,
    elapsed = 0,
    dirty = true,
    frame = -1,
    drag
  let target = manual ? (d.samples[at - 1] ?? 0) : 0
  if (r.pose && !r.poseUsed) {
    v.restorePose(r.pose)
    r.poseUsed = true
  } else if (r.poses?.[id]) v.restorePose(r.poses[id])
  if (copper && !manual) model.handle.depth = r.depth ?? 1
  const $ = (q) => panel.querySelector(q)
  const footprint = (i) => String.fromCharCode(65 + i)
  const spec = () => (n === 2 ? '2Ag⁺' : ' ' + acceptIon)
  const status = t('电子收支示意', 'Net electron balance')
  const btn = (name, label) => '<button data-rx="' + name + '">' + label + '</button>'
  const formula = donor + ' + ' + spec() + ' → ' + donor + '²⁺ + ' + (n === 2 ? '2' : '') + acceptor
  panel.innerHTML = `${gallery(id, t)}<div class="mw-kicker">${t('金属置换', 'DISPLACEMENT')}</div>
    <h3>${t('谁得到了电子？', 'Who gains electrons?')}</h3>
    <div class="mw-row rx-select">${[119, 47, 50].map((i) => '<button data-rx-id="' + i + '" aria-pressed="' + (i === id) + '">' + metals[i].donor + ' / ' + metals[i].acceptor + '</button>').join('')}</div>
    ${
      copper
        ? `<div class="mw-group rx-probes">
    <div class="mw-split"><b>${t('铁片取样', 'Surface probes')}</b><small>${t('局部沉积进度', 'Local progress')}</small></div>
    <div class="mw-row">${[0, 1].map((i) => '<button data-rx-site="' + i + '"><b>' + footprint(i) + '</b><span></span><strong></strong></button>').join('')}</div>
    <label class="mw-split"><span>${t('取样位置', 'Position')}</span><input type="range" id="rx-loc" min="-965" max="299" step="1" value="${r.sites[r.index] * 1000}"></label>
    ${
      manual
        ? `<label class="mw-split"><span>${t('浸入深度', 'Dip depth')}</span><input type="range" id="rx-depth" min="0" max="1000" value="${target}"></label>
    <div class="mw-row">${btn('up', t('提起', 'Lift'))}${btn('half', t('半浸', 'Half'))}${btn('down', t('深浸', 'Lower'))}</div>
    <div class="mw-row rx-options">${btn('save', t('留存轨迹', 'Snapshot'))}${btn('load', t('恢复', 'Restore'))}${btn('fresh', t('新轨迹', 'New run'))}</div>`
        : btn('manual', t('自己操作浸镀', 'Try manual dipping'))
    }
    ${r.track ? btn('apply', t('采用这条轨迹并返回', 'Apply track and return')) : ''}
    <p class="rx-story"></p></div>`
        : ''
    }
    <div class="mw-group rx-equations">
      <div class="mw-split"><b>${status}</b><small>1 ∶ ${n}</small></div>
      <div><span>${t('氧化', 'Loss')}</span> ${donor} → ${donor}²⁺ + <em>2e⁻</em></div>
      <div><span>${t('还原', 'Gain')}</span> ${spec()} + <em>2e⁻</em> → ${n === 2 ? '2' : ''}${acceptor}</div>
      <output>${formula}</output>
      <p>${
        id === 119
          ? t('铁进入溶液，铜离子在金属表面还原。', 'Iron dissolves. Copper ions are reduced on the metal.')
          : id === 47
            ? t(
                '这一次铜失去电子。每溶出 1 个 Cu²⁺，对应 2 个银离子还原。',
                'Copper now gives up electrons. Two silver ions are reduced per copper ion released.',
              )
            : t(
                '锌交出 2 个电子，恰好对应 1 个二价锡离子。',
                'One zinc atom supplies two electrons for one tin(II) ion.',
              )
      }</p>
      ${btn('step', t('慢看一次电子转移', 'Inspect one exchange'))}
      <div class="mw-row rx-filters">${btn('water', t('水分子', 'Water'))}${btn('donor', donor + '²⁺ ↗')}${btn('atom', acceptIon + ' ↗')}</div>
      </div>
      <details class="rx-test" ${copper ? '' : 'open'}>
        <summary>${t('挑战 · 配平这一幕', 'Balance this reaction')}</summary>
        <p>${t('每溶出一个 ' + donor + '²⁺，需要几个 ' + acceptIon + ' 接受电子？', 'How many ' + acceptIon + ' ions balance one ' + donor + '²⁺ released?')}</p>
        <div class="mw-row">${[1, 2, 3].map((i) => btn('guess' + i, i + ' × ' + acceptIon)).join('')}</div>
        <output aria-live="polite"></output>
      </details>
      <details class="rx-more"><summary>${t('模型与依据', 'About the model')}</summary>
      <p>${t('界面展示一个配平单元。亮带只表示金属内的净电子传递方向。省略旁观离子与大部分溶剂。色彩、间距和节奏为示意，局部进度不代表膜厚或粒子数。', 'One balanced unit. Light indicates net electron transport inside the conductor. Spectator ions and most water are omitted. Colors, spacing and timing are schematic. Progress is neither thickness nor a particle count.')}</p>
      <a target="_blank" rel="noopener" href="${id === 119 ? 'https://www.sciencedirect.com/science/article/abs/pii/S0304386X04001835' : id === 47 ? 'https://chem.washington.edu/lecture-demos/replacement-reaction-silver-copper' : 'https://github.com/Liuwei1125/element-museum/blob/v13.3.5/docs/study-refs.json'}">${t('查阅来源', 'Reference')} ↗</a></details>`
  bindGallery(panel, id, show)
  c.setAttribute('aria-label', names[id])
  const legend = (into, n, name) => {
    const el = document.createElement('div')
    el.className = 'mw-legend'
    el.innerHTML = n + '<b>' + name + '</b>'
    into.append(el)
    return el
  }
  legend(deck, '× 01　/　' + t('宏观', 'EXHIBIT'), names[id])
  const label = legend(stage, t('界面　/　教学示意', 'INTERFACE　/　MODEL'), '')
  const actor = document.createElement('div')
  actor.className = 'mw-hint'
  actor.textContent = t('拖动旋转 · 双击复位', 'Drag to orbit · Double-click to reset')
  stage.append(actor)
  const tip = document.createElement('div')
  tip.className = 'mw-hint'
  tip.textContent = manual
    ? t('轻点取样 · 拖动铁片或 A / B', 'Tap to probe · Drag strip or A / B')
    : t('拖动旋转 · 滚轮缩放', 'Drag to orbit · Scroll to zoom')
  deck.append(tip)
  const pins = copper
    ? [0, 1].map((i) => {
        const el = document.createElement('button')
        el.className = 'rx-pin'
        el.textContent = footprint(i)
        el.setAttribute('aria-label', t('取样位置 ', 'Probe ') + footprint(i))
        el.onclick = () => choose(i)
        deck.append(el)
        return el
      })
    : []
  const length = () => (manual ? d.samples.length : 300)
  const range = () =>
    live ? Math.min(cap, Math.max(300, Math.ceil(length() / 150) * 150)) : Math.max(1, length())
  lower.innerHTML = `<div class="mw-split rx-readout"><b></b><output></output></div>
    <div class="rx-transport">${btn('play', '')}${btn('reset', icon('RotateCcw'))}<input type="range" data-rx="time" step="1" min="0" aria-label="${t('操作回放', 'Playback')}">${btn('speed', r.rate + '×')}</div>`
  const get = (k) =>
    panel.querySelector('[data-rx="' + k + '"]') || lower.querySelector('[data-rx="' + k + '"]')
  const sites = panel.querySelectorAll('[data-rx-site]')
  const clock = get('time')
  const sub = lower.querySelector('.rx-readout b')
  const output = lower.querySelector('output')
  const aTime = () => (manual ? (d.samples[at - 1] ?? 0) : 0)
  const bar = copper ? model.handle.object.parent : null
  const say = () =>
    manual && at === cap
      ? t('轨迹已满，请新建', 'Limit reached. Start a new run.')
      : live
        ? t('正在记录', 'Recording')
        : t('模拟时间', 'Model time')
  function saveIndex() {
    if (manual) d.at = at
    else events[id] = at
  }
  const resume = () => manual && at === length() && at < cap && d.resumeDepth != null
  function transport() {
    get('play').innerHTML = icon(playing ? 'Pause' : 'Play')
    const action = playing
      ? t('暂停', 'Pause')
      : resume()
        ? t('继续记录', 'Resume recording')
        : at && at >= length()
          ? t('重播', 'Replay')
          : t('播放', 'Play')
    get('play').title = action
    get('play').setAttribute('aria-label', action)
    get('reset').setAttribute('aria-label', t('回到开头', 'Rewind'))
    get('play').setAttribute('aria-pressed', playing)
    get('speed').textContent = r.rate + '×'
    get('water').setAttribute('aria-pressed', r.water)
    if (manual) {
      get('load').disabled = !d.saved
      get('save').disabled = !d.samples.length
    }
    dirty = true
  }
  function pause() {
    if (live && at < cap) d.resumeDepth = target
    playing = false
    live = false
    elapsed = 0
    transport()
  }
  function start() {
    if (resume()) return record(d.resumeDepth)
    if (!length() && manual) return record(500)
    if (at >= length()) at = 0
    playing = true
    live = false
    transport()
  }
  function record(next) {
    if (at >= cap) return
    if (!live && at < length()) {
      d.saved = { samples: d.samples.slice(), at }
      d.samples = d.samples.slice(0, at)
    }
    d.edited = true
    target = clamp(Math.round(next), 0, 1000)
    live = playing = true
    transport()
  }
  function seek(f) {
    pause()
    d.resumeDepth = null
    at = clamp(f, 0, length())
    transport()
    saveIndex()
    dirty = true
  }
  function choose(i) {
    r.index = i
    $('#rx-loc').value = r.sites[i] * 1000
    dirty = true
  }
  if (get('apply'))
    get('apply').onclick = () => {
      pause()
      r.apply = true
      d.edited = true
      env.close()
    }
  get('play').onclick = () => (playing ? pause() : start())
  v.onPlay = get('play').onclick
  get('reset').onclick = () => seek(0)
  get('speed').onclick = () => {
    r.rate = r.rate === 1 ? 0.5 : r.rate === 0.5 ? 0.25 : 1
    transport()
  }
  clock.oninput = () => seek(+clock.value)
  for (const i of [1, 2, 3])
    get('guess' + i).onclick = () => {
      const need = (i * 2) / n
      const right = need === 2
      const out = $('.rx-test output')
      for (const j of [1, 2, 3]) get('guess' + j).setAttribute('aria-pressed', i === j)
      out.classList.toggle('balanced', right)
      out.textContent =
        t('给出 2e⁻，需要 ' + need + 'e⁻。', '2e⁻ supplied, ' + need + 'e⁻ required. ') +
        (right
          ? t('收支平衡。', 'Balanced.')
          : need < 2
            ? t('还多出 1 个电子。', 'One electron left.')
            : t('还缺 ' + (need - 2) + ' 个电子。', 'Short by ' + (need - 2) + ' electron(s).'))
    }
  get('water').onclick = () => {
    r.water = !r.water
    transport()
  }
  get('donor').onclick = () =>
    show('atom', { z: { Fe: 26, Cu: 29, Zn: 30 }[donor], q: 2, mass: { Fe: 56, Cu: 63, Zn: 64 }[donor] })
  get('atom').onclick = () => show('atom', { z, mass: { 29: 63, 47: 107, 50: 120 }[z], q: 2 / n })
  get('step').onclick = () => {
    if (manual) {
      if (d.samples.length) d.saved = { samples: d.samples.slice(), at }
      d.samples = Array.from({ length: 254 }, (_, i) => Math.round(1000 * s(i, 0, 28)))
      d.edited = true
      frame = -1
    }
    seek(0)
    r.rate = 0.5
    start()
  }
  for (const b of panel.querySelectorAll('[data-rx-id]'))
    b.onclick = () => {
      if (+b.dataset.rxId !== id) show('reaction', { id: +b.dataset.rxId })
    }
  if (copper) {
    sites.forEach((el, i) => (el.onclick = () => choose(i)))
    $('#rx-loc').oninput = (e) => {
      r.sites[r.index] = +e.target.value / 1000
      dirty = true
    }
    if (manual) {
      $('#rx-depth').oninput = (e) => record(+e.target.value)
      for (const [key, p] of [
        ['up', 0],
        ['half', 500],
        ['down', 1000],
      ])
        get(key).onclick = () => record(p)
      get('save').onclick = () => {
        pause()
        d.saved = { samples: d.samples.slice(), at }
        transport()
      }
      get('load').onclick = () => {
        if (!d.saved) return
        const old = d.saved
        d.samples = old.samples.slice()
        frame = -1
        d.edited = true
        seek(old.at)
      }
      get('fresh').onclick = () => {
        if (d.samples.length) d.saved = { samples: d.samples.slice(), at }
        d.samples = []
        frame = -1
        d.edited = true
        seek(0)
      }
    } else
      get('manual').onclick = () => {
        d.manual = true
        show('reaction')
      }
    const pos = (y) => {
      const p = bar.localToWorld(new T.Vector3(0, y, 0.039)).project(v.camera)
      return new T.Vector2((1 + p.x) * 0.5 * c.clientWidth, (1 - p.y) * 0.5 * c.clientHeight)
    }
    const toLocal = (e) => {
      const box = c.getBoundingClientRect()
      const a = pos(-1),
        b = pos(1).sub(a),
        v = new T.Vector2(e.clientX - box.left, e.clientY - box.top).sub(a)
      const h = clamp(v.dot(b) / Math.max(1, b.lengthSq()), 0, 1)
      return { y: 2 * h - 1, distance: v.distanceTo(b.multiplyScalar(h)) }
    }
    const bind = (el, i) => {
      el.addEventListener(
        'pointerdown',
        (e) => {
          if (!e.isPrimary || e.button !== 0 || drag) return
          if (i === undefined && (!manual || toLocal(e).distance > 23)) return
          e.stopImmediatePropagation()
          el.setPointerCapture(e.pointerId)
          if (i !== undefined) choose(i)
          drag = {
            x: e.clientX,
            y: e.clientY,
            id: e.pointerId,
            depth: aTime(),
            loc: r.sites[i],
            scale: pos(-1).distanceTo(pos(1)),
          }
        },
        true,
      )
      el.addEventListener(
        'pointermove',
        (e) => {
          if (!drag || e.pointerId !== drag.id) return
          e.stopImmediatePropagation()
          if (i === undefined) {
            if (!drag.moving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return
            drag.moving = true
            record(drag.depth + ((e.clientY - drag.y) * 1460) / Math.max(60, drag.scale))
          } else {
            const y = drag.loc + toLocal(e).y - toLocal({ clientX: drag.x, clientY: drag.y }).y
            r.sites[i] = clamp(y, -0.965, 0.299)
            choose(i)
          }
        },
        true,
      )
      el.addEventListener('lostpointercapture', () => {
        drag = null
      })
      el.addEventListener(
        'pointerup',
        (e) => {
          if (drag && drag.id === e.pointerId && !drag.moving && i === undefined) {
            r.sites[r.index] = clamp(toLocal(e).y, -0.965, 0.299)
            choose(r.index)
          }
          drag = null
        },
        true,
      )
      el.addEventListener(
        'pointercancel',
        () => {
          drag = null
        },
        true,
      )
    }
    bind(c)
    pins.forEach(bind)
    v.moveProbes = () => {
      pins.forEach((el, i) => {
        const p = pos(r.sites[i])
        el.style.left = p.x + 'px'
        el.style.top = p.y + 'px'
        el.setAttribute('aria-pressed', i === r.index)
      })
    }
  }
  transport()
  let progress = 0,
    immersed = false
  function refresh() {
    if (manual) {
      if (frame < 0 || frame > at || frame + 8 < at) model.seekDip(d.samples, at)
      else for (let k = frame; k < at; k++) model.dip(d.samples[k] / 1000)
      model.phase = 0.23 + 0.56 * model.dipStats().coverage
      if (!live) target = aTime()
      $('#rx-depth').value = target
    } else model.seek(at / 300)
    frame = at
    saveIndex()
    if (manual) get('save').disabled = !d.samples.length
    if (copper) {
      const probes = r.sites.map((h) => model.probe(h))
      for (const [i, p] of probes.entries()) {
        sites[i].querySelector('span').textContent = p.submerged
          ? t('浸入', 'In')
          : p.wet > 0
            ? t('湿润', 'Wet')
            : t('离液', 'Out')
        sites[i].querySelector('strong').textContent = Math.round(p.progress * 100) + '%'
        sites[i].setAttribute('aria-pressed', r.index === i)
      }
      progress = probes[r.index].progress
      immersed = probes[r.index].submerged
      $('.rx-story').textContent = manual
        ? t(
            '改动深度将从此处接手，自动保留分支前轨迹。',
            'Change depth to branch here. The previous run is kept.',
          )
        : t(
            '当前为剧场回放。选择自由浸镀比较两段接触史。',
            'Theatre replay. Try manual dipping for local histories.',
          )
    } else {
      const begin = id === 47 ? 0.169 : 0.019
      progress = s(at / 300, begin, 0.91)
      immersed = at / 300 >= begin
    }
    const story = !immersed
      ? progress > 0
        ? t('已离液 · 进度保留', 'Lifted · progress saved')
        : t('等待接触', 'Before contact')
      : progress < 0.29
        ? t('接触界面', 'At the interface')
        : progress < 0.58
          ? t('电子转移', 'Electron transfer')
          : t('金属析出', 'Metal deposited')
    label.querySelector('b').textContent = (copper ? footprint(r.index) + ' · ' : '') + story
    sub.textContent = !playing && resume() ? t('已暂停 · 可继续记录', 'Paused · resume recording') : say()
    output.textContent = (at / hz).toFixed(2) + ' s  /  ' + (length() / hz).toFixed(1) + ' s'
    clock.max = range()
    clock.value = at
    panel.dataset.frame = at
    panel.dataset.progress = progress.toFixed(4)
    panel.dataset.inLiquid = immersed
  }
  return {
    frame(dt, w, h) {
      if (playing) {
        elapsed += dt * hz * r.rate
        while (elapsed >= 1 && playing) {
          elapsed--
          if (live) d.samples.push(aTime() + clamp(target - aTime(), -61, 61))
          at++
          if (at >= (live ? cap : length())) pause()
        }
      }
      const change = dirty || at !== frame
      if (change) refresh()
      if (draw(change)) v.moveProbes?.()
      picture.draw(w, h, progress, immersed, r.water, at / hz)
      dirty = false
    },
    dispose() {
      // A remounted transport starts with a fresh HTML range. Its previous
      // data-frame must not survive until the first animation frame.
      delete panel.dataset.frame
      delete panel.dataset.progress
      delete panel.dataset.inLiquid
      saveIndex()
      ;(r.poses ??= {})[id] = v.capturePose()
      picture.dispose()
    },
  }
}
