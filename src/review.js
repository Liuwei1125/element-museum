import { tr } from './i18n/index.js'
import { canReview, readArchive } from './reviewArchive.js'
import { shotNotes, externalFilm } from './reviewShots.js'
import curves from './reviewSeries.json'
import './review.css'
import revision from './review133.json'
import edition132 from './review132.json'
import latest from './review131.json'
import { addTakes } from './takes131/player.js'

const clamp = (n, a, b) => Math.min(Math.max(n, a), b)
const pressed = (button, active) => button.setAttribute('aria-pressed', String(active))
const clock = (s) => Math.floor(s / 60) + ':' + (s % 60).toFixed(3).padStart(6, '0')
const viewLabel = () => tr('逐帧复核', 'Frame study')
const yAt = (value, max) => 88 - (value * 78) / max

// Plot on a single, zero-based scale. Skipping values avoids inventing a motion sample at a cut.
function plot(rows, metric) {
  const max = Math.max(0.01, ...rows.flatMap((r) => [r.film[metric], r.model[metric]]))
  const path = (key) => {
    let d = ''
    for (const [i, r] of rows.entries()) {
      const value = r[key][metric]
      if (value == null) continue
      d += (d ? 'L' : 'M') + ((1000 * i) / (rows.length - 1)).toFixed(2) + ',' + yAt(value, max).toFixed(2)
    }
    return d
  }
  return {
    max,
    svg: `<svg viewBox="0 0 1000 98" preserveAspectRatio="none" aria-hidden="true"><path d="${path('film')}"/><path d="${path('model')}"/></svg>`,
  }
}

export function mountReview({ box, z, icon, view, frames, source, audio, badge }) {
  if (!canReview(z)) return
  const q = (s) => box.querySelector(s)
  const duo = q('.duo')
  const v = q('video')
  const external = externalFilm(z)
  const isLocal = !external
  const sections = readArchive(z, frames, source?.video)
  const total = sections.reduce((n, shot) => n + shot.rows.length, 0)
  const meta = shotNotes()
  const labels = [tr('亮度', 'Luma'), tr('帧间变化', 'Motion'), tr('高光', 'Highlights')]
  if (!isLocal) labels.push(tr('白区', 'White'))
  const nav = document.createElement('div')
  nav.className = 'review-nav'
  nav.innerHTML = `<button aria-pressed="true">${v.hasAttribute('src') ? tr('馆内实拍', 'Local clip') : tr('影像笔记', 'Film notes')}</button>
    <button aria-pressed="false">${viewLabel()}</button><span>${total} ${tr('帧对', 'pairs')}</span>`
  duo.before(nav)
  const [normal, review] = nav.children
  const card = document.createElement('aside')
  card.className = 'review-card'
  card.hidden = true
  card.innerHTML = `<div class="review-shots">${sections
    .map(({ id }, i) => `<button data-shot="${i}">${meta[id].label}</button>`)
    .join('')}</div>
    <p></p><div class="review-source">${
      external
        ? `<span>${tr('馆内仅收录逐帧读数', 'Measurements only')}</span> <a target="_blank" rel="noreferrer noopener">${external[1]} · ${tr('原片', 'Film')} ↗</a>`
        : badge(source)
    }</div>`
  duo.append(card)
  const panel = document.createElement('section')
  panel.className = 'review-panel'
  panel.hidden = true
  panel.innerHTML = `
  <div class="review-dial">
    <div class="review-transport">
      <button data-action="play"></button>
      <button data-action="prev" aria-label="${tr('复核上一帧', 'Step back')}">${icon('ChevronLeft')}</button>
      <button data-action="next" aria-label="${tr('复核下一帧', 'Step forward')}">${icon('ChevronRight')}</button>
      <span class="review-counter"></span>
    </div>
    <div class="review-stamps"><span>${tr('原片', 'Film')} <strong class="review-time"></strong></span><span>${tr('模拟进度', 'Model')} <strong class="review-phase"></strong></span></div>
    <button data-action="reset" ${view ? '' : 'hidden'}>${tr('复位镜头', 'Reset view')}</button>
  </div>
  <div class="review-readout">
    <div class="review-series">
      <span>${tr('模拟曲线', 'Model curve')}</span>
      <div class="review-metrics"><button data-series="5">13.3</button><button data-series="4">13.2</button><button data-series="3">13.1</button><button data-series="2">13.0</button><button data-series="1">9.0</button><button data-series="0">8.5</button><button data-series="-1">7.0</button></div>
      <span>${tr('本段平均绝对差', 'Shot mean |Δ|')} <b></b></span>
    </div>
    <div class="review-data">
      <div class="review-metrics">${labels.map((name, i) => `<button data-metric="${i}">${name}</button>`).join('')}</div>
      <div class="review-values">
        <span>${tr('实拍', 'Film')} <b></b></span>
        <span>${tr('模拟', 'Model')} <b></b></span>
        <span>|Δ| <b></b></span>
      </div>
    </div>
    <div class="review-plot" tabindex="0" role="slider" aria-valuemin="1" aria-label="${tr('本镜头逐帧对照', 'Frame within shot')}"><div></div><i><b></b><b></b></i></div>
    <div class="review-scale"><span></span><span>${tr('共同刻度', 'Shared scale')} <b></b></span><span></span></div>
  </div>
  <div class="review-cues"><div></div><button data-action="gap">${tr('定位最大差值', 'Largest gap')}</button></div>
  <div class="review-window"><span>${tr('最大五帧偏差', 'Worst five frames')}</span><button data-action="old-window">13.2</button><button data-action="new-window">13.3</button><span class="review-delta" role="status"></span></div>
  <div class="review-notes"><span class="review-unit"></span> ${tr('按所选指标标记偏差最大的连续五帧。仅亮度扣除全镜头中位偏差。切换版本仅改变归档曲线。画面由当前模型绘制，转动镜头不改变读数。取景和剪辑会影响读数，不能据此推算反应速度或逼真程度。', 'The shading marks five frames for this metric. Only luma removes the median shot offset. Versions select archived curves. The live view uses the current model. Orbiting leaves readings unchanged. Framing and edits affect readings, which cannot establish reaction rates or realism.')}</div>`
  duo.after(panel)
  const chart = q('.review-plot')
  const counter = q('.review-counter')
  const time = q('.review-time')
  const phase = q('.review-phase')
  const points = chart.querySelectorAll('i b')
  const numbers = panel.querySelectorAll('.review-values b')
  const action = (key) => q(`[data-action="${key}"]`)
  const play = action('play')
  const caption = q('figure:nth-child(2) figcaption')
  const filmCaption = q('figure:first-child figcaption')
  const [first, last] = [q('.review-scale span:first-child'), q('.review-scale span:last-child')]
  const link = card.querySelector('a')
  let rows, shot, metaRow, scale, current, snapshot
  let loop,
    index = 0,
    metric = 0
  const position = () => rows[index]
  const format = (x) => (x == null ? '—' : x.toFixed(2) + (metric > 1 ? '%' : ''))
  let series = 5
  function applySeries() {
    rows =
      series < 0
        ? shot.rows
        : shot.rows.map((row, i) => ({
            ...row,
            model:
              series >= 4
                ? (series === 5 ? revision : edition132).curves[shot.id][i]
                : series > 1
                  ? latest[shot.id][i][series - 2]
                  : curves[shot.id][i][series],
          }))
    panel
      .querySelectorAll('[data-series]')
      .forEach((button) => pressed(button, +button.dataset.series === series))
  }
  panel.querySelectorAll('[data-series]').forEach((button) => {
    button.onclick = () => {
      pause()
      series = Number(button.dataset.series)
      applySeries()
      setPlot(metric)
    }
  })
  let showBands
  function setPlot(m) {
    metric = m
    showBands()
    const valid = rows.filter((row) => row.film[m] != null && row.model[m] != null)
    q('.review-series b').textContent = format(
      valid.reduce((sum, row) => sum + Math.abs(row.film[m] - row.model[m]), 0) / valid.length,
    )
    panel.querySelectorAll('[data-metric]').forEach((el, i) => pressed(el, i === metric))
    const { max, svg } = plot(rows, metric)
    scale = max
    chart.firstElementChild.innerHTML = svg
    q('.review-scale b').textContent = '0–' + format(max)
    q('.review-unit').textContent = [
      tr('亮度范围为 0–255。', 'Luma spans 0–255.'),
      isLocal
        ? tr('相邻帧亮度差的绝对值均值。', 'Mean absolute frame-to-frame luma difference.')
        : tr('相邻帧绿通道差的绝对值均值。', 'Mean absolute frame-to-frame green difference.'),
      isLocal
        ? tr('亮度超过 244 的面积占比。', 'Area with luma over 244.')
        : tr('任一通道超过 207 的面积占比。', 'Area with any channel over 207.'),
      tr('三个通道都超过 205 的面积占比。', 'Area with all channels over 205.'),
    ][metric]
    showReadings()
  }
  function showReadings() {
    const sample = position()
    const x = (index / (rows.length - 1)) * 100
    chart.lastElementChild.style.left = x + '%'
    const a = sample.film[metric],
      b = sample.model[metric]
    for (const [i, value] of [a, b].entries()) {
      numbers[i].textContent = format(value)
      points[i].hidden = value == null
      if (value != null) points[i].style.top = (yAt(value, scale) * 100) / 98 + '%'
    }
    numbers[2].textContent = format(a == null ? null : Math.abs(a - b))
  }
  function render(i) {
    index = clamp(i, 0, rows.length - 1)
    const sample = position()
    counter.textContent = index + 1 + ' / ' + rows.length
    time.textContent = (isLocal ? '≈' : '') + clock(sample.second)
    phase.textContent = (sample.phase * 100).toFixed(2) + '%'
    chart.setAttribute('aria-valuenow', index + 1)
    chart.setAttribute('aria-valuetext', counter.textContent + ' · ' + time.textContent)
    action('prev').disabled = !index
    action('next').disabled = index === rows.length - 1
    if (external) {
      link.href = 'https://www.bilibili.com/video/' + external[0] + '/?t=' + Math.floor(sample.second)
    } else if (v.duration) v.currentTime = v.duration * sample.t
    showReadings()
    const zone = revision.bands[shot.id][metric]
    for (const [j, key] of ['old-window', 'new-window'].entries()) {
      const button = action(key)
      const { index: k } = zone[j]
      button.dataset.active = String(index >= k && index < k + 5)
    }
    if (view) {
      view.model.seek(sample.phase)
      if (z === 12 && !view.manual) {
        const spot = view.model.focusPoint
          .clone()
          .applyEuler(view.pivot.rotation)
          .multiplyScalar(view.pivot.scale.x)
        view.camera.position.x = spot.x
        view.camera.position.y = spot.y + metaRow.camera[2]
      }
      view.dirty = true
    }
  }
  function playIcon(active) {
    play.innerHTML = icon(active ? 'Pause' : 'Play')
    play.setAttribute(
      'aria-label',
      active ? tr('暂停复核', 'Pause study') : tr('逐帧播放本段', 'Play this shot'),
    )
  }
  function pause() {
    if (loop) {
      cancelAnimationFrame(loop)
      loop = 0
      playIcon(false)
    }
  }
  function seek(i) {
    pause()
    render(i)
  }
  function toggle() {
    if (loop) return pause()
    if (index === rows.length - 1) render(0)
    // A deliberately slow, frame-by-frame inspection. Wait for the embedded film to seek
    // before moving the playhead. No wall-clock interpolation across editorial cuts.
    let last = performance.now()
    function tick(now) {
      if (!box.open || document.hidden) return pause()
      if (now - last >= 80 && (!isLocal || !v.seeking)) {
        last = now
        render(index + 1)
        if (index === rows.length - 1) return pause()
      }
      loop = requestAnimationFrame(tick)
    }
    playIcon(true)
    loop = requestAnimationFrame(tick)
  }
  function camera() {
    if (!view) return
    const [zoom, x, y, tilt = 0] = metaRow.camera || [1, 0, 0]
    view.reset()
    view.pivot.rotation.set(tilt, 0, 0)
    view.zoom = view.targetZoom = view.camera.zoom = zoom
    view.camera.position.set(x, y, 5)
    view.camera.updateProjectionMatrix()
    view.model.setND?.(metaRow.nd ?? 0)
  }
  function loadShot(i) {
    pause()
    current = i
    shot = sections[i]
    applySeries()
    metaRow = meta[shot.id]
    card.querySelector('p').textContent = metaRow.note
    card.querySelectorAll('[data-shot]').forEach((b, j) => pressed(b, j === i))
    first.textContent = clock(rows[0].second)
    last.textContent = clock(rows.at(-1).second)
    chart.setAttribute('aria-valuemax', rows.length)
    const cues = q('.review-cues > div')
    cues.replaceChildren()
    showBands = () => {
      const windows = revision.bands[shot.id][metric]
      const markRange = (j) => {
        const { index: k, before, after } = windows[j]
        const total = rows.length - 1
        chart.style.setProperty('--range-left', (Math.max(0, k - 0.5) / total) * 100 + '%')
        chart.style.setProperty(
          '--range-size',
          ((Math.min(total, k + 4.5) - Math.max(0, k - 0.5)) / total) * 100 + '%',
        )
        q('.review-window .review-delta').textContent =
          (metric ? labels[metric] + tr('误差 ', ' error ') : tr('相对亮度差 ', 'Luma error ')) +
          '13.2 → 13.3　' +
          before.toFixed(2) +
          ' → ' +
          after.toFixed(2)
        pressed(action('old-window'), j === 0)
        pressed(action('new-window'), j === 1)
      }
      for (const [j, key] of ['old-window', 'new-window'].entries()) {
        const button = action(key),
          k = windows[j].index
        button.textContent = (j ? '13.3' : '13.2') + ' · ' + (k + 1) + '–' + (k + 5)
        button.onclick = () => {
          markRange(j)
          seek(k)
        }
      }
      markRange(0)
      for (const [j, key] of ['old-window', 'new-window'].entries()) {
        const k = windows[j].index
        action(key).dataset.active = String(index >= k && index < k + 5)
      }
    }
    const marks = metaRow.cues ?? [
      [rows[0].second, tr('起始', 'Start')],
      [rows[rows.length >> 1].second, tr('中段', 'Middle')],
      [rows.at(-1).second, tr('末帧', 'End')],
    ]
    for (const [second, label] of marks) {
      const button = document.createElement('button')
      const target = rows.reduce(
        (best, row, i) => (Math.abs(row.second - second) < Math.abs(rows[best].second - second) ? i : best),
        0,
      )
      button.textContent = label
      button.title = clock(rows[target].second)
      button.onclick = () => seek(target)
      cues.append(button)
    }
    camera()
    index = 0
    setPlot(metric)
    render(0)
  }
  panel.querySelectorAll('[data-metric]').forEach((button, i) => (button.onclick = () => setPlot(i)))
  card.querySelectorAll('[data-shot]').forEach((button, i) => (button.onclick = () => loadShot(i)))
  action('prev').onclick = () => seek(index - 1)
  action('next').onclick = () => seek(index + 1)
  play.onclick = toggle
  action('reset').onclick = () => {
    camera()
    seek(index)
  }
  action('gap').onclick = () => {
    const gap = (s) => (s.film[metric] == null ? -1 : Math.abs(s.film[metric] - s.model[metric]))
    seek(rows.reduce((best, row, i) => (gap(row) > gap(rows[best]) ? i : best), 0))
  }
  function locate(e) {
    const rect = chart.getBoundingClientRect()
    seek(Math.round(((e.clientX - rect.left) / rect.width) * (rows.length - 1)))
  }
  chart.onpointerdown = (e) => {
    chart.setPointerCapture(e.pointerId)
    chart.focus({ preventScroll: true })
    locate(e)
  }
  chart.onpointermove = (e) => {
    if (chart.hasPointerCapture(e.pointerId)) locate(e)
  }
  function shortcuts(e) {
    const key = e.key
    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      seek(index + (key === 'ArrowLeft' ? -1 : 1))
    } else if (e.target === chart && ['Home', 'End', 'PageUp', 'PageDown', ' '].includes(key)) {
      if (key === ' ') toggle()
      else seek({ Home: 0, End: rows.length - 1, PageUp: index + 10, PageDown: index - 10 }[key])
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  const events = ['onloadedmetadata', 'onseeked', 'onplay', 'onpause', 'ontimeupdate']
  function switchMode(active) {
    card.hidden = panel.hidden = !active
    box.classList.toggle('reviewing', active)
    box.classList.toggle('external-shot', active && !isLocal)
    pressed(normal, !active)
    pressed(review, active)
    q('.study-body').scrollTop = 0
  }
  function enter(supplement = false) {
    if (snapshot) return
    audio?.pause()
    v.pause()
    snapshot = {
      keyboard: box.onkeydown,
      onscreen: caption.textContent,
      filmCaption: filmCaption.textContent,
      video: Object.fromEntries(events.map((event) => [event, v[event]])),
      seconds: v.currentTime,
      click: q('canvas').onclick,
      view: view && {
        onTime: view.onTime,
        onPlay: view.onPlay,
        zoom: view.zoom,
        targetZoom: view.targetZoom,
        position: view.camera.position.clone(),
        rotation: view.pivot.quaternion.clone(),
        manual: view.manual,
      },
    }
    // The standard film and the study may use different sources and clocks.
    box.onkeydown = null
    if (!supplement) box.addEventListener('keydown', shortcuts, true)
    for (const key of events) v[key] = null
    if (!supplement && isLocal) v.onloadedmetadata = () => render(index)
    q('canvas').onclick = null
    switchMode(true)
    if (supplement) box.classList.remove('external-shot')
    caption.textContent = view
      ? tr('3D 模拟 · 可旋转', '3D model · Drag to orbit')
      : tr('模拟静帧', 'Static preview')
    if (view) {
      view.playing = false
      view.onTime = () => position().phase
      view.onPlay = toggle
      view.resize()
    }
    if (!supplement) {
      playIcon(false)
      loadShot(current ?? 0)
    } else if (view) {
      view.onTime = () => sections[0].rows[0].phase
      view.onPlay = null
    }
  }
  function restore() {
    if (!snapshot) return
    pause()
    box.removeEventListener('keydown', shortcuts, true)
    switchMode(false)
    box.onkeydown = snapshot.keyboard
    q('canvas').onclick = snapshot.click
    caption.textContent = snapshot.onscreen
    filmCaption.textContent = snapshot.filmCaption
    Object.assign(v, snapshot.video)
    if (view) {
      const { rotation, position, ...props } = snapshot.view
      view.reset()
      view.model.setND?.(0)
      Object.assign(view, props)
      view.pivot.quaternion.copy(rotation)
      view.camera.position.copy(position)
      view.camera.zoom = view.zoom
      view.resize()
      view.dirty = true
      if (!v.hasAttribute('src')) caption.textContent = tr('3D 模拟 · 轻触播放', '3D model · Tap to play')
    }
    if (isLocal && v.duration) v.currentTime = snapshot.seconds
    v.onpause?.()
    snapshot = null
  }
  const stopExtra = addTakes({ box, z, view, nav, icon, restore, enter, sections, external })
  return () => {
    stopExtra()
    pause()
    box.removeEventListener('keydown', shortcuts, true)
    for (const key of events) v[key] = null
    nav.remove()
    card.remove()
    panel.remove()
    box.classList.remove('reviewing', 'external-shot')
  }
}
