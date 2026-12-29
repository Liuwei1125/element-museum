import { indexH, indexO, protonPose } from './protons-model.js'
import { protonScene } from './protons-scene.js'
import './protons.css'

const minmax = (value, min, max) => Math.max(min, Math.min(max, value))
const marker = (text, kind) => `<div class="pr-pin pr-${kind}"><i></i><span>${text}</span></div>`
const text = (node, value) => {
  if (node.textContent !== value) node.textContent = value
}
const move = (node, x, y) => {
  node.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)'
}
const seconds = 2.9

// A pedagogical sequence. The moving anchor represents a local formal
// charge assignment and is never counted as an extra particle.
export function protons({ stage, panel, tr, renderer, canvas, state }) {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  state.t ??= 0
  state.layer ??= 'both'
  state.speed ??= 1
  state.selected ??= 0
  state.playing ??= false
  const space = protonScene(canvas, state)
  const hud = document.createElement('div')
  hud.className = 'pr-hud'
  const hint = tr(
    '沿虚线拖动氢核接力 · 轻点追踪 · 拖动空白处旋转',
    'Drag H along a dashed bond · Tap to track · Drag space to orbit',
  )
  const keyH = tr('氢核', 'Nucleus')
  const keyQ = tr('过量正电荷', 'Excess charge')
  const labels = [tr('同时追踪', 'Compare'), tr('只看氢核', 'Nucleus'), tr('只看电荷', 'Charge')]
  const modes = ['both', 'nucleus', 'charge']
  const names = [tr('起点', 'Start'), tr('第一步', 'Step 1'), tr('第二步', 'Step 2'), tr('第三步', 'Step 3')]

  hud.innerHTML = `
    <div class="mw-legend">${tr('氢键网络　/　教学模型', 'HYDROGEN BONDS　/　MODEL')}<b>4 O　·　9 H　·　+1</b></div>
    <button class="pr-reset">${tr('复位视角', 'Reset view')}</button>
    <div class="pr-markers" aria-hidden="true">
      ${indexO.map((v) => '<div class="pr-o"><span>' + v + '</span></div>').join('')}
      ${marker('', 'mint')}${marker('+ ' + keyQ, 'gold')}
    </div>
    <div class="mw-hint">${hint}</div>`
  stage.append(hud)
  const hTag = hud.querySelector('.pr-mint')
  const qTag = hud.querySelector('.pr-gold')
  const oTags = [...hud.querySelectorAll('.pr-o')]
  hud.querySelector('.pr-reset').onclick = space.reset
  canvas.setAttribute(
    'aria-label',
    tr('四个氧和九个氢组成的质子传递模型。', 'Proton relay among four oxygens and nine hydrogens. ') + hint,
  )
  const historyStrip =
    '<div class="pr-history" aria-hidden="true"><div></div><i></i>' +
    indexO.map((label, i) => '<span style="left:' + (i * 100) / 3 + '%">' + label + '</span>').join('') +
    '</div>'
  const buttons = (labels, key) => labels.map((s, i) => `<button data-pr-${key}="${i}">${s}</button>`).join('')
  panel.innerHTML = `
    <div class="pr-controls">
      <div class="mw-kicker">GROTTHUSS　/　H⁺ (aq)</div>
      <h3>${tr('谁走得更远？', 'Which travels farther?')}</h3>
      <p class="pr-story" aria-live="polite"></p>
      <div class="pr-navigation">
        <div class="pr-row">
          <button data-pr="back">${tr('上一步', 'Back')}</button>
          <button data-pr="play"></button>
          <button data-pr="next">${tr('下一步', 'Next')}</button>
          <button data-pr="speed" aria-label="${tr('播放速度', 'Playback speed')}"></button>
        </div>
        <input class="pr-time" type="range" min="0" max="3000" step="1" aria-label="${tr('质子转移进程', 'Proton transfer sequence')}">
        <div class="pr-chapters">${buttons(names, 'seek')}</div>
        <button class="pr-share"></button>
      </div>
      <div class="pr-group">
        <div class="pr-key">${tr('追踪哪一个氢核', 'Track a hydrogen nucleus')}</div>
        <div class="pr-row pr-pick">${buttons(indexH, 'pick')}</div>
        <div class="pr-row pr-layers">${buttons(labels, 'layer')}</div>
        <div class="pr-readouts">
          <div class="pr-where pr-atom"><b></b><output></output>${historyStrip}</div>
          <div class="pr-where pr-charge"><b>+　${keyQ}</b><output></output>${historyStrip}</div>
        </div>
        <p class="pr-contrast"></p>
      </div>
      <details class="pr-explain">
        <summary>${tr('如何读图与科学依据', 'Model and sources')}</summary>
        <p>${tr('红色为氧，浅色为氢。粗连杆表示 O–H 成键，虚线表示氢键。H₁、H₂、H₃ 是核的追踪编号。O₁ 至 O₄ 是氧的编号。', 'Red marks oxygen, pale spheres mark hydrogen. Rods represent O–H bonds and dashes represent hydrogen bonds. H₁–H₃ and O₁–O₄ are tracking labels.')}</p>
        <p>${tr('只显示局部水链，始终有 4 个氧、9 个氢，净电荷 +1。跟踪线记录关联的氧编号，刻度不表示实际距离。金色光圈标出过量正电荷所在区域，转移中在相邻氧间平滑示意。它不代表额外的粒子或实测电荷密度。', 'This local chain keeps four O and nine H nuclei, with net charge +1. The tracks show associated oxygen sites, not physical distances. The amber halo indicates the region of excess positive charge, interpolated between neighbours. It represents neither an extra particle nor a measured charge density.')}</p>
        <p>${tr('此处将质子传递分成三步来说明，球径和节奏仅作示意。真实水中可能发生协同转移、氢键网络重排和回跳。', 'The three hops are separated for clarity. Sphere sizes and timing are schematic. Real water can also show concerted transfers, hydrogen-bond reorganisation and back-hops.')}</p>
        <p><a href="https://doi.org/10.1073/pnas.1306642110" rel="noreferrer" target="_blank">Hassanali et al. · PNAS</a>　<a href="https://doi.org/10.1021/jacs.1c08552" rel="noreferrer" target="_blank">${tr('水合质子', 'Hydrated proton')} · JACS</a></p>
      </details>
    </div>`

  const el = (selector) => panel.querySelector(selector)
  const action = (s) => el('[data-pr="' + s + '"]')
  const bar = el('.pr-time')
  const play = action('play')
  const story = el('.pr-story')
  const share = el('.pr-share')
  const speed = action('speed')
  const pickButtons = [...panel.querySelectorAll('[data-pr-pick]')]
  const layerButtons = [...panel.querySelectorAll('[data-pr-layer]')]
  const seekButtons = [...panel.querySelectorAll('[data-pr-seek]')]
  const updateLayer = () => {
    const h = state.layer !== 'charge'
    const q = state.layer !== 'nucleus'
    hTag.hidden = !h
    qTag.hidden = !q
    text(hTag.querySelector('span'), indexH[state.selected] + '　' + keyH)
    el('.pr-atom').hidden = !h
    el('.pr-charge').hidden = !q
    el('.pr-contrast').hidden = !(q && h)
    text(el('.pr-atom b'), indexH[state.selected] + '　' + keyH)
    pickButtons.forEach((b, i) => b.setAttribute('aria-pressed', i === state.selected))
    layerButtons.forEach((b, i) => b.setAttribute('aria-pressed', state.layer === modes[i]))
    text(speed, state.speed + '×')
    speed.setAttribute('aria-label', tr('播放速度 ', 'Playback speed ') + state.speed + '×')
  }
  function select(index) {
    state.selected = index
    if (state.layer === 'charge') state.layer = 'both'
    updateLayer()
  }
  pickButtons.forEach((b, i) => (b.onclick = () => select(i)))
  layerButtons.forEach(
    (b, i) =>
      (b.onclick = () => {
        state.layer = modes[i]
        updateLayer()
      }),
  )
  speed.onclick = () => {
    state.speed = state.speed === 1 ? 0.5 : state.speed === 0.5 ? 0.25 : 1
    updateLayer()
  }
  updateLayer()

  let goal = null
  function seek(t, animate = false) {
    if (animate && !reduced) {
      goal = t
      state.playing = true
    } else {
      state.t = t
      state.playing = false
      goal = null
    }
    drawTime()
  }
  function drawTime() {
    text(play, state.playing ? tr('暂停', 'Pause') : state.t === 3 ? tr('重放', 'Replay') : tr('播放', 'Play'))
    action('back').disabled = state.t === 0
    action('next').disabled = state.t === 3
    const portion = Math.round(state.t * 1000)
    const active = Math.min(2, Math.floor(state.t))
    if (+bar.value !== portion) bar.value = portion
    const progress = Math.round((state.t - active) * 100) + '%'
    const label = Number.isInteger(state.t) ? names[state.t] : names[active + 1] + ' ' + progress
    if (bar.getAttribute('aria-valuetext') !== label) bar.setAttribute('aria-valuetext', label)
    seekButtons.forEach((b, i) => {
      if (b.getAttribute('aria-current') !== String(state.t === i))
        b.setAttribute('aria-current', state.t === i)
    })
    const h = indexH[active]
    const hop = indexO[active] + ' → ' + indexO[active + 1]
    text(share, tr('定格共享瞬间', 'Freeze shared H') + '　' + hop)
    let message
    if (state.t === 0) {
      message = tr(
        'O₁ 所在的是 H₃O⁺，其余是水分子。沿虚线把 H₁ 拖向 O₂，试着传递正电荷。',
        'One H₃O⁺ and three waters. Drag H₁ towards O₂ along the dashed bond to pass on the excess charge.',
      )
    } else if (state.t === 3) {
      message = tr(
        '三次接力后，正电荷到了 O₄。三个氢核各自只换过一次相邻的氧。',
        'The excess charge reached O₄ in three hops. Each of the three H nuclei changed oxygen only once.',
      )
    } else if (Number.isInteger(state.t)) {
      message = tr(
        indexO[active] + ' 形成 H₃O⁺。接下来，换另一个氢核 ' + h + ' 接力。',
        indexO[active] + ' now hosts H₃O⁺. A different hydrogen nucleus, ' + h + ', will move next.',
      )
    } else if (Math.abs(state.t - active - 0.5) < 0.11) {
      message = tr(
        '两个氧靠近，短暂共享 ' + h + '。原来的 O–H 键变弱，新的 O–H 键形成。',
        'Two oxygens briefly share ' + h + '. The original O–H bond weakens as the next one forms.',
      )
    } else if (state.t < active + 0.5) {
      message = tr(
        h + ' 所在的氢键缩短。两个氧靠近，为这一步传递作准备。',
        'The hydrogen bond involving ' + h + ' shortens as the oxygen atoms approach one another.',
      )
    } else {
      message = tr(
        h + ' 靠向 ' + indexO[active + 1] + '，原来提供氢核的一侧重新变成水。',
        h + ' approaches ' + indexO[active + 1] + ' and the donor site returns to water.',
      )
    }
    text(story, message)
  }

  bar.oninput = () => seek(+bar.value / 1000)
  play.onclick = () => {
    if (!state.playing && state.t === 3) state.t = 0
    goal = null
    state.playing = !state.playing
    drawTime()
  }
  action('back').onclick = () => seek(Math.max(0, Math.ceil(state.t) - 1), true)
  action('next').onclick = () => seek(Math.min(3, Math.floor(state.t) + 1), true)
  seekButtons.forEach((b, i) => (b.onclick = () => seek(i)))
  share.onclick = () => seek(Math.min(2, Math.floor(state.t)) + 0.5)
  drawTime()

  const atomValue = el('.pr-atom output')
  const chargeValue = el('.pr-charge output')
  const contrast = el('.pr-contrast')
  function readout(pose) {
    const selected = state.selected
    const namesOf = (weights) =>
      weights
        .map((w, i) => (w >= 0.01 ? indexO[i] : ''))
        .filter(Boolean)
        .join(' · ')
    const bound = [0, 0, 0, 0]
    bound[selected] = 1 - pose.swap[selected]
    bound[selected + 1] = pose.swap[selected]
    text(atomValue, namesOf(bound))
    text(chargeValue, namesOf(pose.weights))
    const progress = (node, first, current) => {
      node.style.setProperty('--pr-start', (first * 100) / 3 + '%')
      node.style.setProperty('--pr-end', (current * 100) / 3 + '%')
    }
    progress(atomValue.parentElement, selected, selected + pose.swap[selected])
    progress(
      chargeValue.parentElement,
      0,
      pose.swap.reduce((a, b) => a + b, 0),
    )
    const alone = pose.weights.some((v, i) => v > 0.99 && bound[i] > 0.99)
    const shared = !pose.weights.some((v) => v > 0.99)
    text(
      contrast,
      shared
        ? tr(
            '两个氧正在交接，光圈示意过量正电荷的位置。',
            'Two oxygens are involved in the transfer. The halo marks the excess charge.',
          )
        : alone
          ? tr('此刻，所选氢核属于 H₃O⁺。', 'The selected H currently belongs to H₃O⁺.')
          : tr(
              '所选氢核属于中性水。正电荷在别处。',
              'The selected H belongs to a neutral water. The excess charge is elsewhere.',
            ),
    )
  }

  // Scrub only the current link or the immediately preceding one. Moving
  // a different H out of sequence could produce an impossible extra ion.
  let down
  const start = (ev) => {
    if (ev.button !== 0 || !ev.isPrimary) return
    const box = canvas.getBoundingClientRect()
    const { hydrogen, oxygen } = protonPose(state.t)
    const px = (box.width * space.camera.zoom) / (space.camera.right - space.camera.left)
    let best = Math.max(16, px * 0.34)
    let chosen = null
    for (let i = 0; i < 3; i++) {
      const [x, y] = space.xy(hydrogen[i])
      const d = Math.hypot(x - ev.clientX + box.left, y - ev.clientY + box.top)
      if (d < best) {
        best = d
        chosen = i
      }
    }
    if (chosen === null) return
    const [x, y] = space.xy(oxygen[chosen])
    const [x1, y1] = space.xy(oxygen[chosen + 1])
    const length = Math.hypot(x1 - x, y1 - y)
    if (length < 1) return
    ev.stopImmediatePropagation()
    canvas.setPointerCapture(ev.pointerId)
    down = {
      id: ev.pointerId,
      chosen,
      x: ev.clientX,
      y: ev.clientY,
      nx: (x1 - x) / length,
      ny: (y1 - y) / length,
      span: Math.max(28, length * 0.3),
      enabled: state.t >= chosen && state.t <= chosen + 1,
      origin: state.t,
      moved: false,
    }
    seek(state.t)
  }
  const slide = (ev) => {
    if (down?.id !== ev.pointerId) return
    const amount = (ev.clientX - down.x) * down.nx + (ev.clientY - down.y) * down.ny
    if (Math.abs(amount) > 3) down.moved = true
    if (down.moved && down.enabled) {
      seek(minmax(down.origin + amount / down.span, down.chosen, down.chosen + 1))
    }
  }
  const end = (ev) => {
    if (down?.id !== ev.pointerId) return
    const { moved, chosen, enabled } = down
    down = null
    if (!moved || !enabled) select(chosen)
    else seek(chosen + Number(state.t - chosen >= 0.5), true)
  }
  const cancel = () => {
    down = null
  }
  canvas.addEventListener('pointerdown', start, true)
  canvas.addEventListener('pointermove', slide)
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', cancel)

  let last = ''
  function frame(dt, width, height) {
    if (state.playing) {
      const stop = goal ?? 3
      const increment = (dt * state.speed) / (goal === null ? seconds : 1.45)
      if (Math.abs(stop - state.t) <= increment) {
        state.t = stop
        state.playing = false
        goal = null
      } else {
        state.t += Math.sign(stop - state.t) * increment
      }
      drawTime()
    }
    const cam = space.camera
    const key = [state.selected, state.layer, state.t, width, height, cam.zoom, ...cam.position.toArray()].join(
      '/',
    )
    if (key === last) return
    const pose = protonPose(state.t)
    space.update(pose, width, height)
    renderer.render(space.scene, cam)
    last = key
    readout(pose)
    const unit = (width * cam.zoom) / (cam.right - cam.left)
    for (let i = 0; i < 4; i++) {
      const [x, y] = space.xy(pose.oxygen[i])
      move(oTags[i], x, y)
      oTags[i].hidden =
        unit < 25 ||
        pose.hydrogen.some((p) => {
          const [xh, yh] = space.xy(p)
          return Math.hypot(x - xh, y - yh) < unit * 0.35
        })
    }
    const pin = (tag, p, dir) => {
      const [x, y] = space.xy(p)
      const inset = dir < 0 ? (height < 370 ? 60 : 90) : 50
      const free = Math.min(0.5 * height + unit * 2.13, height - inset)
      const gap = free - (dir < 0 ? height - y : y)
      const room = (dir < 0 ? y : height - y) - inset
      const len = Math.min(Math.max(unit * 0.52, gap), room)
      const outside = len < 17 || x < 12 || x > width - 12 || y < 4 || y > height - 4
      tag.style.visibility = outside ? 'hidden' : 'visible'
      tag.style.setProperty('--pr-gap', Math.max(0, len).toFixed(2) + 'px')
      tag.style.setProperty('--pr-offset', (minmax(x, 62, width - 62) - x).toFixed(2) + 'px')
      move(tag, x, y)
    }
    pin(hTag, pose.hydrogen[state.selected], -1)
    pin(qTag, pose.charge, 1)
  }
  return {
    frame,
    dispose() {
      if (goal !== null) state.playing = false
      canvas.removeEventListener('pointerdown', start, true)
      canvas.removeEventListener('pointermove', slide)
      canvas.removeEventListener('pointercancel', cancel)
      canvas.removeEventListener('pointerup', end)
      space.dispose()
    },
  }
}
