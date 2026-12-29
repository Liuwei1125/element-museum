import * as T from 'three'
import { hydrogen, neon, ink } from './lines.js'
import './spectra.css'

const clamp = T.MathUtils.clamp
const span = (nm) => ((nm - 380) / 360) * 100
const source = { h: 'hydrogentable2', ne: 'neontable3' }
const name = (gas) => (gas === 'h' ? 'H I' : 'Ne I')
const set = (gas) => (gas === 'h' ? hydrogen : neon)
function strip(gas) {
  return set(gas)
    .map(({ nm }, i) => '<i style="left:' + span(nm) + '%;--tint:' + ink(nm) + '" data-index="' + i + '"></i>')
    .join('')
}
export function spectra({ stage, deck, canvas, bench, panel, tr: t, state: s, show, lower, icon }) {
  const gas = s.gas,
    mix = gas === 'mix',
    h = gas === 'h',
    data = set(gas)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const title = h
    ? t('氢气光谱管', 'Hydrogen discharge')
    : mix
      ? t('混合气体等离子球', 'Mixed-gas globe')
      : t('纯氖灯管', 'Pure neon tube')
  s.line ??= h ? 3 : 8
  s.time ??= 0.46
  s.animate ??= !reduced
  const { v, c, model, draw } = bench.load(h ? 1 : 10, !mix)
  const $ = (q) => panel.querySelector(q)
  const btn = (k, text) => '<button data-sp="' + k + '">' + text + '</button>'
  const control = (k) => $('[data-sp="' + k + '"]')
  c.setAttribute('aria-label', title)
  canvas.hidden = true
  const stamp = document.createElement('div')
  stamp.className = 'mw-legend'
  stamp.innerHTML = t('放电　/　模拟', 'DISCHARGE　/　MODEL') + '<b>' + title + '</b>'
  deck.append(stamp)
  const hint = document.createElement('div')
  hint.className = 'mw-hint'
  hint.textContent = mix
    ? t('拖动球面 · 聚拢光丝', 'Drag over the globe to focus the filaments')
    : t('拖动旋转 · 滚轮缩放', 'Drag to orbit · Scroll to zoom')
  deck.append(hint)
  const diagram = document.createElement('div')
  diagram.className = 'sp-field'
  diagram.innerHTML = `<div class="mw-legend">${t('发射　/　能级示意', 'EMISSION　/　MODEL')}<b>${mix ? t('仅示氖成分', 'Neon component') : name(gas)}</b></div>
  <div class="sp-read"><strong></strong><span> nm</span><div></div></div>
  <svg viewBox="0 0 440 330" class="sp-transition" role="img" aria-label="${t('向较低能级跃迁并发出光子', 'Transition to a lower level with photon emission')}">
  <defs>
    <radialGradient id="sp-halo"><stop stop-color="currentColor" stop-opacity=".8"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
    <linearGradient id="sp-bar"><stop stop-color="currentColor" stop-opacity="0"/><stop offset=".28" stop-color="currentColor"/><stop offset=".72" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>
  </defs>
  <g class="sp-pair">
    <path d="M20 75H420 M20 264H420" stroke="#9fb9cf" stroke-opacity=".44" stroke-dasharray="2 4"/>
    <path d="M20 71H240 M20 260H240" stroke="#c9dfef" stroke-width="2"/>
    <text x="20" y="51"></text><text x="20" y="300"></text>
    <path d="M87 88V239 M77 228 L87 239 97 228" fill="none" stroke="currentColor" stroke-width="3"/>
    <text x="124" y="151" class="sp-energy"></text>
    <text x="124" y="185" class="sp-caption">ΔE = hν</text>
  </g>
  <g class="sp-emission">
    <rect x="20" width="220" height="5" fill="url(#sp-bar)" class="sp-lit"/>
    <circle cx="87" r="57" fill="url(#sp-halo)"/>
    <path class="sp-glow" stroke-width="11" opacity=".24" fill="none" stroke="currentColor"/>
    <path class="sp-wave" stroke-width="2.6" fill="none" stroke="currentColor"/>
  </g>
  </svg>
  <div class="sp-note"></div>`
  stage.append(diagram)
  const [top, bottom, energy] = diagram.querySelectorAll('svg text')
  const glow = diagram.querySelector('circle'),
    shine = diagram.querySelector('.sp-lit')
  const wave = diagram.querySelector('.sp-wave'),
    bloom = diagram.querySelector('.sp-glow')
  const note = diagram.querySelector('.sp-note')
  const read = diagram.querySelector('.sp-read')
  const group = diagram.querySelector('.sp-emission')
  panel.innerHTML = `<div class="mw-kicker">${t('发射光谱', 'EMISSION SPECTRUM')}　/　NIST</div>
   <h3>${t('这束光从哪里来？', 'Where does the light come from?')}</h3>
   <div class="mw-row sp-gases">${[
     ['h', t('氢', 'Hydrogen')],
     ['ne', t('纯氖', 'Neon')],
     ['mix', t('混合气体', 'Mixture')],
   ]
     .map(
       ([k, title]) => '<button data-gas="' + k + '" aria-pressed="' + (k === gas) + '">' + title + '</button>',
     )
     .join('')}</div>
   <div class="mw-row">${btn('power', '')}${btn('emit', t('单次发射', 'One emission'))}</div>
   <div class="sp-time"><button data-sp="loop"></button><input type="range" data-sp="time" min="0" max="240" value="0" aria-label="${t('发射示意进度', 'Emission progress')}"></div>
   <p>${
     h
       ? t(
           '放电时，受激氢原子可以辐射光子。点选巴耳末系中的一条线，查看其跃迁。',
           'Select a Balmer line to see how excited hydrogen atoms emit a photon.',
         )
       : mix
         ? t(
             '移动手指改变放电区域，发光丝是许多碰撞事件的集合。下方只列氖线，不能从它还原混合气体的完整光谱。',
             'The filaments trace regions of discharge. Drag to redirect them. Only the neon component is shown, not the full spectrum.',
           )
         : t(
             '氖原子受碰撞激发。图中选出的可见跃迁，终态仍是激发态。多条谱线共同形成橙红辉光。',
             'Collisions excite neon. These transitions end in excited levels. Several lines contribute to the orange-red glow.',
           )
   }</p>
   <div class="mw-group sp-choices">
    <div class="mw-split"><b>${t('参考线 · 空气波长', 'Air wavelengths')}</b><small>nm</small></div>
    <div class="sp-grid">${data.map(({ name, nm }, i) => '<button data-line="' + i + '"><i style="background:' + ink(nm) + '"></i>' + (h ? name + '　' : '') + nm.toFixed(2) + '</button>').join('')}</div>
    <div class="sp-detail"></div>
   </div>
   <div class="mw-group sp-watch">
    <div class="mw-row">${btn('save', t('留存对照谱', 'Pin reference'))}${btn('clear', t('移除对照', 'Remove'))}</div>
    <p>${t('下方横轴可拖动选线。对照谱与当前谱共用同一波长标尺。', 'Drag the spectrum to select a line. Pinned and current references use one wavelength scale.')}</p>
    ${h ? btn('cloud', t('观察氢原子电子云', 'Explore hydrogen orbitals') + ' ↗') : btn('atom', t('查看氖的电子排布', 'Inspect neon configuration') + ' ↗')}
   </div>
   <p>${t('NIST 参考数据节选。谱线宽度、亮度与屏幕颜色为示意。两能级间距未按比例绘制，动画时间已拉长。', 'Selected NIST lines. Width, brightness and screen color are illustrative. Level spacing and time are schematic.')}</p>
   <a href="https://physics.nist.gov/PhysRefData/Handbook/Tables/${source[h ? 'h' : 'ne']}.htm" target="_blank" rel="noopener">NIST · ${name(gas)} ↗</a>`
  lower.innerHTML = `<div class="mw-split sp-instrument"><b></b><span></span></div>
    <div class="sp-strip" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="${data.length - 1}" aria-label="${t('参考谱线', 'Reference line')}">${strip(gas)}<b></b></div>
    <div class="sp-under"></div>
    <div class="sp-axis">${[380, 440, 500, 560, 620, 680, 740].map((nm) => '<span>' + nm + '</span>').join('')}</div>`
  const bar = lower.querySelector('.sp-strip')
  const under = lower.querySelector('.sp-under')
  const needle = bar.querySelector('b')
  let mark = 0,
    clock = 0,
    once = false,
    dirty = true,
    last = -1
  function choose(i, reset = true) {
    s.line = clamp(i, 0, data.length - 1)
    const line = data[s.line]
    const color = ink(line.nm)
    diagram.style.setProperty('--photon', color)
    top.textContent = line.from
    bottom.textContent = line.to
    energy.textContent = line.energy.toFixed(3) + ' eV'
    read.querySelector('strong').textContent = line.nm.toFixed(2)
    read.querySelector('div').textContent =
      line.name + '　/　' + (line.energy / 4.135667696e-3).toFixed(1) + ' THz'
    for (const x of panel.querySelectorAll('[data-line]'))
      x.setAttribute('aria-pressed', Number(x.dataset.line) === s.line)
    bar.setAttribute('aria-valuenow', s.line)
    bar.setAttribute('aria-valuetext', line.nm.toFixed(3) + ' nm')
    needle.style.left = span(line.nm) + '%'
    lower.querySelector('.sp-instrument span').textContent = line.nm.toFixed(3) + ' nm'
    $('.sp-detail').textContent = h
      ? t(
          '每组取一条代表线，省略精细结构。能量按主量子数近似。',
          'One component per group. Fine structure omitted in level energies.',
        )
      : line.upper.toFixed(2) + ' → ' + line.lower.toFixed(2) + ' cm⁻¹'
    last = -1
    if (reset && !s.off) s.time = s.animate ? 0.12 : 0.52
    dirty = true
  }
  function status() {
    bar.classList.toggle('sp-dark', s.off)
    diagram.classList.toggle('sp-dark', s.off)
    control('power').innerHTML =
      icon(s.off ? 'Sun' : 'Moon') + (s.off ? t('接通电源', 'Power on') : t('关掉电源', 'Power off'))
    control('power').setAttribute('aria-pressed', !s.off)
    control('emit').disabled = s.off
    control('loop').disabled = control('time').disabled = s.off
    playback()
    control('clear').disabled = !s.saved
    under.hidden = !s.saved
    under.innerHTML = s.saved ? strip(s.saved) : ''
    lower.querySelector('.sp-instrument b').textContent =
      (s.off ? t('已断电 · 参考线', 'Off · reference') : t('参考谱', 'Reference')) +
      '　' +
      name(gas) +
      (s.saved ? t('　/　下方 ', '　/　Below ') + name(s.saved) : '')
    note.textContent = s.off
      ? t('已断电 · 保留参考能级', 'Power off · reference levels')
      : t('点击能级图 · 单次发射', 'Tap to emit once')
    last = -1
    dirty = true
  }
  function playback() {
    const playing = !s.off && (s.animate || once)
    const label = playing ? t('暂停', 'Pause') : t('循环', 'Loop')
    control('loop').innerHTML = icon(playing ? 'Pause' : 'Play') + label
  }
  control('loop').onclick = () => {
    s.animate = !(s.animate || once)
    once = false
    if (s.animate && s.time >= 1) s.time = 0
    playback()
  }
  control('time').oninput = (e) => {
    s.animate = once = false
    s.time = Number(e.target.value) / 240
    playback()
  }
  function emit() {
    if (s.off) return
    s.time = 0
    once = true
    s.animate = false
    playback()
    dirty = true
  }
  for (const b of panel.querySelectorAll('[data-gas]'))
    b.onclick = () => {
      const k = b.dataset.gas
      if (k !== gas) show('spectra', { gas: k, line: k === 'h' ? 3 : h ? 8 : s.line, off: false, time: 0.52 })
    }
  for (const b of panel.querySelectorAll('[data-line]')) b.onclick = () => choose(+b.dataset.line)
  bar.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault()
      choose(
        e.key === 'Home' ? 0 : e.key === 'End' ? data.length - 1 : s.line + (e.key === 'ArrowRight' ? 1 : -1),
      )
    }
  }
  function scan(e) {
    const rect = bar.getBoundingClientRect(),
      nm = 380 + (360 * (e.clientX - rect.left)) / rect.width
    choose(data.reduce((a, l, i) => (Math.abs(l.nm - nm) < Math.abs(data[a].nm - nm) ? i : a), 0))
  }
  bar.onpointerdown = (e) => {
    bar.setPointerCapture(e.pointerId)
    scan(e)
  }
  bar.onpointermove = (e) => {
    if (bar.hasPointerCapture(e.pointerId)) scan(e)
  }
  control('power').onclick = () => {
    s.off = !s.off
    once = false
    s.animate = !reduced
    s.time = 0.52
    status()
  }
  control('emit').onclick = diagram.onclick = emit
  control('save').onclick = () => {
    s.saved = gas
    status()
  }
  control('clear').onclick = () => {
    delete s.saved
    status()
  }
  if (h) control('cloud').onclick = () => show('cloud')
  else control('atom').onclick = () => show('atom', { z: 10, q: 0, mass: 20, density: false, shell: null })
  if (mix) {
    // The stand and controls surround the instrument. Intersect the glass
    // in its own frame, including camera zoom and the current aspect ratio.
    const asset = model.root.children.find((o) => o.userData.touchTarget)
    const ball = new T.Sphere(new T.Vector3(0, 0.128, 0), 0.988)
    const ray = new T.Raycaster(),
      inv = new T.Matrix4()
    const aim = (e) => {
      if (s.off) return
      const r = c.getBoundingClientRect()
      ray.setFromCamera(
        { x: (2 * (e.clientX - r.left)) / r.width - 1, y: 1 - (2 * (e.clientY - r.top)) / r.height },
        v.camera,
      )
      const local = ray.ray.applyMatrix4(inv.copy(asset.matrixWorld).invert())
      const target = asset.userData.touchTarget
      if (!local.intersectSphere(ball, target)) local.closestPointToPoint(ball.center, target)
      target.sub(ball.center).normalize()
      asset.userData.touched = true
      dirty = true
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId)
      aim(e)
    }
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) aim(e)
    }
    c.onpointerup =
      c.onpointercancel =
      c.onlostpointercapture =
        () => {
          asset.userData.touched = false
          dirty = true
        }
  }
  choose(s.line, false)
  status()
  return {
    frame(dt) {
      clock += dt
      if (!s.off && (s.animate || once)) {
        s.time += dt / 3.8
        if (s.time >= 1) {
          if (once) {
            once = false
            s.time = 1
            playback()
          } else s.time -= 1
        }
        if (clock - mark > 0.034) dirty = true
      }
      if (dirty) {
        mark = clock
        if (mix) model.seek(s.off ? 0 : 0.36 + 0.14 * Math.sin(clock * 1.8))
        else model.update(clock, s.off ? 1 : 0, { x: 0, y: 0 })
      }
      draw(dirty)
      dirty = false
      const phase = Math.round(240 * s.time)
      if (phase === last) return
      last = phase
      control('time').value = phase
      const at = s.time
      const lit = at < 0.34 ? 71 : 260
      glow.setAttribute('cy', lit)
      shine.setAttribute('y', lit - 2)
      group.style.opacity = s.off ? '0' : '1'
      const nm = data[s.line].nm
      let path = ''
      for (let i = 0; i <= 220; i++) {
        const x = i * 1.45
        const y =
          221 +
          19 * Math.sin(6.283 * (x / (nm * 0.077) - at * 4)) * Math.exp(-(((x - (at - 0.32) * 606) / 62) ** 2))
        path += (i ? 'L' : 'M') + (106 + x).toFixed(1) + ' ' + y.toFixed(1)
      }
      for (const line of [wave, bloom]) {
        line.setAttribute('d', path)
        line.style.opacity = String(
          Math.min(1, Math.max(0, (at - 0.31) * 13), Math.max(0, (1 - at) * 9)) * (line === bloom ? 0.32 : 1),
        )
      }
    },
    dispose() {},
  }
}
