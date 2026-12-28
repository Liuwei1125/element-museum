import { tr, nameOf, exhibit, demo } from '../i18n/index.js'
import { photos } from '../specimen-photos.js'
import { elements } from '../data/elements.ts'
import rights from '../witness/rights.js'
import { samples, movies, edition } from './catalog.js'
import { deal, cues, journal, summarize } from './session.js'
import './trials.css'
const models = import.meta.glob('./*.webp', { eager: true, import: 'default' })
const footage = import.meta.glob('./*.mp4', { eager: true, import: 'default', query: '?url' })
const book = journal()
const typeName = (kind) =>
  ({
    still: tr('标本全貌', 'Full view'),
    macro: tr('微距切片', 'Close-up'),
    motion: tr('动态影像', 'Motion'),
    inspection: tr('自由观察', 'Inspection'),
  })[kind]
const choiceName = (answer) =>
  ({ real: tr('实拍', 'Real'), model: tr('模拟', 'Rendered'), unsure: tr('难判断', 'Unsure') })[answer]
const cueName = (cue) =>
  ({
    shape: tr('轮廓', 'Shape'),
    texture: tr('纹理', 'Texture'),
    light: tr('光影', 'Lighting'),
    focus: tr('景深', 'Focus'),
    motion: tr('运动', 'Motion'),
    context: tr('背景', 'Setting'),
  })[cue]
const title = (r) => (r.kind === 'motion' || r.lab ? demo(r.z).title : nameOf(elements[r.z - 1]))
const videoNames = {
  47: ['银晶生长', 'Silver crystal growth'],
  50: ['锡晶析出', 'Tin crystals'],
  10: ['等离子球', 'Plasma globe'],
}
const pad = (n) => String(n).padStart(2, '0')
const ext = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`

function credit(row) {
  const { z, kind } = row
  if (kind === 'motion') {
    const a = rights[z]
    const t = a.video[0] + movies.find((m) => m.z === z).first / 24
    return `${ext(a.url, a.artist)} · ${ext('https://creativecommons.org/licenses/' + a.lic + '/', 'CC ' + a.lic.toUpperCase().replace('/', ' '))} · ${t.toFixed(2)}–${(t + 3).toFixed(2)} s<br>${tr('实拍有裁切、转码和静音。两侧机位与放大倍率不同，只比较现象。', 'Cropped, transcoded and muted. Compare the phenomenon only. Framing and magnification differ.')}`
  }
  const a = photos[z]
  return `${tr(a.title, exhibit(z)[4])} · ${ext(a.url, a.credit)} · ${ext(a.licenseUrl, a.license)}<br>${tr('同类样品，独立取景。照片经裁切、缩放。', 'Similar samples framed separately. Photo cropped and resized.')}`
}

function stats(rows) {
  return summarize(rows)
    .map(
      (s) =>
        `<li><b>${typeName(s.kind)}</b><span>${tr('辨对', 'Correct')} ${s.correct}/${s.total}　${tr('难判断', 'Unsure')} ${s.unsure}</span><span>${tr('将模拟看作实拍', 'Renders judged real')} ${s.renders ? s.mistaken + '/' + s.renders : '—'}</span></li>`,
    )
    .join('')
}

// Use equal display dimensions and filtering for both sources. The alternate side
// is only inserted after the observer has committed a response.
function drawStill(canvas, question, source) {
  const { z, kind } = question
  const image = new Image()
  const macro = kind === 'macro'
  const { width: w, height: h } = Object.assign(canvas, { width: 480, height: macro ? 480 : 360 })
  image.src = source === 'model' ? models['./' + z + '.webp'] : photos[z].src
  return image.decode().then(() => {
    const ctx = canvas.getContext('2d')
    const [x, y, crop] = macro ? samples.find((s) => s.z === z)[source] : [0.5, 0.5, 1]
    const sw = Math.min(image.width, (image.height * w) / h) * crop
    const sh = (sw * h) / w
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(
      image,
      Math.min(image.width - sw, Math.max(0, x * image.width - sw / 2)),
      Math.min(image.height - sh, Math.max(0, y * image.height - sh / 2)),
      sw,
      sh,
      0,
      0,
      w,
      h,
    )
  })
}
export function trials(icon, viewer, z, lab, visit) {
  if (document.querySelector('#trials')) return
  if (viewer) viewer.holdFrame = true
  const win = document.createElement('dialog')
  win.id = 'trials'
  win.setAttribute('aria-labelledby', 'trial-title')
  document.body.append(win)
  const $ = (s) => win.querySelector(s)
  let deck = [],
    results = [],
    current,
    cleanup
  const storage = () =>
    book.persistent
      ? tr('最近 240 条记录仅存于本机，可导出。', 'The latest 240 entries stay on this device.')
      : tr('存储不可用，关闭网页前请导出。', 'Storage unavailable. Export before leaving.')
  function template(heading, content, section = '') {
    cleanup?.()
    cleanup = null
    win.innerHTML = `<div class="trial-head"><div><small>FIELD NOTES　/　${edition}　${section}</small><h2 id="trial-title" tabindex="-1">${heading}</h2></div>
   <button data-step="exit" aria-label="${tr('关闭', 'Close')}">${icon('X')}</button></div>${content}`
    win.scrollTop = 0
    if (win.open) $('#trial-title').focus({ preventScroll: true })
  }
  const btn = (step, txt, cl = '') => `<button class="${cl}" data-step="${step}">${txt}</button>`
  function home() {
    const card = (k, n, t, img) =>
      `<button data-mode="${k}"><img src="${img}" alt=""><small>0${n}　•　${k === 'motion' ? '03' : '06'} ${tr('题', 'ITEMS')}</small><strong>${typeName(k)}</strong><span>${t} ${icon('ArrowUpRight')}</span></button>`
    template(
      tr('实拍，还是模拟？', 'Real or rendered?'),
      `<p class="trial-guide">${tr('每题只给一个画面。先凭直觉判断，再与另一侧对照。', 'Judge one image at a time. Reveal its counterpart after each pick.')}</p>
    <div class="trial-modes">
    ${card('still', 1, tr('看形态与反光', 'Shape and reflections'), photos[78].src)}
    ${card('macro', 2, tr('看表面与焦点', 'Surface and focus'), photos[53].src)}
    ${card('motion', 3, tr('看三秒无声短片', 'Silent 3 s clips'), photos[10].src)}
    </div>
    <div class="trial-foot">${btn('mix', icon('Shuffle') + tr('混合盲测 · 6 题', 'Mixed round · 6'), 'primary-trial')}
    ${viewer ? btn('inspect', icon('Scan') + tr('标记当前视角', 'Mark current view')) : ''}
    ${btn('log', icon('History') + tr('观察记录', 'Journal') + '　' + book.records.length)}</div>
    <p class="trial-guide">${storage()} ${tr('封面图不参与答题。', 'Cover images are separate from the questions.')}</p>
    <details class="trial-covers"><summary>${tr('封面署名', 'Cover credits')}</summary>
    ${[78, 53, 10].map((z) => ext(photos[z].url, photos[z].credit) + ' · ' + ext(photos[z].licenseUrl, photos[z].license === '公有领域' ? tr('公有领域', 'Public domain') : photos[z].license)).join('<br>')}</details>`,
    )
  }
  function history() {
    const rows = book.records
    const tests = rows.filter((r) => r.edition === edition)
    template(
      tr('观察记录', 'Observation journal'),
      `<p class="trial-guide">${storage()} ${tr('按题型统计本版判断，重复作答也计入。', 'Counts include repeated answers to this edition.')}</p>
    <ul class="trial-stats">${stats(tests)}</ul>
    <div class="trial-foot">${btn('home', icon('ChevronLeft') + tr('返回', 'Back'))}
    ${rows.length ? btn('export', tr('导出 JSON', 'Export JSON'), 'primary-trial') + btn('clear', tr('清空记录', 'Clear journal')) : ''}</div>
    <section class="trial-log"></section>`,
    )
    const list = $('.trial-log')
    if (!rows.length)
      list.textContent = tr(
        '还没有记录。你可以先标记一处画面细节。',
        'No entries yet. Try marking a detail in the current view.',
      )
    rows
      .slice()
      .reverse()
      .forEach((r, i) => {
        const row = document.createElement('button')
        row.dataset.record = rows.length - 1 - i
        const titleLine = document.createElement('b')
        titleLine.textContent = typeName(r.kind) + '　' + title(r)
        const details = document.createElement('span')
        details.textContent = [
          r.choice ? choiceName(r.choice) + ' → ' + choiceName(r.source) : '',
          ...r.cues.map(cueName),
          r.frame != null ? 'F' + pad(r.frame + 1) : '',
          r.mark ? tr('已标记', 'Marked') : '',
          r.note,
        ]
          .filter(Boolean)
          .join(' · ')
        row.append(titleLine, details)
        const date = document.createElement('small')
        date.textContent = new Date(r.at).toLocaleDateString(document.documentElement.lang) + ' ↗'
        row.append(date)
        list.append(row)
      })
  }
  const cuesHTML = (motion) =>
    `<div class="trial-cues">${cues
      .filter((c) => motion || c !== 'motion')
      .map((c) => `<button data-cue="${c}" aria-pressed="false">${cueName(c)}</button>`)
      .join('')}</div>`
  function frameMarkup(row) {
    const isVideo = row.kind === 'motion'
    return `<div class="trial-frame"><div class="trial-image" data-kind="${row.kind}">${isVideo ? '<video muted playsinline preload="auto"></video>' : '<canvas></canvas>'}<i hidden></i></div>
   ${isVideo ? `<div class="trial-transport">${btn('play', icon('Play'))}<input type="range" min="0" max="71" value="0" aria-label="${tr('按帧定位', 'Seek by frame')}"><output>01 / 72</output></div>` : ''}</div>`
  }
  function picture(row, side, interactive = false) {
    cleanup?.()
    const view = $('.trial-image')
    const cursor = $('.trial-image i')
    const v = $('video')
    let tick = 0
    let frame = row.frame ?? 0
    const slider = $('.trial-transport input')
    const writeFrame = (value) => {
      frame = value
      slider.value = String(value)
      $('.trial-transport output').textContent = pad(value + 1) + ' / 72'
      pin()
    }
    function pin() {
      const mark = row.mark
      cursor.hidden = !(side === row.source && mark && (!v || mark.frame === frame))
      if (!cursor.hidden) {
        cursor.style.left = mark.x * 100 + '%'
        cursor.style.top = mark.y * 100 + '%'
      }
    }
    function ready() {
      for (const b of win.querySelectorAll('[data-answer]')) b.disabled = false
    }
    function error() {
      if (!view.isConnected) return
      const status = document.createElement('p')
      status.textContent = tr(
        '此浏览器无法读取画面，本题不计入。',
        'Media unavailable. This item will be skipped.',
      )
      view.replaceChildren(status)
      if (interactive) view.append(makeSkip())
    }
    cleanup = () => {
      cancelAnimationFrame(tick)
      if (v) {
        v.onerror = null
        v.onloadeddata = null
        v.onplay = null
        v.onpause = null
        v.pause()
      }
    }
    if (v) {
      const play = $('[data-step=play]')
      const label = () => {
        play.setAttribute('aria-label', v.paused ? tr('播放短片', 'Play clip') : tr('暂停短片', 'Pause clip'))
        play.innerHTML = icon(v.paused ? 'Play' : 'Pause')
      }
      const sync = () => {
        writeFrame(Math.min(71, Math.floor(v.currentTime * 24)))
        if (!v.paused) tick = requestAnimationFrame(sync)
      }
      slider.oninput = () => {
        v.pause()
        writeFrame(+slider.value)
        v.currentTime = (frame + 0.5) / 24
      }
      play.onclick = () => {
        if (v.paused) {
          if (frame === 71) v.currentTime = 0
          v.play().catch(() => {})
        } else v.pause()
      }
      v.onplay = () => {
        label()
        cancelAnimationFrame(tick)
        sync()
      }
      v.onpause = () => {
        label()
        sync()
      }
      v.onloadeddata = () => {
        ready()
        if (frame) v.currentTime = (frame + 0.5) / 24
      }
      v.onerror = error
      v.muted = true
      v.src = footage['./' + row.z + '-' + side + '.mp4']
      label()
      writeFrame(frame)
    } else if (row.kind === 'inspection') {
      const c = $('canvas')
      viewer.render()
      c.width = viewer.canvas.width
      c.height = viewer.canvas.height
      c.getContext('2d').drawImage(viewer.canvas, 0, 0)
    } else
      drawStill($('canvas'), row, side)
        .then(() => {
          if (view.isConnected) ready()
        })
        .catch(error)
    pin()
    if (interactive) {
      view.onclick = (e) => {
        if (e.target.closest('button')) return
        v?.pause()
        const rect = view.getBoundingClientRect()
        row.mark =
          row.mark && !cursor.hidden
            ? null
            : {
                x: +((e.clientX - rect.left) / rect.width).toFixed(4),
                y: +((e.clientY - rect.top) / rect.height).toFixed(4),
                frame: v ? frame : null,
              }
        pin()
      }
    } else view.onclick = null
    return () => (v ? frame : null)
  }
  function makeSkip() {
    const skip = document.createElement('button')
    skip.dataset.step = 'skip'
    skip.textContent = tr('跳过', 'Skip')
    return skip
  }
  function ask(row) {
    current = row
    const inspection = row.kind === 'inspection'
    const label = inspection ? title(row) : typeName(row.kind)
    const number = inspection ? '3D' : pad(row.number) + '　/　' + pad(deck.length)
    template(
      label,
      `<div class="trial-work">${frameMarkup(row)}
    <div class="trial-sidebar"><h3>${inspection ? tr('记录这个视角', 'Capture this view') : tr('你看到了什么？', 'What do you see?')}</h3>
    <p>${tr('轻点画面标记细节，再点取消。', 'Tap the image to mark a detail. Tap again to remove it.')}${row.kind === 'motion' ? tr(' 可拖动到具体一帧。', ' Scrub to a specific frame.') : ''}</p>
    ${cuesHTML(inspection ? row.lab : row.kind === 'motion')}
    <input class="trial-note" type="text" maxlength="140" placeholder="${tr('补充观察（可选）', 'Optional note')}" aria-label="${tr('观察笔记', 'Observation note')}">
    <div class="trial-choice">${inspection ? btn('save', tr('保存观察', 'Save view'), 'primary-trial') : ['real', 'model', 'unsure'].map((a) => `<button disabled data-answer="${a}">${choiceName(a)}</button>`).join('')}</div>
    </div></div>`,
      number,
    )
    const readFrame = picture(row, row.source, true)
    current.commit = (choice) => {
      const { commit, ...r } = row
      r.cues = Array.from(win.querySelectorAll('[data-cue][aria-pressed=true]'), (b) => b.dataset.cue)
      r.note = $('.trial-note').value.trim()
      r.frame = readFrame()
      r.choice = choice
      book.add(r)
      if (inspection) return history()
      results.push(r)
      show(r)
    }
  }
  function show(row, fromBook = false) {
    const { z, kind, source, choice } = row
    const opposite = source === 'real' ? 'model' : 'real'
    const movie = kind === 'motion'
    const name = movie ? tr(...videoNames[z]) : title(row)
    const correct = choice === source
    const why = movie
      ? {
          10: tr(
            '沿着电弧，从中心看到玻璃外沿，比较分支和弯折。',
            'Trace the filaments from the centre to the glass. Compare bends and branches.',
          ),
          47: tr(
            '观察银枝末梢的密度和侧芽出现的先后。',
            'Compare tip density and the timing of side branches.',
          ),
          50: tr(
            '观察针片之间的留白、断续和前后景深。',
            'Look for gaps, broken edges and depth of field between needles.',
          ),
        }[z]
      : tr(photos[z].note, exhibit(z)[5])
    template(
      name,
      `<div class="trial-work">${frameMarkup(row)}
   <div class="trial-sidebar"><small>${choice === 'unsure' ? tr('未下判断', 'Unsure') : correct ? tr('判断正确', 'Correct') : tr('再看一眼', 'Look again')}　/　${tr('你的选择', 'Your pick')} · ${choiceName(choice)}</small>
   <h3>${tr('题图为', 'Shown image · ')}${choiceName(source)}</h3>
   <div class="trial-pair">${[source, opposite].map((s) => `<button data-side="${s}" aria-pressed="${s === source}">${choiceName(s)}</button>`).join('')}</div>
   <p>${why}</p><p class="trial-credit">${credit(row)}</p>
   <div class="trial-choice">${btn('visit', tr('打开展项', 'Open exhibit') + icon('ArrowUpRight'))}${fromBook ? btn('log', tr('返回记录', 'Journal'), 'primary-trial') : btn('next', (row.number === deck.length ? tr('本轮结果', 'Summary') : tr('下一题', 'Next')) + icon('ChevronRight'), 'primary-trial')}</div></div></div>`,
      typeName(kind),
    )
    picture(row, source)
    for (const b of win.querySelectorAll('[data-side]'))
      b.onclick = () => {
        for (const node of win.querySelectorAll('[data-side]')) node.setAttribute('aria-pressed', node === b)
        picture(row, b.dataset.side)
      }
    $('[data-step=visit]').onclick = () => {
      win.close()
      visit(z, movie)
    }
  }
  function next() {
    if (current.number < deck.length) return ask(deck[current.number])
    template(
      tr('本轮观察', 'Round summary'),
      `<ul class="trial-stats">${stats(results)}</ul>
   <p class="trial-guide">${tr('仅反映本轮判断。拍摄条件和样品存在差异，无法据此推算整体真实度。', 'These are your own observations. Differences in samples and framing limit comparisons.')}</p>
   <div class="trial-foot">${btn('home', tr('再试一轮', 'Try again'), 'primary-trial')}${btn('log', tr('观察记录', 'Journal'))}${btn('export', tr('导出 JSON', 'Export JSON'))}</div>`,
    )
  }
  win.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const { step, mode, answer, cue, record } = b.dataset
    if (mode || step === 'mix') {
      results = []
      deck = deal(mode || 'mix')
      ask(deck[0])
    }
    if (cue) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')
    if (answer) current.commit(answer)
    if (record != null) {
      const r = book.records[record]
      if (r.kind === 'inspection' || r.edition !== edition) {
        win.close()
        visit(r.z, r.lab || r.kind === 'motion', r.pose)
        return
      }
      show(r, true)
    }
    switch (step) {
      case 'exit':
        win.close()
        break
      case 'home':
        home()
        break
      case 'inspect':
        ask({ edition, kind: 'inspection', z, lab, source: 'model', pose: viewer.capturePose() })
        break
      case 'save':
        current.commit(null)
        break
      case 'log':
        history()
        break
      case 'clear':
        b.textContent = tr('确认清空本机记录', 'Confirm deletion')
        b.dataset.step = 'confirm'
        break
      case 'confirm':
        book.clear()
        history()
        break
      case 'export':
        book.export()
        break
      case 'next':
      case 'skip':
        next()
        break
    }
  }
  win.onclose = () => {
    if (viewer) viewer.holdFrame = false
    cleanup?.()
    win.remove()
  }
  home()
  win.showModal()
}
