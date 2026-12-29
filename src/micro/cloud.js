import * as T from 'three'
import { beatAttoseconds, density, enclosed, orbitals, radial, sample, upperProbability } from './cloud-math.js'
import { vertexShader, fragmentShader, pointVertex, pointFragment } from './cloud-field.js'
import './cloud.css'

const tau = Math.PI * 2
const capacity = 100000
const clamp = T.MathUtils.clamp
const maxR = (orbital) => (orbital === '1s' ? 8 : 16)
const thresholds = [-0.6, -3.15, -2.85, -1]
const autoSpan = [5.2, 12.6, 11.3, 9.3]
const views = ['volume', 'slice', 'iso', 'samples']
const angle = (a) => (a / 360) * tau
const fit = (state) => {
  state.quaternion = new T.Quaternion().setFromEuler(new T.Euler(0.17, 0.24, 0.32)).toArray()
  state.zoom = 1
}
function positions(geometry, orbital, phase, seed) {
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const attr = geometry.attributes,
    point = [0, 0, 0]
  for (let i = 0; i < capacity; i++) {
    sample(orbital, phase, rand, point)
    attr.position.setXYZ(i, ...point)
    attr.mag.setX(i, rand() ** 3)
    attr.flip.setX(
      i,
      Number((orbital === '2s' && Math.hypot(...point) > 2) || (orbital === '2p' && point[1] < 0)),
    )
  }
  for (const a of Object.values(attr)) a.needsUpdate = true
}

function plot(orbital, tr, cursor) {
  const path = []
  const limit = maxR(orbital)
  const max = [0.56, 0.2, 0.21, 0.28][orbitals.indexOf(orbital)]
  for (let i = 0; i <= 280; i++) {
    path.push(i + ',' + (52 - (48 * radial(orbital, (i * limit) / 280)) / max).toFixed(2))
  }
  const d = 'M' + path.join(' L')
  return `<div class="hc-chart">
      <svg viewBox="0 0 280 72" aria-hidden="true">
        <path fill="currentColor" opacity=".12" d="${d} V52 H0 Z"/>
        <path fill="none" stroke="currentColor" stroke-width="1.6" d="${d}"/>
        <path fill="none" stroke="currentColor" opacity=".4" d="M0 52H280"/>
        <line class="hc-hair" stroke="currentColor" stroke-dasharray="2 2" y1="0" y2="52"/>
        <circle class="hc-dot" fill="currentColor" r="3.2"/>
        ${[0, 1, 2, 3, 4].map((i) => `<text x="${70 * i}" y="67" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${(limit * i) / 4}${i === 4 ? ' a₀' : ''}</text>`).join('')}
      </svg>
      <input type="range" min="0" max="${limit}" step=".01" value="${cursor}" data-hc="radius" aria-label="${tr('选择距核半径', 'Choose a radius')}">
      </div>
      <div class="hc-curve"><small>${tr('拖动曲线', 'Drag along plot')}</small><output data-hc-value="radius"></output></div>`
}

export function cloud({ stage, panel, tr, renderer, canvas, state, show }) {
  const s = state
  if (!s.quaternion) {
    Object.assign(s, {
      orbital: s.orbital || '2p',
      view: 'volume',
      phase: 0,
      play: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      plane: 0,
      xy: false,
      signed: false,
      count: 1,
      seed: 29172,
      surface: -3.2,
      sameScale: false,
    })
    fit(s)
  }
  const names = ['1s', '2s', '2p<sub>z</sub>', tr('相干叠加', '1s + 2p<sub>z</sub>')]
  const viewNames = [tr('体密度', 'Cloud'), tr('切片', 'Slice'), tr('等值面', 'Surface'), tr('采样', 'Sample')]
  s.radius ??= s.orbital === '1s' ? 1 : 4
  const q = () => orbitals.indexOf(s.orbital)
  s.surface = Math.min(thresholds[q()], s.surface)
  const isMix = () => s.orbital === 'mix'
  const slice = () => s.view === 'slice'
  const samples = () => s.view === 'samples'
  const scene = new T.Scene(),
    camera = new T.Camera()
  const basis = new T.Matrix3(),
    halfSize = new T.Vector2()
  const uniforms = Object.fromEntries(
    Object.entries({
      basis,
      halfSize,
      cosPhase: 1,
      mode: 0,
      threshold: 0.0007,
      orbital: 2,
      plane: 0,
      dual: false,
      transverse: false,
      ratio: 1,
      size: 3,
      gain: 0.8,
      pointOnly: false,
    }).map(([name, value]) => [name, { value }]),
  )
  const field = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthWrite: false,
      depthTest: false,
    }),
  )
  const geom = new T.BufferGeometry()
  for (const name of ['position', 'mag', 'flip']) {
    const size = name === 'position' ? 3 : 1
    geom.setAttribute(name, new T.BufferAttribute(new Float32Array(capacity * size), size))
  }
  const points = new T.Points(
    geom,
    new T.ShaderMaterial({
      vertexShader: pointVertex,
      fragmentShader: pointFragment,
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  )
  points.frustumCulled = field.frustumCulled = false
  points.renderOrder = 1
  scene.add(field, points)
  const events = new AbortController()
  const listen = (target, event, handler) =>
    target.addEventListener(event, handler, { signal: events.signal, passive: false })
  const $ = (sel) => panel.querySelector(sel)
  const oldCursor = canvas.style.cursor,
    oldTouch = canvas.style.touchAction,
    oldTab = canvas.getAttribute('tabindex')
  canvas.tabIndex = 0
  canvas.style.touchAction = 'none'
  const overlay = document.createElement('div')
  overlay.className = 'hc-hud'
  overlay.innerHTML = `<div class="hc-label"><b></b><span></span></div>
    <div class="hc-axes"><svg viewBox="-36 -36 72 72">${['x', 'y', 'z'].map((v, i) => `<g opacity="${i === 2 ? 1 : 0.63}"><line x1="0" y1="0"/><text>${v}</text></g>`).join('')}</svg></div>
    <div class="hc-scale"><span></span><i></i></div>
    <div class="hc-probe" hidden><i></i><output></output></div>
    <button type="button" class="hc-reset">${tr('复位', 'Reset')}</button>`
  stage.append(overlay)
  const hud = (sel) => overlay.querySelector(sel)
  const counter = hud('.hc-label span'),
    probe = hud('.hc-probe')
  const axes = [...overlay.querySelectorAll('.hc-axes g')]
  const pointers = new Map()
  let dirty = true,
    width = 0,
    height = 0,
    pixelW = 0,
    pixelH = 0,
    oldKey = '',
    running = false,
    sweep = 0
  const orbLabel = () => (isMix() ? '1s + 2p<sub>z</sub>' : names[q()])
  function updatePlay() {
    const b = $('[data-hc="run"]')
    if (b) b.textContent = s.play ? tr('暂停', 'Pause') : tr('播放', 'Play')
    const collect = $('[data-hc="collect"]')
    if (collect)
      collect.textContent = running
        ? tr('暂停累计', 'Pause')
        : s.count >= capacity
          ? tr('重新累计', 'Start over')
          : tr('连续采样', 'Accumulate')
  }
  const btn = (key, title, on) =>
    `<button type="button" data-hc="${key}" ${on == null ? '' : `aria-pressed="${on}"`}>${title}</button>`
  const input = (
    key,
    title,
    min,
    max,
    step,
    value,
  ) => `<label class="hc-row"><span>${title}</span><output data-hc-value="${key}"></output>
    <input type="range" aria-label="${title}" min="${min}" max="${max}" step="${step}" value="${value}" data-hc="${key}"></label>`
  function updatePlot() {
    const r = s.radius,
      x = (280 * r) / maxR(s.orbital),
      y = 52 - (48 * radial(s.orbital, r)) / [0.56, 0.2, 0.21, 0.28][q()]
    $('.hc-hair').setAttribute('x1', x)
    $('.hc-hair').setAttribute('x2', x)
    $('.hc-dot').setAttribute('cx', x)
    $('.hc-dot').setAttribute('cy', y)
    const value = 'P(r ≤ ' + r.toFixed(2) + ' a₀) = ' + (100 * enclosed(s.orbital, r)).toFixed(1) + '%'
    $('[data-hc-value="radius"]').textContent = value
    $('[data-hc="radius"]').setAttribute('aria-valuetext', value)
  }
  function readouts() {
    const put = (key, value) => {
      const output = $('[data-hc-value="' + key + '"]')
      if (output && output.textContent !== value) output.textContent = value
    }
    put('plane', s.plane.toFixed(2) + ' a₀')
    put('surface', (10 ** s.surface).toExponential(2) + ' a₀⁻³')
    if (isMix()) {
      const deg = Math.round(s.phase)
      put('phase', deg + '° · ' + Math.round((s.phase * beatAttoseconds) / 360) + ' as')
      $('[data-hc="phase"]').value = s.phase
      put('upper', 'z > 0　' + (100 * upperProbability(angle(s.phase))).toFixed(1) + '%')
    }
    if (samples()) {
      const value = s.count.toLocaleString('en-US')
      $('[data-hc="count"]').setAttribute('aria-valuetext', value)
      counter.textContent = tr(
        '1 个电子 · ' + value + ' 次位置采样',
        '1 electron · ' + value + (s.count === 1 ? ' trial' : ' trials'),
      )
      put('count', value)
    }
  }
  function controls() {
    const copy = [
      tr(
        '球对称。中心的单位体积概率密度最高，径向曲线在 a₀ 处达到峰值。',
        'Spherical symmetry. The local density peaks at the centre, the radial curve at a₀.',
      ),
      tr(
        '半径 2 a₀ 的球面上，概率密度为零。切开云层，找到内外两层之间的暗环。',
        'The density vanishes on the sphere r = 2 a₀. Look for a dark ring in a central slice.',
      ),
      tr(
        '一个电子，两瓣分布。沿 z 轴的两个方向概率相同，赤道面 z = 0 上概率密度为零。',
        'One electron, two lobes. The density is symmetric above and below the nodal plane at z = 0.',
      ),
      tr(
        '等权相干叠加。两态的相对相位改变时，干涉让上下半空间的概率此消彼长。',
        'In an equal coherent superposition, interference shifts probability between hemispheres as the relative phase changes.',
      ),
    ][q()]
    panel.innerHTML = `<div class="hc">
      <h3>${tr('氢原子 · 量子态', 'Hydrogen · state')}</h3>
      <div class="hc-group hc-orbitals">${orbitals.map((v, i) => `<button type="button" data-cloud-orbital="${v}" aria-pressed="${s.orbital === v}">${names[i]}</button>`).join('')}</div>
      <p>${copy}</p>
      <div class="hc-group hc-views">${views.map((v, i) => `<button type="button" data-cloud-view="${v}" aria-pressed="${s.view === v}">${viewNames[i]}</button>`).join('')}</div>
      ${
        isMix()
          ? `<section>
        ${input('phase', tr('相对相位差', 'Phase lag'), 0, 360, 1, s.phase)}
        <div class="hc-group">${samples() ? '' : btn('run', '')}<output data-hc-value="upper"></output></div>
        <p>${tr('理想氢原子。每周期约 405 阿秒，放慢为 8 秒。', 'Ideal hydrogen. One cycle lasts about 405 as, stretched to 8 s.')}${samples() ? tr('采样时固定相位。', ' Sampling freezes the phase.') : ''}</p>
      </section>`
          : ''
      }
      ${
        slice()
          ? `<section>
        <div class="hc-group">${btn('xz', 'XZ', !s.xy)}${btn('xy', 'XY', s.xy)}${btn('centre', tr('过原点', 'Centre'))}</div>
        ${input('plane', (s.xy ? 'z' : 'y') + ' ' + tr('偏移', 'offset'), -6, 6, 0.05, s.plane)}
        <p>${tr('轻触读取密度。白线标记 10 的整数次幂。', 'Touch to read density. Contours mark powers of ten.')}</p>
      </section>`
          : ''
      }
      ${s.view === 'iso' ? `<section>${input('surface', tr('密度阈值', 'Isodensity'), -4.6, thresholds[q()], 0.01, s.surface)}<p>${tr('透明面连接概率密度相同的位置。', 'The translucent surface joins equal values of the density.')}</p></section>` : ''}
      ${
        samples()
          ? `<section>
        <div class="hc-group">${btn('collect', '')}${btn('restart', tr('单次测量', 'Single trial'))}</div>
        ${input('count', tr('独立样本数', 'Sample count'), 0, 5, 0.001, Math.log10(s.count))}
        <div class="hc-group">${[10, 100, 1000, 10000, 100000].map((n) => btn('n' + n, n < 1000 ? n : n / 1000 + 'k')).join('')}</div>
        <p>${tr('每个点代表重新制备同一量子态后的一次位置测量模拟。重复积累显出云形，远处的点可能超出视窗。', 'Each dot simulates a position measurement on a fresh, identically prepared atom. Outlying samples may lie outside this view.')}</p>
      </section>`
          : ''
      }
      <div class="hc-group">
        ${q() === 1 || q() === 2 ? btn('signed', tr('波函数正负', 'Show sign'), s.signed) : ''}
        ${btn('scale', tr('统一比例', 'Fixed scale'), s.sameScale)}
      </div>
      ${s.signed && (q() === 1 || q() === 2) ? `<p class="hc-key"><span>＋ ψ</span>　<span>− ψ</span>　${tr('符号不表示电荷', 'Signs do not denote charge')}</p>` : ''}
      <section><h3>${tr('径向概率密度', 'Radial probability density')} P(r)</h3>
      ${plot(s.orbital, tr, s.radius)}
      <p>${tr('曲线下面积表示半径区间内的概率。a₀ ≈ 52.92 pm。', 'Area under the curve gives the probability in a radial interval. a₀ ≈ 52.92 pm.')}</p></section>
      <p>${slice() ? tr('滚轮或双指缩放', 'Scroll or pinch to zoom') : tr('拖动旋转，滚轮或双指缩放', 'Drag to orbit, scroll or pinch to zoom')} · ${tr('定核近似', 'Fixed nucleus')}</p>
      <section>
        <p>${tr('切换状态只作比较。2p → 1s 发出约 121.6 nm 的紫外光，红色 Hα 来自 n = 3 → 2。', 'Compare states here. The 2p → 1s transition emits ultraviolet light near 121.6 nm. Red Hα comes from n = 3 → 2.')}</p>
        ${btn('spectra', tr('去氢气光谱管找红线 →', 'Find the red line in hydrogen →'))}
        <p><a href="https://winter.group.shef.ac.uk/orbitron/atomic_orbitals/2p/2p_equations.html" target="_blank" rel="noopener noreferrer">The Orbitron · 2p</a>　<a href="https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable3.htm" target="_blank" rel="noopener noreferrer">NIST · H I</a></p>
      </section>
      </div>`
    updatePlot()
    overlay.dataset.mode = s.view
    hud('.hc-label b').innerHTML = 'H　' + orbLabel()
    counter.textContent = slice()
      ? tr('切片 · |ψ|²', 'Section · |ψ|²')
      : s.view === 'iso'
        ? tr('等密度面', 'Isodensity')
        : tr('概率密度投影', 'Projected density')
    canvas.style.cursor = slice() ? 'crosshair' : 'grab'
    updatePlay()
    readouts()
    dirty = true
  }
  function reset() {
    fit(s)
    s.plane = 0
    if (slice()) s.xy = false
    probe.hidden = true
    controls()
  }
  function choose(el) {
    const key = el.dataset.hc
    if (key === 'spectra') return show('spectra', { gas: 'h', line: 3, off: false })
    if (el.dataset.cloudOrbital) {
      s.orbital = el.dataset.cloudOrbital
      s.radius = s.orbital === '1s' ? 1 : 4
      s.surface = [-2, -3.5, -3.2, -3.2][q()]
      s.plane = 0
      s.xy = false
      if (!s.sameScale) s.zoom = 1
      if (samples()) s.count = 1
    } else if (el.dataset.cloudView) {
      s.view = el.dataset.cloudView
    } else if (key === 'run') {
      s.play = !s.play
      updatePlay()
      return
    } else if (key === 'collect') {
      if (s.count === capacity) {
        s.count = 1
        s.seed++
      }
      running = !running
      sweep = Math.log10(s.count)
      updatePlay()
      return
    } else if (key === 'restart' || /^n\d/.test(key)) {
      if (key === 'restart') s.seed++
      s.count = key === 'restart' ? 1 : +key.slice(1)
    } else if (key === 'xz' || key === 'xy') {
      s.xy = key === 'xy'
      s.plane = 0
    } else if (key === 'centre') s.plane = 0
    else if (key === 'signed') s.signed = !s.signed
    else if (key === 'scale') {
      s.sameScale = !s.sameScale
      s.zoom = 1
    }
    running = false
    probe.hidden = true
    const focus = el.matches(':focus-visible')
    controls()
    if (focus) {
      const attr = el.getAttributeNames().find((n) => n.startsWith('data-'))
      if (attr)
        panel.querySelector('[' + attr + '="' + el.getAttribute(attr) + '"]')?.focus({ preventScroll: true })
    }
  }
  listen(hud('.hc-reset'), 'click', reset)
  listen(panel, 'click', (e) => {
    const el = e.target.closest('.hc button')
    if (el) choose(el)
  })
  listen(panel, 'input', (e) => {
    const { target } = e,
      key = target.dataset.hc
    if (!key) return
    if (key === 'radius') {
      s.radius = Number(target.value)
      updatePlot()
      return
    }
    if (key === 'phase') s.play = false
    if (key === 'count' || key === 'phase') running = false
    if (key === 'phase' && samples()) {
      s.count = 1
      $('[data-hc="count"]').value = 0
    }
    s[key] = key === 'count' ? Math.round(10 ** Number(target.value)) : Number(target.value)
    if (key === 'surface') target.setAttribute('aria-valuetext', (10 ** s.surface).toExponential(2) + ' a₀⁻³')
    probe.hidden = true
    updatePlay()
    readouts()
    dirty = true
  })
  function rotate(dx, dy) {
    const rot = new T.Quaternion().setFromEuler(new T.Euler(dy, dx, 0))
    s.quaternion = new T.Quaternion().fromArray(s.quaternion).multiply(rot).normalize().toArray()
    dirty = true
  }
  function zoom(factor) {
    s.zoom = clamp(s.zoom * factor, 0.4, 5)
    probe.hidden = true
    dirty = true
  }
  function probeAt(e) {
    const bounds = canvas.getBoundingClientRect()
    const x = (e.clientX - bounds.left) / bounds.width
    const y = (e.clientY - bounds.top) / bounds.height
    if (x < 0 || x > 1 || y < 0 || y > 1 || !slice()) return
    probe.hidden = false
    probe.style.left = 100 * x + '%'
    probe.style.top = 100 * y + '%'
    probe.style.setProperty('--probe-x', x > 0.5 ? 'calc(-100% - 10px)' : '10px')
    probe.style.setProperty('--probe-y', y > 0.65 ? '-125%' : '30%')
    probe.dataset.x = x
    probe.dataset.y = y
    dirty = true
  }
  function setProbe() {
    if (probe.hidden) return
    const x = halfSize.x * (2 * probe.dataset.x - 1)
    const up = halfSize.y * (1 - 2 * probe.dataset.y)
    const z = s.xy ? s.plane : up
    const r = Math.hypot(x, up, s.plane)
    const v = density(s.orbital, r, z, angle(s.phase))
    if (r <= maxR(s.orbital) && s.radius !== r) {
      s.radius = r
      $('[data-hc="radius"]').value = r
      updatePlot()
    }
    probe.querySelector('output').textContent = 'r = ' + r.toFixed(2) + ' a₀\n' + v.toExponential(3) + ' a₀⁻³'
  }
  const separation = () => {
    const [a, b] = pointers.values()
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  listen(canvas, 'pointerdown', (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 1) probeAt(e)
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(canvas, name, (e) => pointers.delete(e.pointerId))
  }
  listen(canvas, 'pointermove', (e) => {
    const a = pointers.get(e.pointerId)
    if (!a) return
    const before = separation()
    const dx = e.clientX - a.x,
      dy = e.clientY - a.y
    a.x = e.clientX
    a.y = e.clientY
    if (before > 0) zoom(separation() / before)
    else if (slice()) probeAt(e)
    else rotate((-dx * 3.6) / Math.min(width, height), (-dy * 3.6) / Math.min(width, height))
  })
  listen(canvas, 'wheel', (e) => {
    e.preventDefault()
    zoom(Math.exp(-0.0018 * clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -120, 120)))
  })
  listen(canvas, 'dblclick', reset)
  listen(canvas, 'keydown', (e) => {
    const key = e.key
    if (key === 'Home') reset()
    else if (key === '+' || key === '=') zoom(1.17)
    else if (key === '-') zoom(1 / 1.17)
    else if (key.startsWith('Arrow') && !slice())
      rotate({ ArrowRight: -0.14, ArrowLeft: 0.14 }[key] || 0, { ArrowUp: 0.14, ArrowDown: -0.14 }[key] || 0)
    else return
    e.preventDefault()
    e.stopPropagation()
  })
  listen(canvas, 'webglcontextrestored', () => {
    dirty = true
  })
  const rotation = new T.Matrix4(),
    quaternion = new T.Quaternion()
  const nodeText = document.createElement('div')
  nodeText.className = 'hc-node'
  nodeText.textContent = tr('节面 z = 0 · 概率密度为零', 'Nodal plane z = 0 · zero density')
  overlay.append(nodeText)
  function setView() {
    basis.setFromMatrix4(rotation.makeRotationFromQuaternion(quaternion.fromArray(s.quaternion)))
    if (slice()) {
      if (s.xy) basis.set(1, 0, 0, 0, 0, 1, 0, -1, 0)
      else basis.identity()
    }
    const span = (s.sameScale ? 12.6 : autoSpan[q()]) / s.zoom
    halfSize.set(width, height).multiplyScalar(span / Math.min(width, height))
    const pixels = (width * 0.5) / halfSize.x
    const bar =
      [0.1, 0.25, 0.5, 1, 2, 5, 10].filter((v) => pixels * v < Math.min(102, width * 0.26)).pop() || 0.1
    hud('.hc-scale i').style.width = bar * pixels + 'px'
    hud('.hc-scale span').textContent = bar + ' a₀'
    for (let i = 0; i < 3; i++) {
      const d = [new T.Vector3(1, 0, 0), new T.Vector3(0, 0, -1), new T.Vector3(0, 1, 0)][i]
      const v = d.applyMatrix3(basis.clone().transpose())
      const [line, label] = axes[i].children
      for (const [name, value] of [
        ['x', v.x],
        ['y', -v.y],
      ]) {
        line.setAttribute(name + '2', 21 * value)
        label.setAttribute(name, 29 * value)
      }
      axes[i].style.visibility = Math.abs(v.z) > 0.964 ? 'hidden' : 'visible'
    }
    nodeText.hidden = !(s.orbital === '2p' && slice() && s.xy && s.plane === 0)
    setProbe()
  }
  controls()
  return {
    frame(dt, w, h) {
      if (!w || !h) return
      if (s.play && isMix() && !samples()) {
        s.phase = (s.phase + 45 * dt) % 360
        dirty = true
      } else if (running) {
        sweep = Math.min(5, sweep + dt * 0.64)
        s.count = Math.round(10 ** sweep)
        $('[data-hc="count"]').value = sweep
        if (sweep === 5) {
          running = false
          updatePlay()
        }
        dirty = true
      }
      if (!dirty && w === width && h === height && pixelW === canvas.width && pixelH === canvas.height) return
      dirty = false
      width = w
      height = h
      pixelW = canvas.width
      pixelH = canvas.height
      readouts()
      setView()
      const only = samples()
      points.visible = only || s.view === 'volume'
      if (points.visible) {
        const phase = isMix() ? (only ? angle(s.phase) : Math.PI / 2) : 0
        const key = s.orbital + ' ' + phase + ' ' + s.seed
        if (key !== oldKey) {
          positions(geom, s.orbital, phase, s.seed)
          oldKey = key
        }
        geom.setDrawRange(0, only ? s.count : Math.min(capacity, Math.max(18000, Math.floor(w * h * 0.12))))
      }
      uniforms.threshold.value = 10 ** s.surface
      uniforms.plane.value = s.plane
      uniforms.cosPhase.value = Math.cos(angle(s.phase))
      uniforms.mode.value = views.indexOf(s.view)
      uniforms.orbital.value = q()
      uniforms.dual.value = s.signed && (q() === 1 || q() === 2)
      uniforms.transverse.value = s.xy
      uniforms.pointOnly.value = only
      uniforms.ratio.value = canvas.width / w
      uniforms.gain.value = only ? clamp(5 / s.count ** 0.22, 0.36, 3) : 0.28
      uniforms.size.value = only ? clamp(24 / s.count ** 0.24, 2.6, 24) : 2.6
      renderer.render(scene, camera)
    },
    dispose() {
      events.abort()
      if (oldTab == null) canvas.removeAttribute('tabindex')
      else canvas.setAttribute('tabindex', oldTab)
      canvas.style.cursor = oldCursor
      canvas.style.touchAction = oldTouch
      overlay.remove()
      for (const object of [points, field]) {
        object.geometry.dispose()
        object.material.dispose()
      }
    },
  }
}
