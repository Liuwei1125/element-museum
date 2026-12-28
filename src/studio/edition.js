import { version } from '../../package.json'
import { exhibit } from '../i18n/index.js'
import { elementSource } from '../data/elements.ts'
import { photos } from '../specimen-photos.js'
import { photograph } from './negative.js'
import { planFrame } from './plan.js'
import { focusRange, backdrop } from './capture.js'
import { embedRecord } from './metadata.js'
import { makeMovie } from './movie.js'

const ink = '#101923',
  ivory = '#eeede6',
  mint = '#a4e6cf'
const sans = '"Element Glyphs", "Helvetica Neue", "PingFang SC", system-ui, sans-serif'
const mono = 'ui-monospace, Menlo, monospace'
const serial = (z) => String(z).padStart(3, '0')
const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))

// The same rectangle drives the live viewfinder, tiled negative and poster proof.
export function pageGeometry(options) {
  const { kind, ratio, definition } = options
  const square = ratio === 'square'
  const long = kind === 'movie' ? (square ? 960 : 1280) : Number(definition)
  const short = square ? (long === 7680 ? 5760 : long) : (long * 9) / 16
  const [width, height] = ratio === 'portrait' ? [short, long] : square ? [short, short] : [long, short]
  const landscape = width > height
  const x = kind === 'poster' && landscape ? Math.round(width * 0.292) : 0
  const h = kind === 'poster' && !landscape ? Math.round(height * (square ? 0.728 : 0.762)) : height
  return { width, height, x, y: 0, w: width - x, h, landscape }
}

function lettering(ctx, x, y, size, str, color, max, weight = 500, font = sans, align = 'left') {
  ctx.font = weight + ' ' + size + 'px ' + font
  ctx.textAlign = align
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = color
  ctx.fillText(str, x, y, max)
}
function rule(ctx, x1, y1, x2, y2, color, line) {
  ctx.strokeStyle = color
  ctx.lineWidth = line
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

// The plate contains only catalogue data and a procedural rendering.
export function legend(ctx, geo, record) {
  const { width: w, height: h, x, h: field, landscape } = geo
  const u = Math.min(w, h) / 1000
  const { z, name, english, symbol, period, group, kind, transparent, title, titleEn, sample } = record
  const id = serial(z) + (sample ? '   II' : '   I')
  ctx.save()
  if (kind === 'photo') {
    const left = w * 0.033,
      bottom = h - 35 * u
    if (!transparent) {
      const g = ctx.createLinearGradient(0, h - 132 * u, 0, h)
      g.addColorStop(0, '#040b1500')
      g.addColorStop(1, '#040b15bd')
      ctx.fillStyle = g
      ctx.fillRect(0, h - 132 * u, w, 132 * u)
    } else {
      ctx.shadowBlur = 4 * u
      ctx.shadowColor = '#060809'
    }
    lettering(
      ctx,
      left,
      bottom,
      22 * u,
      serial(z) +
        '   /   ' +
        symbol +
        '    ' +
        name +
        '    ' +
        english.toUpperCase() +
        (sample ? '    II' : ''),
      '#f3f4fb',
      w * 0.6,
    )
    lettering(
      ctx,
      w - left,
      bottom,
      18 * u,
      '三维模拟    3D SIMULATION',
      '#e6e8ef',
      w * 0.31,
      500,
      sans,
      'right',
    )
  }
  if (kind === 'poster') {
    const position =
      'P' + String(period).padStart(2, '0') + (group ? '     G' + String(group).padStart(2, '0') : '')
    const family = 'ELEMENT MUSEUM'
    const pad = 48 * u
    if (landscape) {
      ctx.fillStyle = ivory
      ctx.fillRect(0, 0, x, h)
      const col = x - pad * 2
      lettering(ctx, pad, 76 * u, 22 * u, family, ink, col, 650, mono)
      lettering(ctx, x - pad, 76 * u, 20 * u, id, ink, col * 0.45, 500, mono, 'right')
      rule(ctx, pad, 106 * u, x - pad, 106 * u, '#25303e', 1.6 * u)
      lettering(ctx, pad - 8 * u, 389 * u, 274 * u, symbol, ink, col, 500)
      lettering(ctx, pad, 492 * u, 77 * u, name, ink, col * 0.4, 550)
      lettering(ctx, pad, 556 * u, 43 * u, english, ink, col, 450)
      rule(ctx, pad, 635 * u, x - pad, 635 * u, '#9a9c98', u)
      lettering(ctx, pad, 696 * u, 27 * u, title, ink, col, 500)
      lettering(ctx, pad, 737 * u, 20 * u, titleEn, '#424c57', col, 450)
      lettering(ctx, pad, 860 * u, 21 * u, position, ink, col * 0.75, 500, mono)
      for (let j = 0; j < 7; j++) {
        ctx.fillStyle = j === period - 1 ? '#107060' : '#bdc6c4'
        ctx.fillRect(x - pad - (7 - j) * 22 * u, 842 * u, 16 * u, 16 * u)
      }
      rule(ctx, pad, 895 * u, x - pad, 895 * u, ink, 1.6 * u)
      lettering(ctx, pad, 951 * u, 20 * u, '三维模拟   /   3D SIMULATION', ink, col, 500, mono)
    } else {
      const band = h - field
      ctx.fillStyle = ink
      ctx.fillRect(0, field, w, band)
      const cut = 318 * u
      const text = (r) => field + band * r
      lettering(ctx, pad, text(0.195), 20 * u, family, mint, w * 0.44, 600, mono)
      lettering(
        ctx,
        w - pad,
        text(0.195),
        19 * u,
        '三维模拟    3D SIMULATION',
        ivory,
        w * 0.4,
        500,
        sans,
        'right',
      )
      rule(ctx, pad, text(0.27), w - pad, text(0.27), '#52606a', u)
      lettering(
        ctx,
        pad - 4 * u,
        text(0.817),
        Math.min(166 * u, band * 0.55),
        symbol,
        ivory,
        cut - pad - 15 * u,
        500,
      )
      lettering(ctx, cut, text(0.575), 46 * u, name + '   ' + english, ivory, w - cut - pad, 500)
      lettering(ctx, cut, text(0.79), 23 * u, title + '   /   ' + titleEn, '#bfcad4', w - cut - pad, 400)
      lettering(
        ctx,
        w - pad,
        text(0.572),
        20 * u,
        serial(z) + (sample ? '  II' : ''),
        mint,
        w * 0.15,
        500,
        mono,
        'right',
      )
    }
  }
  ctx.restore()
}

export function describe(view, element, settings) {
  const { z, name, symbol, english, period, group } = element
  const { width, height, x, w, h } = pageGeometry(settings)
  const ref = photos[z]
  const sample = !!view.model.sample
  const en = exhibit(z)
  const { rig, stop, ev, focus, fringe } = view.booth
  return {
    version,
    simulation: true,
    medium: 'Three.js / 3D SIMULATION',
    createdAt: new Date().toISOString(),
    z,
    symbol,
    name,
    english,
    period,
    group,
    sample,
    title: view.model.title || name,
    titleEn: sample ? en[3] || en[0] : en[0],
    kind: settings.kind,
    width,
    height,
    imageArea: [x, 0, w, h],
    ratio: settings.ratio,
    rig,
    stop,
    ev,
    focus,
    zoom: view.camera.zoom,
    lightAngle: view.lightAngle,
    fringe,
    pose: view.capturePose(),
    transparent: settings.kind === 'photo' && settings.transparent,
    source: {
      catalogue: elementSource(element),
      model: 'Element Museum / procedural specimen',
      reference: ref && {
        title: ref.title,
        kind: ref.kind,
        credit: ref.fullCredit || ref.credit,
        license: ref.license,
        licenseUrl: ref.licenseUrl,
        url: ref.url,
        note: 'Reference only. No reference photograph is composited into this export.',
      },
    },
    usage: '三维模拟 · 详细署名与使用条款见馆内说明。 3D simulation. See credits for individual asset terms.',
  }
}

export async function exportWork(view, element, settings, signal, progress) {
  const geometry = pageGeometry(settings)
  const { w, h, x, y, width, height } = geometry
  const record = describe(view, element, settings)
  const { transparent, focus, stop, kind } = record
  const stack = settings.stack
  const slug =
    element.symbol +
    '-3D-' +
    (record.sample ? 'II-' : '') +
    kind +
    (stack ? '-stack' : '') +
    '-' +
    record.rig +
    '-' +
    width +
    'x' +
    height
  const finish = (blob, ext, details) => ({
    blob,
    filename: slug + '.' + ext,
    metadata: { ...record, ...details, mime: blob.type },
  })
  if (kind === 'movie') {
    const { blob, extension, ...details } = await makeMovie(view, {
      element,
      sample: record.sample,
      width,
      height,
      seconds: settings.seconds,
      signal,
      onProgress: progress,
      framed: true,
    })
    return finish(blob, extension, details)
  }
  const n = !stack && settings.aperture ? (Math.max(w, h) > 4000 ? 12 : Math.max(w, h) > 2200 ? 20 : 36) : 1
  const opts = { width: w, height: h, n, stop, focus, transparent, signal }
  const plan = planFrame(opts)
  const paper = document.createElement('canvas')
  paper.width = width
  paper.height = height
  try {
    const ctx = paper.getContext('2d')
    if (!ctx) throw Error('Print surface unavailable')
    progress(0)
    await tick()
    await document.fonts.load('500 28px ' + sans, element.name)
    view.pivot.updateMatrixWorld(true)
    const planes = stack ? focusRange(view) : null
    await photograph(view, {
      ...opts,
      stack: planes,
      sheet: ctx,
      offsetX: x,
      offsetY: y,
      onFrame: (i, count) => progress((0.95 * i) / count),
    })
    if (!transparent) {
      ctx.save()
      ctx.globalCompositeOperation = 'destination-over'
      ctx.translate(x, y)
      backdrop(ctx, view.booth.rig, w, h)
      ctx.restore()
    }
    legend(ctx, geometry, record)
    signal.throwIfAborted()
    progress(0.97)
    const blob = await new Promise((resolve) =>
      paper.toBlob(resolve, transparent ? 'image/png' : 'image/jpeg', 0.972),
    )
    signal.throwIfAborted()
    if (!blob || blob.size < 500) throw Error('Image encoder did not produce a file')
    progress(1)
    const print = finish(blob, transparent ? 'png' : 'jpg', {
      apertureSamples: n,
      focusStack: planes,
      tiles: plan.tiles,
      padding: plan.pad,
      estimateMiB: +plan.bufferMiB.toFixed(2),
      shadowMap: transparent ? null : [plan.shadowWidth, plan.shadowHeight],
    })
    print.blob = await embedRecord(print.blob, print.metadata)
    return print
  } finally {
    paper.width = paper.height = 1
  }
}
