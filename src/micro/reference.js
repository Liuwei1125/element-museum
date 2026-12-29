import { take151 } from './film151.js'
import traces from './recorded.json'
import { takes, takePhase, license } from '../takes131/catalog.js'
import k from '../takes131/k-side.mp4?url'
import mg from '../takes131/mg-front.mp4?url'
import pb from '../takes131/rain.mp4?url'
import sb from '../takes131/precipitate.jpg?url'
import melt from '../takes131/bi-001.jpg?url'
import skin from '../takes131/bi-002.jpg?url'
import step from '../takes131/bi-101.jpg?url'
const media = { 19: ['k-side', k], 12: ['mg-front', mg], 82: ['rain', pb] }
const photos = { 51: [sb], 83: [melt, skin, step] }
// This map is strictly editorial. Never retime an audio sample for the film.
// Contact follows the actual throw. The other landmarks stay on the show clock.
export function phaseKeys(take, hit) {
  if (take.z !== 19) return take
  const keys = take.keys.map((row) => row.slice())
  keys[0][1] = Math.min(0.026, 0.24 * hit)
  keys[1][1] = hit
  keys[2][1] = hit + (0.3 - hit) * 0.1
  keys[3][1] = hit + (0.3 - hit) * 0.274
  return { ...take, keys }
}
function nearest(take, t) {
  let lo = 0,
    hi = take.count - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (takePhase(take, mid) < t) lo = mid + 1
    else hi = mid
  }
  return lo && t - takePhase(take, lo - 1) < takePhase(take, lo) - t ? lo - 1 : lo
}
export function evidence({ id, tr, deck, panel, icon, hit, pause, follow }) {
  const source = media[id]
  const cut = take151(id)
  const film =
    cut ||
    (source &&
      phaseKeys(
        takes.find((t) => t.id === source[0]),
        hit,
      ))
  const independent = !!cut?.independent
  const audio = film && (id === 12 || id === 19)
  const zone = panel.querySelector('.mx-source')
  const wrap = document.createElement('div')
  wrap.className = 'mx-media'
  wrap.hidden = true
  const el = document.createElement(film ? 'video' : 'img')
  const out = document.createElement('output')
  const badge = document.createElement('span')
  badge.textContent = independent
    ? tr('独立实拍', 'SEPARATE FILM')
    : film
      ? tr('实拍', 'FILM')
      : tr('实物照片', 'STILL')
  wrap.append(el, out, badge)
  deck.append(wrap)
  let active = false,
    playing = false,
    index = -1,
    now = 0,
    loaded = false,
    failed = false
  const toggle = panel.querySelector('[data-mx=real]')
  const ref = film
    ? film.url
    : id === 83
      ? 'https://commons.wikimedia.org/wiki/File:Cristalizaci%C3%B3n_de_bismuto.101_-_Santiago.jpg'
      : 'https://commons.wikimedia.org/wiki/File:Orangenes_Antimonsulfid_(Sb2S3)_f%C3%A4llt_beim_Ans%C3%A4uern_der_Arsengruppe_aus.jpg'
  const author = film ? film.artist : id === 83 ? 'Fernando Losada Rodríguez' : 'Johannes Schneider'
  let requested = 0
  const name = cut
    ? tr('播放节选 · 无声', 'Play silent cut')
    : film
      ? audio
        ? tr('原速播放 · 含原声', 'Film + audio')
        : tr('原速播放 · 无声', 'Play silent film')
      : null
  zone.innerHTML =
    (film ? '<button data-mx="film"></button>' : '') +
    '<p>' +
    (film
      ? tr(...film.note) +
        ' ' +
        (independent
          ? tr('录像与模型可各自拖动，时间独立。', 'Clip and model have separate clocks.')
          : cut
            ? tr(
                '按可见事件近似对齐，播放节选可带动模型。',
                'Playback drives the model by approximate visual landmarks.',
              )
            : tr(
                '按可见事件近似对齐。原速播放由视频驱动，模拟拖动仅显示最近一帧。',
                'Aligned by event. Film playback drives the diagram. Scrubbing selects the closest frame.',
              ))
      : id === 83
        ? tr(
            '三张不连续的照片，只对照熔池、表面与晶阶形貌。',
            'Three independent stills of the melt, surface and terraces.',
          )
        : tr(
            '不同条件下的沉淀照片，只对照颜色和形貌。',
            'Precipitate under different conditions. Compare colour and shape only.',
          )) +
    '</p><a target="_blank" rel="noopener" href="' +
    ref +
    '">' +
    author +
    ' ↗</a>' +
    ' · <a target="_blank" rel="noopener" href="' +
    (film?.terms || license) +
    '">' +
    (film?.licence || 'CC BY-SA 4.0') +
    '</a>'
  const play = zone.querySelector('[data-mx=film]')
  let mark = () => {}
  if (film) {
    const line = document.createElement('div')
    line.className = 'mx-offset'
    const frames =
      cut?.frames ||
      (id === 19
        ? [
            [21, '初闪', 'Flare'],
            [177, '声峰', 'Audio peak'],
          ]
        : id === 12
          ? [
              [70, '亮区峰', 'Glare'],
              [113, '声峰', 'Audio peak'],
            ]
          : [
              [117, '翻转', 'Turning'],
              [230, '闪点', 'Glint'],
            ])
    const cursor = () => (independent ? requested : nearest(film, now))
    const jump = (i) => {
      pause()
      requested = Math.max(0, Math.min(film.count - 1, i))
      if (independent) {
        manual(now)
        return
      }
      const t = takePhase(film, requested)
      follow(t)
      manual(t)
    }
    function step(key, text, label, action) {
      const b = document.createElement('button')
      b.dataset.mx = key
      b.textContent = text
      b.setAttribute('aria-label', label)
      b.onclick = action
      line.append(b)
    }
    step('prevFrame', '−1', tr('上一帧', 'Previous frame'), () => jump(cursor() - 1))
    for (const [i, cn, en] of frames) step('frame' + i, tr(cn, en), tr(cn, en), () => jump(i))
    step('nextFrame', '+1', tr('下一帧', 'Next frame'), () => jump(cursor() + 1))
    play.after(line)
    if (independent) {
      const slider = document.createElement('input')
      slider.type = 'range'
      slider.min = 0
      slider.max = film.count - 1
      slider.step = 1
      slider.value = 0
      slider.dataset.mx = 'clipTime'
      slider.setAttribute('aria-label', tr('独立录像帧', 'Separate film frame'))
      slider.style.cssText =
        'position:absolute;bottom:22px;width:88%;left:6%;height:21px;margin:0;accent-color:#ffcf8a;cursor:ew-resize'
      badge.style.letterSpacing = '.06em'
      badge.style.top = '6px'
      out.style.bottom = '4px'
      el.style.top = '23px'
      el.style.height = 'calc(100% - 69px)'
      slider.oninput = () => jump(+slider.value)
      wrap.append(slider)
      mark = (i) => {
        slider.value = i
        slider.setAttribute('aria-valuetext', i + 1 + ' / ' + film.count)
      }
    }
    if (traces[id]) {
      const { pixels, peakTenths } = traces[id]
      const max = Math.max(...pixels),
        n = pixels.length
      const meter = document.createElement('div')
      meter.className = 'mx-meter'
      const hint = tr(
        '实拍帧 · 亮区为灰度超过 236 的像素数，音量为每帧对应的单声道采样峰值。',
        'Film frame · Pixels above 236 in 8-bit grey and mono sample peak per frame.',
      )
      meter.title = hint
      const lineFor = (values) => values.map((v, i) => i + ' ' + v.toFixed(2)).join(' L')
      meter.innerHTML =
        '<div><b></b><b></b></div><svg aria-hidden="true" viewBox="0 0 ' +
        (n - 1) +
        ' 68" preserveAspectRatio="none"><path fill="#ffc47a2e" stroke="#ffcb87" d="M' +
        lineFor(pixels.map((y) => 32 - (y / max) * 29)) +
        ' V32 H0 Z"/><path fill="#6aebe537" stroke="#6aebe5" d="M' +
        lineFor(peakTenths.map((y) => 66 - Math.max(0, 1 + y / 600) * 29)) +
        ' V66 H0 Z"/></svg><i></i><input type="range" min="0" max="' +
        (n - 1) +
        '" step="1" aria-label="' +
        hint +
        '">'
      const slider = meter.querySelector('input'),
        tick = meter.querySelector('i')
      const [light, sound] = meter.querySelectorAll('b')
      slider.oninput = () => jump(+slider.value)
      wrap.classList.add('mx-scored')
      wrap.append(meter)
      mark = (i) => {
        slider.value = i
        slider.setAttribute('aria-valuetext', i + 1 + ' / ' + n)
        light.textContent = tr('亮区 ', 'Glare ') + pixels[i] + ' px'
        sound.textContent = tr('声峰 ', 'Peak ') + (peakTenths[i] / 10).toFixed(1) + ' dBFS'
        tick.style.left = (100 * i) / (n - 1) + '%'
      }
    }
    if (id === 19) {
      const note = document.createElement('p')
      note.className = 'mx-warning'
      note.textContent = tr(
        '实拍第 22 帧有初闪，第 178 帧出现声峰。模型的晚段爆闪与声峰对齐，两种峰值相隔 6.24 秒。',
        'In this film the flare at frame 22 precedes the audio peak at frame 178 by 6.24 s. The model’s late flash aligns with sound.',
      )
      line.after(note)
    }
  }
  function label() {
    if (play)
      play.innerHTML =
        icon(playing ? 'Pause' : audio ? 'Volume2' : 'Play') + (playing ? tr('暂停实拍', 'Pause film') : name)
  }
  function stop() {
    if (playing) {
      // Freeze at the last pair shown together. Advancing the clock on a
      // pause event can otherwise move the model by a frame after the click.
      el.pause()
      if (index >= 0 && !el.ended) el.currentTime = (index + 0.45) / film.fps
    }
    playing = false
    if (film) el.muted = true
    label()
  }
  function manual(t) {
    now = t
    if (!active || failed || playing) return
    if (!film) {
      const next = id === 51 ? 0 : t < 0.21 ? 0 : t < 0.59 ? 1 : 2
      if (next !== index) {
        el.src = photos[id][next]
        if (id === 83)
          zone.querySelector('a').href = ref.replace('.101_', '.' + ['001', '002', '101'][next] + '_')
        el.alt = tr('形态对照照片', 'Morphology reference')
        index = next
      }
      out.textContent = tr('独立照片 ', 'Still ') + (next + 1) + ' / ' + photos[id].length
      return
    }
    const i = independent ? requested : nearest(film, t)
    mark(i)
    const outside = !independent && (t < film.keys[0][1] || t > film.keys.at(-1)[1])
    if (i !== index && el.readyState >= 1 && !el.seeking) {
      index = i
      el.currentTime = (i + 0.45) / film.fps
    }
    out.textContent =
      (outside ? tr('片段外 · 边界帧 ', 'Outside clip · End frame ') : '') + (i + 1) + ' / ' + film.count
  }
  function frame() {
    if (!playing) return
    const i = Math.min(film.count - 1, Math.floor(el.currentTime * film.fps))
    if (i !== index) {
      index = i
      if (independent) requested = i
      else {
        now = takePhase(film, i)
        follow(now)
      }
    }
    mark(i)
    out.textContent = i + 1 + ' / ' + film.count + (cut ? tr(' · 节选', ' · Cut') : '  ·  1×')
  }
  el.onerror = () => {
    failed = true
    stop()
    out.textContent = tr('本机无法解码，切回模拟继续', 'Cannot decode here. Switch to model.')
    if (play) play.disabled = true
  }
  if (film) {
    el.playsInline = true
    el.preload = 'metadata'
    el.muted = true
    el.volume = 0.55
    el.onloadedmetadata = el.onseeked = () => manual(now)
    el.onended = () => {
      frame()
      stop()
    }
    play.onclick = async () => {
      if (playing) {
        stop()
        return
      }
      pause()
      if (index < 0 || index >= film.count - 1) el.currentTime = 0
      el.muted = !audio
      playing = true
      index = -1
      label()
      try {
        await el.play()
      } catch (e) {
        if (e.name !== 'AbortError') {
          stop()
          out.textContent = tr('请再次点击播放', 'Tap to retry')
        }
      }
    }
  }
  toggle.onclick = () => {
    pause()
    active = !active
    toggle.setAttribute('aria-pressed', active)
    toggle.textContent = active
      ? tr('返回模拟', 'Back to model')
      : film
        ? tr('实拍对照', 'View film')
        : tr('实物对照', 'View photo')
    toggle.setAttribute('aria-label', toggle.textContent)
    zone.hidden = wrap.hidden = !active
    for (const e of deck.querySelectorAll('.mw-photo,.mx-lens,.mw-legend')) e.inert = active
    if (active) {
      if (film && !loaded) {
        el.src = cut?.src || source[1]
        loaded = true
      }
      manual(now)
    }
  }
  label()
  return {
    stop,
    manual,
    frame,
    independent,
    get active() {
      return active
    },
    get playing() {
      return playing
    },
    dispose() {
      stop()
      el.onerror = el.onloadedmetadata = el.onended = el.onseeked = null
      if (film && loaded) {
        el.removeAttribute('src')
        el.load()
      }
    },
  }
}
