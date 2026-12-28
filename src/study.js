import { tr, nameOf, demo, translateControls } from './i18n/index.js'
import summaries from './i18n/studies.en.json'
import notesEn from './i18n/notes.en.json'
const localText = (value) => tr(value, notesEn[value] ?? value)
import { align, markers } from './experiments/timing.js'
import './study.css'
import { externalFilm } from './reviewShots.js'
import { Viewer } from './viewer.js'
import { experiment, peak } from './experiments/index.js'
import times from './witness/times.json'
import { take, originalTake, beds } from './audio.js'
import rights from './witness/rights.js'
import fire from '../docs/fire-refs.json'
import water from '../docs/water-refs.json'
import heavy from '../docs/heavy-refs.json'
import other from '../docs/study-refs.json'

const sources = new Map([...fire, ...water, ...heavy, ...other].map((s) => [s.z, s]))
import reviewed from './evidence/index.json'
import moments from './evidence/times.json'
import traces from './evidence/traces.json'
import { clips } from './evidence/films.js'
const movie = (z) => clips[z]
const included = Object.entries(reviewed).filter(([, s]) => s.embedded)
const signals = () => ({
  motion: tr('帧间变化', 'Motion'),
  high_energy: tr('高光强度', 'Highlights'),
  luma: tr('画面亮度', 'Luminance'),
  chroma: tr('色彩强度', 'Chroma'),
})
const states = () => ({
  observed: tr('实拍关键画面 · 局部过程', 'Partial footage'),
  candidate: tr('待验证', 'Unverified'),
  record: tr('科研记录', 'Research record'),
  missing: tr('缺同实验实拍', 'No matching footage'),
})
function graph(data) {
  const path = (xs) =>
    xs
      .map(
        (x, i) => (i ? 'L' : 'M') + ((i * 820) / (xs.length - 1)).toFixed(2) + ',' + (38 - x / 7.55).toFixed(2),
      )
      .join('')
  return (
    '<div class="signal"><span>' +
    signals()[data.key] +
    '</span><span>' +
    tr('各自归一化', 'Normalised separately') +
    '</span><i>' +
    tr('原片</i><i>模拟', 'Film</i><i>Model') +
    '</i></div>' +
    '<div class="plots"><svg viewBox="0 0 820 42" preserveAspectRatio="none" aria-hidden="true"><path d="' +
    path(data.film) +
    '"/><path d="' +
    path(data.model) +
    '"/></svg><b></b></div>'
  )
}
const attribution = (s) =>
  s.lic === 'CC0'
    ? 'CC0 1.0'
    : s.lic === 'PD'
      ? tr('公有领域', 'Public domain')
      : s.lic === 'NASA'
        ? tr('NASA 媒体使用说明', 'NASA media guidelines')
        : 'CC ' + s.lic.toUpperCase().replaceAll('/', ' ')
const license = (s) =>
  s.lic === 'CC0'
    ? 'https://creativecommons.org/publicdomain/zero/1.0/'
    : s.lic === 'PD'
      ? s.url
      : s.lic === 'NASA'
        ? 'https://www.nasa.gov/nasa-brand-center/images-and-media/'
        : 'https://creativecommons.org/licenses/' + s.lic + '/'
const text = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const link = (url, name) =>
  '<a rel="noopener noreferrer" target="_blank" href="' + text(url) + '">' + text(name) + '</a>'
const badge = (s) => link(s.url, s.artist) + ' · ' + link(license(s), attribution(s))
const macroFilms = () => ({
  12: ['BV1Kx411u7NE', 91, tr('元素燃烧', 'Burning elements'), 704],
  19: ['BV1Yx41177si', 77, tr('消失的金属', 'Disappearing metals'), 266],
  47: ['BV1qx411V7uv', 29, tr('金属置换 · 银', 'Metal displacement · Silver'), 195],
  50: ['BV1qx411V7uv', 125, tr('金属置换 · 锡', 'Metal displacement · Tin'), 218],
})
const clipName = (z) =>
  movie(z)
    ? tr('实拍对照', 'Footage')
    : traces[z]
      ? z === 87
        ? tr('荧光记录', 'Fluorescence')
        : tr('原片记录', 'Film notes')
      : reviewed[z]?.status === 'record'
        ? tr('研究记录', 'Research')
        : tr('影像核查', 'Sources')
export const studyButton = (z, icon) =>
  '<button class="ref-button" data-cmd="reference">' + clipName(z) + icon('ArrowUpRight') + '</button>'
export const studyCredits = () =>
  '<details class="recordings"><summary>' +
  tr('影像与现场声来源', 'Footage and location audio') +
  '</summary><p>' +
  tr(
    '各节选来自公开影像或录音。画面截取、缩放、转码、静音，部分裁切或调速。声音经截取、滤波与增益处理，剧场另作混音。每份节选与改编音频适用各自所示许可。未收录的片段仅列来源或测量结果。署名不代表作者或机构认可本作品。',
    'Clips are excerpted, resized, transcoded and muted. Some are cropped or retimed. Audio is edited, filtered and level-adjusted, with a separate theatre mix. The listed licences apply to the individual clips and adaptations. Omitted footage is documented by links or measurements. Credits do not imply endorsement.',
  ) +
  '</p>' +
  included
    .map(
      ([z, s]) =>
        '<p>' +
        z +
        '　' +
        text(localText(s.title)) +
        '　' +
        text(localText(s.note)) +
        '<br>' +
        badge(s) +
        '</p>',
    )
    .join('') +
  Object.entries(rights)
    .filter(([key, s]) => !reviewed[key] || s.sound)
    .map(
      ([key, s]) =>
        '<p>' +
        (key === 'contact'
          ? '19'
          : key === 'switch'
            ? '74'
            : key === 'flint'
              ? 58
              : key === 'mantle'
                ? 90
                : key) +
        '　' +
        text(localText(s.note)) +
        '<br>' +
        badge(s) +
        '</p>',
    )
    .join('') +
  '<p>' +
  tr('器材与环境录音 · 独立采录', 'Apparatus and ambience · Separate recordings') +
  '</p>' +
  Object.values(beds)
    .map((s) => '<p>' + text(localText(s.note)) + ' · ' + text(localText(s.title)) + '<br>' + badge(s) + '</p>')
    .join('') +
  '<p>' +
  tr('实验室环境照明 · ', 'Studio lighting · ') +
  '' +
  link('https://polyhaven.com/a/vintage_measuring_lab', 'Vintage Measuring Lab · Poly Haven · CC0') +
  '</p></details>'

const landmarks = {
  1: 0.45,
  7: 0.716,
  8: 0.33,
  11: 0.54,
  12: 0.347,
  13: 0.545,
  19: 0.422,
  26: 0.84,
  35: 0.437,
  44: 0.459,
  52: 0.333,
  63: 0.332,
  69: 0.44,
  77: 0.623,
  95: 0.622,
  60: 0.503,
  80: 0.48,
}
const notes = () => ({
  heard: tr('抽听了现场声', 'Location sound sampled'),
  mixed: tr('音轨含解说或后期声', 'Narration or edited sound'),
  silent: tr('无可用原声', 'No usable audio'),
  unchecked: tr('音轨未核实', 'Unverified soundtrack'),
})
const typeLabel = (value) =>
  tr(
    value,
    {
      对应实验实拍: 'Matching experiment',
      '同反应 · 凝胶介质': 'Same reaction in gel',
      '同一过程 · 仅脱离': 'Detachment only',
      '实拍 · 稳定绿光': 'Steady green emission',
      '实拍 · 稳定蓝光': 'Steady blue emission',
      凝结径迹实拍: 'Recorded condensation tracks',
      实测假色序列: 'Measured false-colour sequence',
      '同实验 · 外部烟流': 'External smoke only',
      '仪表实拍 · 仅计数率': 'Measured count rate only',
      '同反应 · 铁屑': 'Same reaction with iron filings',
    }[value],
  )
let box, view, disposeReview
export function openStudy(e, icon, still, webgl) {
  const z = e.z,
    review = reviewed[z],
    ref = review || sources.get(z),
    source = review ? (review.embedded ? review : null) : rights[z],
    clip = movie(z),
    trace = traces[z],
    frames = review ? moments[z] : times[z]
  if (!box) {
    box = document.createElement('dialog')
    box.id = 'study'
    box.setAttribute('aria-labelledby', 'study-name')
    box.innerHTML = `<div class="study-body">
  <div class="study-top"><div><small></small><h2 id="study-name"></h2></div><button aria-label="关闭对照" data-en="Close comparison" class="study-close">${icon('X')}</button></div>
  <div class="duo"><figure><video playsinline muted loop preload="auto"></video><button class="magnify" title="放大实拍画面" aria-label="放大实拍画面"></button><figcaption></figcaption></figure>
  <figure><canvas tabindex="0" aria-label="模拟画面，可拖动旋转，滚轮缩放" data-en="Simulation. Drag to rotate, scroll to zoom."></canvas><img alt="模拟画面" data-en="Simulation"><figcaption>3D 模拟</figcaption></figure></div>
  <div class="sync"><button class="toggle"></button><button class="prevFrame" title="上一帧（←）" aria-label="上一帧" data-en="Previous frame">${icon('ChevronLeft')}</button><button class="nextFrame" title="下一帧（→）" aria-label="下一帧" data-en="Next frame">${icon('ChevronRight')}</button><input type="range" min="0" max="1000" aria-label="对照进度" data-en="Comparison timeline" value="0"><output></output><button class="tempo" title="播放速度" data-en="Playback speed">1×</button><button class="detail" data-en="Key frame">关键帧</button></div><div class="timing"></div>
  <div class="chart"></div><section class="observed"></section><section class="references-list"></section></div>`
    document.body.append(box)
    box.onclick = (ev) => {
      if (ev.target === box || ev.target.closest('.study-close')) box.close()
    }
  }
  disposeReview?.()
  disposeReview = null
  translateControls(box)
  const get = (s) => box.querySelector(s)
  const v = get('video'),
    slider = get('.sync input'),
    btn = get('.toggle'),
    speed = get('.tempo'),
    tape = get('.sync')
  get('small').textContent =
    (z === 119 ? 'Fe × Cu' : String(z).padStart(3, '0')) + '　/　' + nameOf(e) + '　·　' + clipName(z)
  get('h2').textContent = demo(z).title
  get('.duo').classList.toggle('solo', !clip)
  get('figure').hidden = !clip
  get('figcaption').textContent =
    z === 96 ? tr('连续摄影 · 无声', 'Sequence · Silent') : tr('实拍节选 · 静音', 'Footage · Muted')
  get('canvas').hidden = !webgl
  get('img').hidden = webgl
  get('figure:nth-child(2) figcaption').textContent =
    clip || !webgl ? tr('3D 模拟', '3D model') : tr('3D 模拟 · 轻触播放', '3D model · Tap to play')
  get('img').src = still
  tape.hidden = !clip
  const timing = get('.timing')
  timing.hidden = !clip
  timing.textContent =
    (markers[z]
      ? tr('按关键动作对齐，时间比例经过调整。', 'Aligned by key events with adjusted timing. ')
      : tr('仅按相对进度并排展示。', 'Shown side by side by relative progress. ')) +
    (z === 52
      ? tr('原片从风轮已起转处开始。', 'The fan is already moving in the clip. ')
      : [65, 69].includes(z)
        ? tr('仅核对稳定发光阶段。', 'Only steady emission was compared. ')
        : '') +
    tr('用左右键逐帧观察。', 'Use the arrow keys to step through frames.')
  const magnify = get('.magnify')
  function magnification(active) {
    v.style.transform = active ? 'scale(1.9)' : ''
    v.style.transformOrigin = '50% 50%'
    magnify.innerHTML = icon(active ? 'Minus' : 'Plus')
    magnify.setAttribute(
      'aria-label',
      active ? tr('缩小实拍画面', 'Shrink footage') : tr('放大实拍画面', 'Enlarge footage'),
    )
    magnify.title = magnify.getAttribute('aria-label')
    magnify.setAttribute('aria-pressed', active)
  }
  magnification(false)
  magnify.onclick = () => magnification(!v.style.transform)
  v.onpointermove = (ev) => {
    if (!v.style.transform) return
    const b = v.parentElement.getBoundingClientRect()
    const frac = (p) => Math.min(91, Math.max(9, 100 * p)) + '%'
    v.style.transformOrigin = frac((ev.clientX - b.x) / b.width) + ' ' + frac((ev.clientY - b.y) / b.height)
  }
  const chart = get('.chart')
  chart.hidden = !trace
  chart.classList.toggle('unpaired', !clip)
  chart.innerHTML = trace ? graph(trace) : ''
  const sliderHead = chart.querySelector('b')
  const sample = source?.sound ? (review ? originalTake(z) : take(z)) : null
  const audio = sample ? new Audio() : null
  if (audio) {
    audio.preload = 'none'
    audio.src = sample
  }
  const tags = [
    review ? typeLabel(review.type) || states()[review.status] : tr('对应现象', 'Matching phenomenon'),
    trace
      ? trace.film.length + tr(' 帧测量', ' frames measured')
      : z === 51
        ? tr('外部沉降片段 · 300 帧测量', 'External settling sequence · 300 frames')
        : z === 83
          ? tr('外部出液片段 · 540 帧测量', 'External withdrawal sequence · 540 frames')
          : tr('未纳入逐帧对照', 'No frame comparison'),
    [52, 65].includes(z)
      ? tr('现场底噪', 'Room tone')
      : z === 95
        ? tr('影片警报 · 含剪辑', 'Edited alarm')
        : notes()[ref.audio] || tr('音轨未核实', 'Unverified soundtrack'),
  ]
  const why =
    !clip && trace
      ? tr(
          '原片仅作研究，图中曲线来自逐帧测量。',
          ' The graph uses measurements of individual frames. The film was studied separately.',
        )
      : ''
  const range =
    review?.status === 'verified' && review.video ? '　' + review.video.join('–') + tr(' 秒', ' s') : ''
  get('.observed').innerHTML =
    `<small>${tags.join('　·　')}</small><p>${text(tr(ref.finding, summaries[z - 1][0]))}</p><p class="changes">${text(tr(ref.change, summaries[z - 1][1]))}${why}</p>`
  const original = source
    ? '<div class="byline">' + badge(source) + '　' + text(localText(source.note)) + '</div>'
    : ''
  get('.references-list').innerHTML =
    `${audio ? '<button class="listen"></button>' : ''}<div>${link(ref.url, localText(ref.title) + ' ↗')}${text(range)}${ref.more ? ' · ' + link(ref.more, tr('补充影像 ↗', 'More footage ↗')) : ''}${original}${!audio ? '<div class="byline">' + tr('本页没有独立的原录音可试听。剧场声音含拟音和环境录音。', 'No isolated location recording is available. The theatre uses Foley and ambience.') + '</div>' : ''}</div>`
  if (macroFilms()[z]) {
    const [id, at, shot, frames] = macroFilms()[z]
    const film = 'https://www.bilibili.com/video/' + id + '/?t=' + at
    get('.references-list > div').insertAdjacentHTML(
      'beforeend',
      '<div class="byline">' +
        link(film, tr('美丽科学 · ', 'Beauty of Science · ') + shot + ' ↗') +
        tr('　另测 ', ' · Additional sample of ') +
        frames +
        tr(' 帧，原片在站外播放。</div>', ' frames. Follow the link to watch the original.</div>'),
    )
  }
  box.showModal()
  get('.study-body').scrollTop = 0
  if (audio) {
    const listen = get('.listen')
    audio.volume = z === 95 ? 0.19 : 0.48
    const label = () =>
      (listen.innerHTML =
        icon(audio.paused ? 'Volume2' : 'Pause') +
        (audio.paused
          ? z === 95
            ? tr('片中警报', 'Alarm')
            : [52, 65].includes(z)
              ? tr('现场底噪', 'Room tone')
              : tr('试听片声', 'Hear clip')
          : tr('暂停试听', 'Pause audio')))
    label()
    audio.onpause = audio.onplay = label
    listen.onclick = () =>
      audio.paused
        ? audio.play().catch(() => (listen.textContent = tr('音频不可用', 'Audio unavailable')))
        : audio.pause()
  }
  box.onclose = () => {
    if (box.open) return
    disposeReview?.()
    disposeReview = null
    audio?.pause()
    v.onerror = null
    v.pause()
    v.removeAttribute('src')
    v.load()
    if (view) {
      view.playing = false
      view.onTime = null
      view.onPlay = null
      view.velocity.set(0, 0)
    }
  }
  box.onkeydown = null
  if (webgl && !view) {
    try {
      view = new Viewer(get('canvas'))
    } catch {
      get('canvas').hidden = true
      get('img').hidden = false
    }
  }
  const canvas = get('canvas')
  canvas.onclick = null
  canvas.onpointerdown = view?.startDrag || canvas.onpointerdown
  async function addReview() {
    if (!externalFilm(z) && z !== 82 && z !== 119) return
    // Keep the archived curves and the multi-camera player out of the first
    // visit. A slow import must never attach to a new exhibit in this dialog.
    let cancelled = false
    disposeReview = () => { cancelled = true }
    try {
      const { mountReview } = await import('./review.js')
      if (cancelled || !box.open) return
      disposeReview = mountReview({ box, z, icon, view: webgl && view, frames, source, audio, badge })
    } catch (error) {
      if (cancelled || !box.open) return
      console.warn('Frame study unavailable', error)
      const note = document.createElement('p')
      note.textContent = tr('逐帧复核未载入。请检查网络并刷新页面。', 'Frame study unavailable. Check your connection and reload.')
      get('.observed').append(note)
    }
  }
  if (!clip) {
    if (view && webgl) {
      let at = peak(z)
      view.resize()
      view.show(experiment(z))
      view.playing = false
      view.onTime = (dt) => {
        if (view.playing) at = (at + dt / 10) % 1
        return at
      }
      // A tap toggles the solo view. Orbiting or pinching must never
      // start playback on release.
      view.startDrag ||= canvas.onpointerdown
      let down = null
      canvas.onpointerdown = (e) => {
        down = e.isPrimary ? [e.clientX, e.clientY] : null
        view.startDrag(e)
      }
      canvas.onclick = (e) => {
        if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) view.onPlay?.()
        down = null
      }
      view.onPlay = () => {
        view.playing = !view.playing
        get('figure:nth-child(2) figcaption').textContent = view.playing
          ? tr('3D 模拟 · 轻触暂停', '3D model · Tap to pause')
          : tr('3D 模拟 · 轻触播放', '3D model · Tap to play')
      }
      view.dirty = true
    }
    addReview()
    return
  }
  let fraction = 0
  const frameAt = () => {
    let lo = 0,
      hi = frames.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (fraction >= (frames[mid] + frames[mid + 1]) * 0.5) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  const step = (delta) => {
    if (!v.duration) return
    v.pause()
    fraction = frames[Math.max(0, Math.min(frames.length - 1, frameAt() + delta))]
    v.currentTime = v.duration * fraction
    drawFrame()
  }
  get('.prevFrame').onclick = () => step(-1)
  get('.nextFrame').onclick = () => step(1)
  box.onkeydown = (ev) => {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return
    ev.preventDefault()
    ev.stopPropagation()
    step(ev.key === 'ArrowLeft' ? -1 : 1)
  }
  function follow() {
    if (!v.duration) return align(z, fraction)
    fraction = Math.min(1, v.currentTime / v.duration)
    slider.value = String(Math.round(fraction * 1000))
    const i = frameAt()
    get('.sync output').textContent = i + 1 + ' / ' + frames.length
    if (sliderHead) sliderHead.style.left = (100 * i) / (frames.length - 1) + '%'
    return align(z, fraction)
  }
  if (view) {
    view.resize()
    view.show(experiment(z))
    view.onTime = follow
    view.onPlay = () => btn.click()
  }
  const state = () => {
    const label = v.paused ? tr('播放对照', 'Play comparison') : tr('暂停对照', 'Pause comparison')
    btn.setAttribute('aria-label', label)
    btn.innerHTML = icon(v.paused ? 'Play' : 'Pause')
    if (view) {
      view.playing = !v.paused
      view.dirty = true
    }
  }
  function drawFrame() {
    const position = follow()
    state()
    if (box.open && view && v.paused && v.duration) {
      view.model.seek(position)
      view.render()
    }
  }
  v.onloadedmetadata = v.onseeked = drawFrame
  v.ontimeupdate = () => {
    if (!view) follow()
  }
  v.onpause = v.onplay = state
  v.muted = true
  v.onerror = () => {
    if (!box.open || !v.hasAttribute('src')) return
    tape.hidden = true
    timing.hidden = false
    timing.textContent = tr(
      '暂时无法播放实拍。请检查连接或浏览下方的来源与模拟说明。',
      'Footage unavailable. Check the connection or see the source and model notes below.',
    )
  }
  v.src = clip
  speed.textContent = '1×'
  v.playbackRate = 1
  speed.onclick = () => {
    v.playbackRate = v.playbackRate === 1 ? 0.5 : v.playbackRate === 0.5 ? 0.25 : 1
    speed.textContent = v.playbackRate + '×'
  }
  slider.value = '0'
  get('.sync output').textContent = '1 / ' + frames.length
  slider.oninput = () => {
    if (!v.duration) return
    v.pause()
    v.currentTime = Math.min(v.duration - 0.005, (Number(slider.value) * v.duration) / 1000)
    follow()
    state()
  }
  const plots = chart.querySelector('.plots')
  if (plots) {
    plots.onpointerdown = (ev) => {
      plots.setPointerCapture(ev.pointerId)
      locate(ev)
    }
    plots.onpointermove = (ev) => {
      if (plots.hasPointerCapture(ev.pointerId)) locate(ev)
    }
    function locate(ev) {
      if (!v.duration) return
      const b = plots.getBoundingClientRect()
      const idx = Math.round(Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width)) * (frames.length - 1))
      v.pause()
      v.currentTime = v.duration * frames[idx]
      drawFrame()
    }
  }
  get('.detail').onclick = () => {
    slider.value = Math.round((landmarks[z] ?? 0.58) * 1000)
    slider.oninput()
  }
  const run = () => v.play().catch(() => state())
  btn.onclick = () => (v.paused ? run() : v.pause())
  state()
  addReview()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) run()
}
