import { license } from './catalog.js'
import sb from './precipitate.jpg?url'
import melt from './bi-001.jpg?url'
import skin from './bi-002.jpg?url'
import step from './bi-101.jpg?url'
import { shotNotes } from '../reviewShots.js'
import { tr } from '../i18n/index.js'
import { takePhase } from './catalog.js'
import { studioShots } from './studio.js'
import measured from './studio-luma.json'

// Online films remain on the publishers' own players. No request before a
// deliberate click. All locations and meter readings also work offline.
const lore = 'https://lorewoodworkshop.com/bismuth#page-section-61c557c4cb90aa080e9da9f2'
const cz = 'https://studiumchemie.cz/experiment/srazeni-sulfidu-kovu/'
const press = (el, on) => el.setAttribute('aria-pressed', String(on))
const stamp = (s) => Math.floor(s / 60) + ':' + (s % 60).toFixed(3).padStart(6, '0')
export function sourcePanel({ z, menu, duo, view, film, source, external, rows }) {
  const bi = z === 83
  const url = 'https://www.bilibili.com/video/' + external[0] + '/?t=' + Math.floor(rows[0].second)
  const primary = {
    name: external[1],
    url,
    embed:
      'https://player.bilibili.com/player.html?bvid=' +
      external[0] +
      '&page=1&t=' +
      Math.floor(rows[0].second) +
      '&autoplay=0&danmaku=0',
    note: bi
      ? tr(
          '俯拍提晶。观察夹钳贴近液面、晶体出液与变色。',
          'Overhead view. Watch the tongs approach the surface, then the changing colours on withdrawal.',
        )
      : tr(
          '试管中的橙色硫化锑。注意下层团聚、管壁残留和末段的切镜。',
          'Orange antimony sulfide in a test tube. Follow clumping, wall deposits and the cut to a close-up.',
        ),
    marks: bi
      ? [
          [35, '夹持', 'Grip'],
          [208, '出液', 'Lift'],
          [488, '变色', 'Colour'],
        ]
      : [
          [0, '团聚', 'Clumps'],
          [152, '沉降', 'Settling'],
          [280, '挂壁', 'Wall'],
        ],
  }
  const extra = bi
    ? {
        name: 'Lorewood Workshop',
        url: lore,
        embed: lore,
        studio: true,
        note: tr(
          '约 4–7 秒提晶，27.66 秒切镜。工作室网页可向上滚动查看视频，默认静音。',
          'Lift at 4–7 s, cut at 27.66 s. Scroll up on the workshop page to see the muted film.',
        ),
        marks: [
          [164, '出液', 'Lift'],
          [491, '转面', 'Turn'],
          [1048, '晶阶', 'Steps'],
        ],
      }
    : {
        name: tr('查理大学 · 自然科学学院', 'Charles University · Faculty of Science'),
        url: cz,
        note: tr(
          '课程演示多种金属硫化物，前面的黄色沉淀是硫化镉。按橙色沉淀对照。校方注明影片无声，本段仅设模拟动作。',
          'The yellow precipitate is cadmium sulfide. Look for orange antimony sulfide. The course lists the film as silent. Model landmarks only.',
        ),
        marks: [
          [0.26, '絮团', 'Floc'],
          [0.41, '翻卷', 'Plume'],
          [0.69, '沉降', 'Settling'],
        ],
      }
  const base = 'https://commons.wikimedia.org/wiki/File:'
  const biPlate = (n, src, phase, zh, en, angle) => ({
    url: base + 'Cristalizaci%C3%B3n_de_bismuto.' + n + '_-_Santiago.jpg',
    src,
    phase,
    title: tr(zh, en),
    angle,
  })
  const plate = {
    name: bi ? 'Fernando Losada Rodríguez' : 'Johannes Schneider',
    note: bi
      ? tr(
          '三张独立照片。前两张拍摄相隔 19 秒，末张为成晶特写。模型展示相近形态。点击照片放大。',
          'Three stills. The first two were taken 19 seconds apart. The last shows a finished crystal. The model shows related forms. Tap to enlarge.',
        )
      : tr(
          '不同反应条件下的橙色硫化锑沉淀。对照液体颜色与厚薄，照片不用于反应计时。点击照片放大。',
          'Orange antimony sulfide precipitated under different conditions. Compare colour and density only. Tap to enlarge.',
        ),
    photos: bi
      ? [
          biPlate('001', melt, 0.062, '熔池', 'Melt', [1.64, 0, -0.16, 0.48]),
          biPlate('002', skin, 0.26, '表面膜', 'Surface film', [1.55, 0, -0.12, 0.91]),
          biPlate('101', step, 0.88, '晶阶', 'Steps', [2.27, 0, 0.17, -0.19]),
        ]
      : [
          {
            src: sb,
            title: tr('橙色沉淀', 'Precipitate'),
            phase: 0.571,
            angle: [2.37, 0, -0.19, 0],
            url: base + 'Orangenes_Antimonsulfid_(Sb2S3)_f%C3%A4llt_beim_Ans%C3%A4uern_der_Arsengruppe_aus.jpg',
          },
        ],
  }
  const outer = document.createElement('section')
  outer.className = 'publisher'
  outer.innerHTML = `<div class="publisher-choices">
    <button>${tr('归档原片', 'Archive film')}</button>
    <button>${bi ? tr('工作室侧光', 'Studio light') : tr('大学演示', 'University')}</button>
    <button class="publisher-photos">${tr('离线实拍照片', 'Offline photos')}</button><span></span><button class="publisher-open"></button></div>
    <p></p><div class="publisher-marks"></div>
    <div class="pub-timeline"><button class="publisher-play"></button><input type="range" min="0" step="1" aria-label="${tr('按原片时间查看模拟', 'Model at film time')}"><output></output></div>
    <small>${tr('原片请点左下角播放。两边独立计时，进度条只控制模拟。', 'Press play in the film at lower left. The slider controls only the model.')}</small>`
  const q = (sel) => outer.querySelector(sel)
  const open = q('.publisher-open')
  const marks = q('.publisher-marks')
  const slider = q('input')
  const [main, other, photos] = outer.querySelectorAll('.publisher-choices button')
  let frame,
    position = 0,
    ref,
    shotId
  const play = q('.publisher-play')
  let loop = 0
  function pause() {
    if (loop) cancelAnimationFrame(loop)
    loop = 0
    play.textContent = tr('播放模拟', 'Play model')
    press(play, false)
  }
  play.onclick = () => {
    if (loop) return pause()
    const last = +slider.max
    const from = +slider.value === last ? 0 : +slider.value
    const now = performance.now()
    const fps = ref.studio ? 30000 / 1001 : (rows.length - 1) / (rows.at(-1).second - rows[0].second)
    const tick = (t) => {
      if (document.hidden) return pause()
      const i = Math.min(last, from + Math.floor((Math.max(0, t - now) * fps) / 1000))
      if (i !== +slider.value) pose(i)
      if (i === last) return pause()
      loop = requestAnimationFrame(tick)
    }
    loop = requestAnimationFrame(tick)
    play.textContent = tr('暂停模拟', 'Pause model')
    press(play, true)
  }
  function close() {
    pause()
    if (frame) {
      frame.remove()
      frame = null
      duo.classList.add('solo')
      view?.resize()
    }
    open.textContent = tr('联网看原片', 'Open online')
    open.setAttribute('aria-expanded', 'false')
  }
  open.onclick = () => {
    if (frame) return close()
    pause()
    if (ref === primary) pose(0)
    frame = document.createElement('iframe')
    frame.title = ref.name
    frame.className = 'publisher-film'
    frame.allowFullscreen = true
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox',
    )
    frame.src = ref.embed
    film.after(frame)
    duo.classList.remove('solo')
    open.textContent = tr('关闭原片', 'Close film')
    open.setAttribute('aria-expanded', 'true')
    view?.resize()
  }
  function pose(idx) {
    let sec, values, camera, id
    if (ref.studio) {
      const shot = idx < studioShots[1].first ? studioShots[0] : studioShots[1]
      id = shot.id
      position = takePhase(shot, idx - shot.first)
      sec = ((idx + 1) * 1001) / 30000
      values = measured[id][idx - shot.first]
      camera = shot.camera
    } else if (ref === plate) {
      id = 'plate-' + idx
      const entry = plate.photos[idx]
      camera = entry.angle
      position = entry.phase
      q('.publisher-choices span').innerHTML =
        source(plate.name, entry.url) + ' · ' + source('CC BY-SA 4.0', license)
      frame.querySelector('img').src = entry.src
      frame.querySelector('img').alt = entry.title
      frame.querySelector('figcaption').textContent = tr('实拍照片 · ', 'Photo · ') + entry.title
      press(frame.querySelector('button'), false)
      frame.querySelector('img').style.transformOrigin = '50% 50%'
    } else if (ref === primary) {
      const r = rows[idx]
      id = bi ? '6' : idx >= 280 ? '5b' : '5'
      camera = shotNotes()[id].camera
      position = r.phase
      sec = r.second
    } else {
      id = 'course'
      position = idx
    }
    if (sec != null) {
      slider.value = String(idx)
      q('output').textContent =
        idx +
        1 +
        ' / ' +
        (+slider.max + 1) +
        ' · ' +
        stamp(sec) +
        (values
          ? ' · ' +
            tr('亮度 实拍 ', 'Y Film ') +
            values[0].toFixed(1) +
            tr(' / 模拟 ', ' / Model ') +
            values[1].toFixed(1)
          : '')
    }
    for (const [j, button] of [...marks.children].entries()) press(button, ref.marks[j][0] === idx)
    if (view) {
      if (shotId !== id) {
        view.reset()
        const [zoom, x, y, tilt = 0] = camera || [1, 0, 0, 0]
        view.pivot.rotation.set(tilt, 0, 0)
        view.zoom = view.targetZoom = view.camera.zoom = zoom
        view.camera.position.set(x, y, 5)
        view.camera.updateProjectionMatrix()
        shotId = id
      }
      view.model.setStudio?.(!!ref.studio)
      view.onTime = () => position
      view.model.seek(position)
      view.dirty = true
    }
  }
  plate.marks = plate.photos.map(({ title }, i) => [i, title, title])
  photos.onclick = () => select(plate)
  function select(f) {
    close()
    q('small').hidden = f !== primary
    ref = f
    press(main, f === primary)
    press(other, f === extra)
    press(photos, f === plate)
    if (f === plate) {
      frame = document.createElement('figure')
      frame.className = 'take-photo'
      frame.innerHTML = `<button aria-label="${tr('放大实拍照片', 'Zoom photograph')}"><img alt=""></button><figcaption></figcaption>`
      const btn = frame.querySelector('button')
      const pan = (e) => {
        if (!e.clientX && !e.clientY) return
        const r = btn.getBoundingClientRect()
        frame.querySelector('img').style.transformOrigin =
          (100 * (e.clientX - r.left)) / r.width + '% ' + (100 * (e.clientY - r.top)) / r.height + '%'
      }
      btn.onclick = (e) => {
        pan(e)
        press(btn, btn.getAttribute('aria-pressed') !== 'true')
      }
      btn.onpointermove = pan
      film.after(frame)
      duo.classList.remove('solo')
      view?.resize()
    }
    q('.publisher-choices span').innerHTML = source(f.name, f.url)
    q('p').textContent = f.note
    open.hidden = !f.embed
    q('.pub-timeline').hidden = !f.embed
    slider.max = String(f.studio ? studioShots.at(-1).end - 1 : rows.length - 1)
    marks.replaceChildren()
    for (const [i, cn, en] of f.marks) {
      const button = document.createElement('button')
      button.textContent = tr(cn, en)
      button.onclick = () => {
        pause()
        pose(i)
      }
      marks.append(button)
    }
    pose(f === primary ? 0 : f.marks[0][0])
  }
  slider.oninput = () => {
    pause()
    pose(+slider.value)
  }
  main.onclick = () => select(primary)
  other.onclick = () => select(extra)
  menu.before(outer)
  select(primary)
  const reset = () => {
    close()
    view?.model.setStudio?.(false)
  }
  return {
    hide() {
      reset()
      outer.hidden = true
    },
    destroy() {
      reset()
      outer.remove()
    },
  }
}
