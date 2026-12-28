import { shelf } from './shelf.js'
import { shotNotes } from '../reviewShots.js'
import { sourcePanel } from './sources.js'
import { filmSound } from './sound.js'
import { tr } from '../i18n/index.js'
import { takes, takePhase, license } from './catalog.js'
import signals from './signals.json'
import './player.css'
const clips = import.meta.glob('./*.mp4', { eager: true, import: 'default', query: '?url' })
const stamp = (s) => Math.floor(s / 60) + ':' + (s % 60).toFixed(3).padStart(6, '0')
const pressed = (b, on) => b.setAttribute('aria-pressed', String(on))

// Reuse the study's WebGL context. The new decoder exists only while the extra tab is open.
export function addTakes({ box, z, view, nav, icon, restore, enter, sections, external }) {
  const collection = takes.filter((t) => t.z === z)
  const archive = !collection.length
  const allowFile = z !== 12 && z !== 19
  const tab = document.createElement('button')
  tab.textContent = archive ? tr('原片与对齐', 'Source film') : tr('补充实拍', 'More film')
  tab.className = 'take-tab'
  pressed(tab, false)
  nav.lastElementChild.before(tab)
  const [normal, review] = nav.children
  const native = box.querySelector('video')
  const caption = box.querySelector('figcaption')
  const film = native.parentElement
  const duo = film.parentElement
  let destroy,
    selected = 0
  const stop = () => {
    destroy?.()
    destroy = null
  }
  normal.onclick = () => {
    stop()
    restore()
  }
  review.onclick = () => {
    if (destroy) normal.click()
    enter()
  }
  tab.onclick = () => {
    if (destroy) return
    normal.click()
    enter(true)
    pressed(tab, true)
    pressed(review, false)
    box.classList.add('taking')
    const controls = document.createElement('section')
    controls.className = 'take-panel'
    duo.after(controls)
    const video = document.createElement('video')
    video.playsInline = true
    video.className = 'take-film'
    video.muted = true
    video.volume = 0.36
    let localFile = archive,
      library,
      alignment,
      picker,
      savedStart,
      captionNode,
      defaultHelp
    const track = filmSound(video, localFile)
    video.preload = 'auto'
    native.after(video)
    const menu = document.createElement('div')
    menu.className = 'take-menu'
    duo.before(menu)

    let publisher
    const btn = (id, name, html = name) =>
      `<button class="tk-${id}" aria-label="${name}" title="${name}">${html}</button>`
    controls.innerHTML = `<div class="take-tools">
 ${btn('play', tr('播放', 'Play'), icon('Play'))}
 ${btn('prev', tr('上一帧', 'Previous frame'), icon('ChevronLeft'))}
 ${btn('next', tr('下一帧', 'Next frame'), icon('ChevronRight'))}
 <span class="tk-index"></span>
 ${btn('rate', tr('播放速度', 'Playback speed'), '1×')}
 ${btn('audio', tr('片中原声', 'Film audio'))}
 </div>
 <div class="tk-track"><svg aria-hidden="true" viewBox="0 0 1000 42" preserveAspectRatio="none"></svg><i></i><input type="range" min="0" step="1" value="0" aria-label="${tr('实拍帧', 'Film frame')}"></div>
 <div class="tk-info"><span></span><time></time></div>
 <div class="tk-cues"></div><p></p><div class="tk-credit"></div>`
    const q = (s) => controls.querySelector(s)
    const play = q('.tk-play'),
      slider = q('input'),
      sound = q('.tk-audio'),
      info = q('.tk-info span')
    let current = 0,
      t,
      phase = 0,
      raf = 0,
      callback = 0,
      objectURL,
      origin = 0
    const cancel = () => {
      cancelAnimationFrame(raf)
      if (callback) video.cancelVideoFrameCallback(callback)
      callback = raf = 0
    }
    function state() {
      const paused = video.paused
      const name = paused ? tr('播放', 'Play') : tr('暂停', 'Pause')
      play.title = name
      play.setAttribute('aria-label', name)
      play.innerHTML = icon(paused ? 'Play' : 'Pause')
      if (view) view.playing = !paused
      const canListen = localFile || t.gain != null
      const filmName = localFile ? tr('本地视频', 'Local file') : tr('实拍', 'Film')
      const audioName = localFile
        ? tr('片声', 'Audio')
        : t.narration
          ? tr('讲解', 'Narration')
          : tr('原声', 'Audio')
      sound.title = localFile
        ? tr('本机片声 · 未核实', 'Local audio · Unverified')
        : t.narration
          ? tr('影片英文讲解', 'English narration')
          : tr('片中原声', 'Film audio')
      sound.setAttribute('aria-label', sound.title)
      sound.hidden = !canListen
      sound.innerHTML = icon(!track.on ? 'VolumeX' : 'Volume2') + audioName
      pressed(sound, canListen && track.on)
      caption.textContent =
        filmName +
        ' · ' +
        (canListen
          ? !track.on
            ? tr('已静音', 'Muted')
            : video.playbackRate === 1
              ? audioName
              : tr('慢放', 'Slow')
          : tr('无声', 'Silent'))
    }
    const show = (i) => {
      const last = current
      current = Math.max(0, Math.min(t.count - 1, i))
      if (z === 51 && view && last >= 280 !== current >= 280)
        frameView(shotNotes()[current >= 280 ? '5b' : '5'].camera)
      phase = takePhase(t, current)
      slider.value = String(current)
      q('.tk-track i').style.left = (100 * current) / (t.count - 1) + '%'
      q('.tk-index').textContent = current + 1 + ' / ' + t.count
      q('time').textContent = stamp((current + t.start) / t.fps) + ' · ' + (phase * 100).toFixed(1) + '%'
      // Disabling a focused step button would send subsequent arrow keys to the page.
      if (
        (!current && document.activeElement === q('.tk-prev')) ||
        (current === t.count - 1 && document.activeElement === q('.tk-next'))
      ) {
        play.focus({ preventScroll: true })
      }
      q('.tk-prev').disabled = !current
      q('.tk-next').disabled = current === t.count - 1
      if (view) view.dirty = true
    }
    function frame(sec) {
      const i = Math.floor((sec - origin) * t.fps + 0.0001)
      if (i !== current) show(i)
      if (localFile && i >= t.count - 1) seek(t.count - 1)
    }
    function watch() {
      cancel()
      if (video.paused) return
      track.follow()
      if (video.requestVideoFrameCallback)
        callback = video.requestVideoFrameCallback((_, data) => {
          callback = 0
          if (!video.paused) {
            frame(data.mediaTime)
            watch()
          }
        })
      else
        raf = requestAnimationFrame(() => {
          frame(video.currentTime)
          watch()
        })
    }
    function seek(i) {
      if (!t || play.disabled) return
      video.pause()
      cancel()
      show(i)
      if (video.readyState) video.currentTime = origin + (current + 0.48) / t.fps
    }
    function toggle() {
      if (play.disabled) return
      if (!video.paused) {
        video.pause()
        return
      }
      if (current === t.count - 1) seek(0)
      track.resume()
      video.play().catch((e) => {
        if (e.name !== 'AbortError') q('p').textContent = tr('无法播放这段视频。', 'Unable to play this clip.')
      })
    }
    function onKey(e) {
      if (!t || play.disabled || e.target.matches('.tk-offset input')) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        e.stopPropagation()
        seek({ Home: 0, End: t.count - 1, ArrowLeft: current - 1, ArrowRight: current + 1 }[e.key])
      }
    }
    const source = (name, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`
    function frameView(camera) {
      const [zoom, x, y, tilt = 0] = camera || [1, 0, 0, 0]
      view.reset()
      view.pivot.rotation.set(tilt, 0, 0)
      view.zoom = view.targetZoom = view.camera.zoom = zoom
      view.camera.position.set(x, y, 5)
      view.camera.updateProjectionMatrix()
    }
    function detach() {
      if (objectURL) URL.revokeObjectURL(objectURL)
      objectURL = undefined
      savedStart = undefined
      localFile = archive
      origin = 0
      if (picker) {
        picker.value = ''
        captionNode.textContent = defaultHelp
        library.attach(null)
      }
    }
    function exit() {
      if (archive) {
        normal.click()
        tab.click()
      } else select(selected)
    }
    function attach(file, offset) {
      if (!file) return
      publisher?.hide()
      detach()
      localFile = true
      savedStart = offset
      objectURL = URL.createObjectURL(file)
      captionNode.textContent = file.name
      library.attach(file, () => origin)
      select(selected, true)
    }
    function select(i, own = false) {
      video.pause()
      cancel()
      selected = i
      t = collection[i]
      if (!own) {
        detach()
        library?.set(z + '|' + t.id)
      }
      if (alignment) alignment.hidden = !localFile
      track.reset(localFile)
      video.playbackRate = 1
      q('.tk-rate').textContent = '1×'
      slider.max = t.count - 1
      menu.querySelectorAll('button').forEach((b, j) => pressed(b, j === i))
      if (view) {
        view.model.setBowl?.(t.id === 'k-bowl')
        frameView(t.camera)
        view.model.setND?.(0)
        view.onTime = () => phase
        view.onPlay = toggle
      }
      const values = !localFile && signals[t.id]
      q('.tk-track').classList.toggle('file-track', !values)
      if (values) {
        const width = 1000 / values.length
        q('.tk-track svg').innerHTML = `<path stroke-width="${width * 0.74}" d="${values
          .map((v, j) => {
            const rise = t.gain == null ? v * 0.38 : v * 0.19
            return (
              'M' +
              ((j + 0.5) * width).toFixed(2) +
              ' ' +
              (t.gain == null ? 40 : 21 + rise).toFixed(1) +
              'v-' +
              (t.gain == null ? rise : Math.max(0.9, rise * 2)).toFixed(1)
            )
          })
          .join('')}"/>`
      }
      info.textContent = localFile
        ? tr('归档时间 · 模拟进度', 'Archive · Model')
        : t.gain != null
          ? tr('声峰 · 原片时间 · 模拟进度', 'Peak · Film time · Model')
          : tr('亮度 · 原片时间 · 模拟进度', 'Luma · Film time · Model')
      const cues = q('.tk-cues')
      cues.replaceChildren()
      for (const [k, , cn, en] of t.keys) {
        if (!cn) continue
        const button = document.createElement('button')
        button.textContent = tr(cn, en)
        button.onclick = () => seek(k)
        button.title = stamp((t.start + k) / t.fps)
        cues.append(button)
      }
      q('p').textContent =
        (localFile
          ? tr(
              '请核对实验、版本与起点，文件声轨未经核实。',
              'Check the experiment, cut and start. Soundtrack unverified.',
            )
          : tr(...t.note)) +
        ' ' +
        tr('按现象对齐，模拟时间已重映射。', 'Model time is aligned by visual events.')
      q('.tk-credit').innerHTML = localFile
        ? ''
        : source(t.artist, t.url) +
          ' · ' +
          source(t.licence || 'CC BY-SA 4.0', t.terms || license) +
          ' · ' +
          tr('节选转码', 'Excerpt') +
          (t.filter.startsWith('crop') ? tr('、裁切', ' · Crop') : '') +
          (t.gain != null ? ' · ' + (t.gain > 0 ? '+' : '') + t.gain + ' dB' : '')
      controls.hidden = false
      play.disabled = true
      film.hidden = false
      duo.classList.remove('solo')
      if (view) view.resize()
      state()
      show(0)
      video.src = localFile ? objectURL : clips['./' + t.id + '.mp4']
    }
    video.onloadedmetadata = () => {
      if (localFile) {
        const len = t.count / t.fps
        origin = video.duration >= (t.start + t.count - 1) / t.fps ? t.start / t.fps : 0
        if (video.duration < len - 0.02) {
          q('p').textContent = tr('视频短于本段，无法同步。', 'This file is shorter than the selected shot.')
          play.disabled = true
          film.hidden = true
          duo.classList.add('solo')
          return
        }
        const offset = q('.tk-offset input')
        const last = Math.max(0, video.duration - len)
        offset.max = String(last)
        const anchor = (next) => {
          origin = Math.max(0, Math.min(last, next))
          offset.value = origin.toFixed(4)
          seek(current)
        }
        anchor(savedStart ?? origin)
        library.ready()
        offset.onchange = () => anchor(+offset.value)
        q('.tk-minus').onclick = () => anchor(origin - 1 / t.fps)
        q('.tk-plus').onclick = () => anchor(origin + 1 / t.fps)
        q('.tk-auto').onclick = () => anchor(t.start / t.fps <= last + 0.02 ? t.start / t.fps : 0)
        if (origin === 0)
          q('p').textContent = tr(
            '按本段第一帧起算，请核对片头。片声来源未核实。',
            'Aligned from the first frame of this file. Check the cut. Soundtrack unverified.',
          )
      }
      play.disabled = false
      seek(current)
    }
    video.ontimeupdate = () => {
      if (!video.paused && !video.seeking && Math.abs((video.currentTime - origin) * t.fps - current) > 2)
        frame(video.currentTime)
    }
    video.onplay = video.onplaying = () => {
      state()
      watch()
    }
    video.onpause = () => {
      if (!video.paused) return
      track.stop()
      cancel()
      state()
    }
    video.onended = () => {
      show(t.count - 1)
      state()
    }
    video.onerror = () => {
      play.disabled = true
      q('p').textContent = tr('无法解码视频。', 'Cannot decode video.')
    }
    play.onclick = video.onclick = toggle
    q('.tk-prev').onclick = () => seek(current - 1)
    q('.tk-next').onclick = () => seek(current + 1)
    q('.tk-rate').onclick = (e) => {
      video.playbackRate = video.playbackRate === 1 ? 0.5 : video.playbackRate === 0.5 ? 0.25 : 1
      track.follow()
      state()
      e.currentTarget.textContent = video.playbackRate + '×'
    }
    sound.onclick = () => {
      track.toggle()
      state()
    }
    video.onwaiting = video.onseeking = () => track.stop()
    video.onseeked = () => track.follow()
    slider.oninput = () => seek(+slider.value)
    box.addEventListener('keydown', onKey, true)
    if (allowFile) {
      const rows = sections.flatMap((s) => s.rows)
      const fps = (rows.length - 1) / (rows.at(-1).second - rows[0].second)
      if (archive)
        collection.push({
          camera: shotNotes()[sections[0].id].camera,
          id: 'own',
          count: rows.length,
          fps,
          start: rows[0].second * fps,
          gain: 0,
          keys: rows.map(({ phase }, i) => [i, phase]),
          note: [
            '本地影片按原片时间码对齐，声轨来源未核实。',
            'Your file is aligned to the original timecode. Its soundtrack is unverified.',
          ],
        })
      controls.hidden = true
      const localMenu = archive ? menu : document.createElement('div')
      localMenu.className = 'take-menu archive-picker'
      controls.after(localMenu)
      if (archive) {
        const url = 'https://www.bilibili.com/video/' + external[0] + '/?t=' + Math.floor(rows[0].second)
        menu.classList.add('archive-picker')
        menu.innerHTML = `<label>${tr('载入本机原片', 'Choose local film')}<input type="file" accept="video/*" aria-label="${tr('选择原片', 'Select film')}"></label><span>${source(external[1], url)} · ${stamp(rows[0].second)} – ${stamp(rows.at(-1).second)}<br><output>${tr('支持同版完整影片或节选，文件只在本机播放。', 'Use the full archive film or an excerpt. Your file stays on this device.')}</output></span>`
        publisher = sourcePanel({ z, menu, duo, view, film, source, external, rows })
      } else {
        localMenu.innerHTML = `<label>${tr('载入本机有声原片', 'Open local film with audio')}<input type="file" accept="video/*" aria-label="${tr('选择原片', 'Select film')}"></label><span><output>${tr('请选择当前镜头的同版影片或节选。音轨待核实。', 'Use the matching film or excerpt for this shot. Audio unverified.')}</output></span>`
      }
      picker = localMenu.querySelector('input')
      captionNode = localMenu.querySelector('output')
      defaultHelp = captionNode.textContent
      library = shelf(localMenu, { load: attach, exit })
      if (archive) library.set(z + '|own')
      alignment = document.createElement('div')
      alignment.className = 'tk-offset'
      alignment.innerHTML = `<label>${tr('本地片头偏移（秒）', 'File start (s)')} <input type="number" value="0" step="any" min="0"></label>
        ${btn('minus', tr('原片提前一帧', 'Film one frame earlier'), '−1')}
        ${btn('plus', tr('原片延后一帧', 'Film one frame later'), '+1')}
        ${btn('auto', tr('自动对齐', 'Auto align'))}`
      controls.append(alignment)
      picker.onchange = (e) => attach(e.target.files[0])
    }
    if (!archive) {
      collection.forEach(({ title }, i) => {
        const b = document.createElement('button')
        b.textContent = tr(...title)
        b.onclick = () => select(i)
        menu.append(b)
      })
      if (collection.length === 1) menu.hidden = true
      select(selected)
    }
    destroy = () => {
      box.removeEventListener('keydown', onKey, true)
      cancel()
      video.onwaiting =
        video.onseeking =
        video.onseeked =
        video.ontimeupdate =
        video.onplaying =
        video.onplay =
        video.onpause =
        video.onended =
        video.onloadedmetadata =
        video.onerror =
          null
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
      track.destroy()
      view?.model.setBowl?.(false)
      if (objectURL) URL.revokeObjectURL(objectURL)
      library?.destroy()
      picker?.closest('.archive-picker')?.remove()
      if (archive) {
        film.hidden = true
        duo.classList.add('solo')
        collection.length = 0
      }
      publisher?.destroy()
      controls.remove()
      menu.remove()
      pressed(tab, false)
      box.classList.remove('taking')
    }
  }
  return stop
}
