import { clamp, tint, curveAt, nearest, widthAt, format, windowFor } from './emission152.js'

// The strip retains a linear wavelength scale even in the doublet view.
// Its detector curve is normalized within the displayed region.
export function prism({ lower, s, cfg, t, choose, pin }) {
  const { data } = cfg
  const strip = lower.querySelector('.sp-strip'),
    under = lower.querySelector('.sp-under'),
    axis = lower.querySelector('.sp-axis')
  const graph = lower.querySelector('.sp-graph'),
    lens = lower.querySelector('.sp-window')
  const markers = (rows) =>
    rows
      .map(
        (d, i) =>
          '<i aria-hidden="true" data-index="' +
          i +
          '" style="--ray:' +
          tint(d.nm) +
          '" class="' +
          (d.band ? 'sp-band ' : '') +
          (d.nm >= 780 ? 'sp-ir' : '') +
          '"></i>',
      )
      .join('')
  strip.innerHTML = markers(data) + '<b></b>'
  const all = strip.querySelectorAll('i')
  let left,
    right,
    redraw = true,
    prev
  const pos = (nm) => (nm - left) / (right - left)
  function update() {
    ;[left, right] = windowFor(data, s.line, s.zoom)
    const line = data[s.line],
      digits = right - left < 0.2 ? 4 : right - left < 4 ? 2 : right - left < 50 ? 1 : 0
    strip.classList.toggle('sp-dark', !!s.off)
    strip.setAttribute('aria-valuenow', s.line)
    strip.setAttribute('aria-valuetext', format(line, s.zoom) + ' nm')
    strip.querySelector('b').style.left = 100 * pos(line.nm) + '%'
    const ref = pin()
    if (prev !== ref) {
      under.innerHTML = ref ? markers(ref.data) : ''
      prev = ref
    }
    under.hidden = !ref
    for (const [rows, nodes] of [
      [data, all],
      [ref?.data, under.querySelectorAll('i')],
    ]) {
      if (!rows) continue
      nodes.forEach((a, i) => {
        const x = pos(rows[i].nm)
        a.hidden = x < 0 || x > 1
        a.style.left = x * 100 + '%'
        a.classList.toggle('picked', rows === data && i === s.line)
      })
    }
    lens.textContent =
      (ref ? cfg.symbol + ' / ' + ref.symbol + ' · ' : '') +
      (s.zoom ? t('局部放大', 'Detail') : t('参考谱', 'Reference')) +
      ' · nm'
    axis.innerHTML = Array.from(
      { length: 7 },
      (_, i) => '<span>' + (left + ((right - left) * i) / 6).toFixed(digits) + '</span>',
    ).join('')
    redraw = true
  }
  const click = (e) => {
    const r = strip.getBoundingClientRect()
    const x = clamp((e.clientX - r.left) / r.width)
    choose(nearest(data, left + x * (right - left)))
  }
  strip.onpointerdown = (e) => {
    strip.setPointerCapture(e.pointerId)
    click(e)
  }
  strip.onpointermove = (e) => {
    if (strip.hasPointerCapture(e.pointerId) && !s.zoom) click(e)
  }
  strip.onkeydown = (e) => {
    const i = {
      Home: 0,
      End: data.length - 1,
      ArrowLeft: s.line - 1,
      ArrowRight: s.line + 1,
      ArrowUp: s.line + 1,
      ArrowDown: s.line - 1,
    }[e.key]
    if (i != null) {
      e.preventDefault()
      e.stopPropagation()
      choose((data.length + i) % data.length)
    }
  }
  function draw() {
    const w = graph.clientWidth,
      h = graph.clientHeight
    if (!w || !h || (!redraw && graph.width === w * 2 && graph.height === h * 2)) return
    graph.width = w * 2
    graph.height = h * 2
    redraw = false
    if (s.off) return
    const ctx = graph.getContext('2d')
    ctx.scale(2, 2)
    const span = right - left,
      nm = (x) => left + (x * span) / w
    // Broadening of a unit stick by a Gaussian detector. The overview
    // has a one-pixel lower bound. The detail lens exposes the actual width.
    const fwhm = s.zoom ? widthAt(s.resolution) : Math.max((span / w) * 1.8, 0.65)
    const rows = Array.from({ length: 2 * w + 1 }, (_, i) => curveAt(data, nm(i / 2), fwhm))
    const centres = data
      .filter((l) => pos(l.nm) >= 0 && pos(l.nm) <= 1)
      .map((l) => [pos(l.nm) * w, curveAt(data, l.nm, fwhm)])
    const scale = Math.max(1, ...rows, ...centres.map((m) => m[1]))
    ctx.strokeStyle = '#93aecd22'
    ctx.lineWidth = 0.6
    for (let i = 1; i < 30; i++) {
      ctx.beginPath()
      ctx.moveTo((i * w) / 30, 0)
      ctx.lineTo((i * w) / 30, h)
      ctx.stroke()
    }
    const g = ctx.createLinearGradient(0, 0, w, 0)
    for (let i = 0; i <= 80; i++) g.addColorStop(i / 80, tint(nm((i * w) / 80)))
    ctx.beginPath()
    let k = 0
    rows.forEach((y, i) => {
      while (k < centres.length && centres[k][0] <= i / 2) {
        const [x, v] = centres[k++]
        ctx.lineTo(x, h - 1 - (v / scale) * (h - 5))
      }
      ctx.lineTo(i / 2, h - 1 - (y / scale) * (h - 5))
    })
    ctx.lineWidth = 1.35
    ctx.strokeStyle = g
    ctx.stroke()
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.globalAlpha = 0.34
    ctx.fillStyle = g
    ctx.fill()
    ctx.globalAlpha = 0.54
    ctx.lineWidth = 0.6
    ctx.strokeStyle = '#ffffff'
    ctx.stroke()
  }
  return { draw, update }
}
