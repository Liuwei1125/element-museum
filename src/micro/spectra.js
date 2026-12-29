import { gallery, bindGallery } from './moments.js'
import { collision, catalog, keys, stageAt, tint, format, phaseAt, widthAt, pairOf } from './emission152.js'
import { radianceView } from './radiance152.js'
import { prism } from './prism152.js'
import { ladder } from './ladder152.js'
import { source152 } from './source152.js'
import './spectra.css'

export function spectra(env) {
  const {
    stage,
    deck,
    panel,
    tr: t,
    canvas,
    icon,
    lower,
    show,
    labState: r,
    spectral: bank,
    lightKey,
    returnToLab,
    close,
  } = env
  const key = (bank.gas = lightKey || (keys.includes(bank.gas) ? bank.gas : 'h'))
  const cfg = catalog[key],
    { z, sample, data, kind } = cfg
  const initial = !sample && r.sourceId === z && r.sourcePhase != null
  const seed = initial ? r.labOptions?.light : null
  const slots = (bank.slots ??= {})
  const s = (slots[key] ??= {
    line: seed?.line ?? cfg.main,
    time: initial ? phaseAt(r.sourcePhase, key, true) : 0.68,
    focus: seed?.focus ?? 'all',
    zoom: seed?.zoom ?? false,
    resolution: seed?.resolution ?? 0.56,
    off: initial ? (seed?.off ?? false) : !!bank.off && sample,
    pose: initial ? r.sourcePose : null,
    aim: seed?.aim,
    input: seed?.input ?? 3.5,
  })
  if (bank.line != null) {
    s.line = bank.line
    s.off = false
    delete bank.line
  }
  bank.off = false
  const title = t(...cfg.title)
  const gas = kind === 'tube' || kind === 'globe'
  const event = () => (gas ? collision(data[s.line], s.input) : { allowed: true, remaining: s.input })
  const dom = (root, cls, html = '') => {
    const n = document.createElement('div')
    n.className = cls
    n.innerHTML = html
    root.append(n)
    return n
  }
  const at = (q) =>
    panel.querySelector(q) || lower.querySelector(q) || stage.querySelector(q) || deck.querySelector(q)
  const get = (k) => at('[data-sp="' + k + '"]'),
    press = (k, v) => get(k).setAttribute('aria-pressed', String(!!v))
  const btn = (k, text, label) =>
    '<button data-sp="' +
    k +
    '"' +
    (label ? ' aria-label="' + label + '" title="' + label + '"' : '') +
    '>' +
    text +
    '</button>'
  const modes = ['all', 'charge', 'matter']
  const names = [t('跟拍', 'Follow'), t('对照两态', 'States'), t('粒子群', 'Ensemble')]
  const stageNames = [
    kind === 'tube' || kind === 'globe' ? t('电子碰撞', 'Impact') : t('热碰撞', 'Collision'),
    t('激发态', 'Excited'),
    t('发出光子', 'Emission'),
    t('较低能态', 'Lower state'),
  ]
  const labels = { mix: t('混合', 'Mix'), ne: t('纯氖', 'Ne') }
  const selector = keys
    .map(
      (k) =>
        '<button data-gas="' +
        k +
        '" aria-pressed="' +
        (k === key) +
        '" title="' +
        t(...catalog[k].title) +
        '" aria-label="' +
        t(...catalog[k].title) +
        '"><i style="--chip:' +
        tint(catalog[k].data[catalog[k].main].nm) +
        '"></i>' +
        (labels[k] || catalog[k].symbol) +
        '</button>',
    )
    .join('')

  const note = t(
    '能级由核电荷、电子排布和电子间相互作用决定。激发时吸收能量，向低能态跃迁时可发出光子。能差越大，光子频率越高，波长越短。',
    'Nuclear charge, configuration and electron interactions shape the levels. Excitation takes energy. A radiative transition releases a photon. A larger gap gives a higher frequency and shorter wavelength.',
  )
  panel.innerHTML = `
 ${lightKey ? gallery(z, t) : '<div class="sp-gases">' + selector + '</div>'}
 <div class="sp-head mw-split"><div><div class="mw-kicker sp-species"></div><h3>${title}</h3></div>${btn('power', icon('Power'), t('开关光源', 'Toggle source'))}</div>
 <div class="sp-reading"><div class="sp-read"><strong></strong> nm</div><div><b class="sp-energy"></b><small class="sp-freq"></small></div></div>
 <div class="sp-pair">
  <div class="sp-top"><b class="sp-term"></b><small></small></div>
  <div class="sp-gap"><b>↑</b><b>↓</b><span>ΔE = hν</span><svg viewBox="0 0 140 42"><path class="sp-wave"/></svg></div>
  <div class="sp-bottom"><b class="sp-term"></b><small></small></div>
 </div>
 ${
   gas
     ? `<div class="sp-impact">
 <div class="mw-split"><label for="sp-in">${t('单次碰撞能量', 'Collision energy')}</label><output></output></div>
 <div class="sp-meter"><i></i><input id="sp-in" type="range" min="500" max="4000" step="1" data-sp="impact" value="${Math.round(s.input * 1000)}"></div>
 <div class="mw-split sp-report"><span></span><span></span></div></div>`
     : ''
 }
 <div class="sp-modes">${modes.map((k, i) => btn(k, names[i])).join('')}</div>
 <p class="sp-note sp-why"></p>
 ${key === 'h' ? '<div class="sp-race">' + btn('red', 'Hα · ' + t('红', 'Red')) + '<span>2.20 eV</span>' + btn('blue', 'Hβ · ' + t('蓝绿', 'Cyan')) + '</div>' : ''}
 <div class="sp-lines">${data.map((d, i) => '<button data-line="' + i + '" style="--chip:' + tint(d.nm) + '"></button>').join('')}</div>
 <div class="sp-detail"></div>
 <div class="sp-buttons">${btn('save', t('留作对照', 'Pin spectrum'))}${btn('clear', t('移除对照', 'Unpin'))}${btn('wide', t('放大微观', 'Expand model'))}</div>
 <div class="sp-compare mw-split" hidden><span></span><b></b></div>
 <div class="sp-mix" hidden><div class="mw-split"><b>${t('两束光的功率比', 'Mix two lines')}</b><output></output></div>
 <div class="sp-mixture"></div><input data-sp="ratio" aria-label="${t('当前线的辐射功率占比', 'Current radiant power fraction')}" type="range" min="0" max="100" value="${bank.ratio ?? 50}">
 <small></small><p>${t('仅混合这两条单色光，观察人眼的综合色。', 'Mix only these two monochromatic lights. The swatch models their combined colour.')}</p></div>
 <details class="sp-branch" hidden></details>
 ${!sample && returnToLab ? btn('apply', t('回实验剧场看这一刻 ↗', 'Take this moment to the lab ↗')) : ''}
 ${lightKey ? btn('atlas', t('比较全部 12 种光源 ↗', 'Compare all 12 sources ↗')) : ''}
 <details class="sp-notes"><summary>${t('为什么颜色不同？', 'Why different colours?')}</summary>
 <p>${note}</p>
 ${gas ? '<p>' + t('电子与已处于所选下态的原子碰撞。滑杆给出这一次碰撞的质心系动能，短线表示能量门槛。达到门槛只说明可能激发，这里选取成功的例子。能量不足时演示弹性散射。整体光源由其他碰撞维持。', 'Assume the atom starts in the chosen lower state. The tick marks the gap. The slider sets kinetic energy in the centre-of-mass frame for one encounter. Above threshold we show a possible excitation, below it an elastic collision. Other collisions sustain the source.') + '</p>' : ''}<p class="sp-extra"></p>
 <p>${t('从选定下态示意激发，末态可以仍是激发态。示意图的间距、时长、峰高与谱带宽度无测量含义。宏观发光由许多事件叠加。', 'Excitation is illustrated from the selected lower state, which may itself be excited. Spacing, timing, peak heights and band widths are illustrative. Many events contribute to the overall glow.')}</p>
 <p>${t('原子线取空气波长，能量按能级差。近红外用灰色标出。色样按 CIE 1931 计算并适配屏幕。', 'Atomic lines use air wavelengths and level differences. Grey indicates near infrared. CIE 1931 colours are adapted for the display.')}</p>
 <a class="sp-source" target="_blank" rel="noopener"></a>
 <p>CIE 2019 · <a href="https://doi.org/10.25039/CIE.DS.xvudnb9b" target="_blank" rel="noopener">CIE 1931 2° XYZ</a> · CSV → JSON · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></p>
 </details>
 <div class="sp-buttons">${btn('atom', cfg.symbol + ' · ' + t('原子结构 ↗', 'Atom ↗'))}${key === 'h' ? btn('cloud', t('氢电子云 ↗', 'Cloud ↗')) : ''}</div>`
  lower.innerHTML = `
 <div class="sp-linebar"><div class="sp-window"></div><label hidden><span>${t('带宽', 'FWHM')}</span><input data-sp="width" type="range" min="0" max="1000" value="${Math.round(1000 * s.resolution)}"><output></output></label>${btn('zoom', t('分辨双线', 'Resolve pair'))}</div>
 <div class="sp-scan"><canvas class="sp-graph"></canvas><div class="sp-strip" role="slider" tabindex="0" aria-label="${t('参考谱线', 'Reference line')}" aria-valuemin="0" aria-valuemax="${data.length - 1}"></div></div>
 <div class="sp-under" hidden></div>
 <div class="sp-axis"></div>
 <div class="sp-steps">${stageNames.map((n, i) => '<button data-event="' + i + '">' + n + '</button>').join('')}</div>
 <div class="sp-play">${btn('loop', '', t('循环播放或暂停', 'Loop or pause'))}
 <input data-sp="time" type="range" min="0" max="240" step="1" aria-label="${t('教学进度', 'Teaching phase')}">
 ${btn('rate', '1×', t('播放速度', 'Playback speed'))}${btn('emit', t('单次发射', 'One emission'))}</div>`
  const cap = dom(stage, 'mw-legend', t('微观示意', 'MODEL') + '<b></b>').lastChild
  dom(stage, 'sp-reset', btn('reset', icon('RotateCcw'), t('复位视角', 'Reset view')))
  const guide = dom(stage, 'mw-hint', t('轻点激发 · 拖动旋转', 'Tap to excite · Drag to orbit'))
  const source = source152({ ...env, cfg, s, choose, trigger })
  dom(deck, 'mw-legend', t('宏观模拟', 'MACRO') + '<b>' + title + '</b>')
  let playing = false,
    once = false,
    dirty = true
  const api = radianceView({ ...env, state: s, tag: (cls) => dom(stage, 'mx-tag ' + cls), onPick: trigger })
  const pinned = () => (bank.reference ? { ...catalog[bank.reference.key], line: bank.reference.line } : null)
  const instrument = prism({ lower, s, cfg, t, choose, pin: pinned })
  const levels = ladder({ panel, s, cfg, t, get, pinned })
  if (lightKey) bindGallery(panel, z, show)
  const times = [0.14, 0.4, 0.68, 0.925]
  function status() {
    get('loop').innerHTML = icon(playing ? 'Pause' : 'Play')
    press('loop', playing && !once)
    press('emit', playing && once)
    press('power', !s.off)
    const { allowed, remaining, missing } = event()
    if (gas) {
      if (key === 'h') {
        press('red', s.input === 2.2 && s.line === 3)
        press('blue', s.input === 2.2 && s.line === 2)
      }
      const n = at('.sp-impact')
      n.dataset.allowed = String(allowed)
      const unit = (data[s.line].energy - 0.5) / 3.5
      n.querySelector('i').style.left = 'calc(' + unit * 100 + '% + ' + (8 - 16 * unit) + 'px)'
      n.querySelector('output').textContent = s.input.toFixed(3) + ' eV'
      n.querySelector('span').textContent = allowed
        ? t('可激发', 'Channel open')
        : t('能量不足', 'Below threshold')
      n.querySelector('span+span').textContent =
        (allowed ? t('碰后余能 ', 'Remaining ') : t('还差 ', 'Short by ')) +
        (allowed ? remaining : missing).toFixed(3) +
        ' eV'
      get('emit').textContent = t('单次碰撞', 'One collision')
      lower.querySelector('[data-event="1"]').textContent = allowed ? stageNames[1] : t('散射', 'Scatter')
      lower.querySelector('[data-event="2"]').textContent = allowed ? stageNames[2] : t('未发光', 'No photon')
    }
    get('rate').textContent = (bank.rate ?? 1) + '×'
    for (const k of ['loop', 'time', 'emit']) get(k).disabled = !!s.off
    for (const b of lower.querySelectorAll('[data-event]')) b.disabled = !!s.off
    get('clear').hidden = !bank.reference
    get('save').textContent = bank.reference ? t('替换对照', 'Replace') : t('留作对照', 'Pin spectrum')
    get('zoom').textContent = s.zoom ? t('显示全谱', 'Full range') : t('局部放大', 'Zoom in')
    press('zoom', s.zoom)
    at('.sp-linebar label').hidden = !s.zoom
    at('.sp-linebar output').textContent = widthAt(s.resolution).toFixed(3) + ' nm'
    for (const m of modes) press(m, s.focus === m)
    dirty = true
  }
  function choose(i) {
    s.line = i
    levels.select()
    instrument.update()
    status()
  }
  function trigger() {
    s.off = false
    s.time = 0
    playing = once = true
    choose(s.line)
  }
  function seek(q) {
    s.time = q
    playing = once = false
    status()
  }
  get('power').onclick = () => {
    s.off = !s.off
    playing = once = false
    choose(s.line)
  }
  get('reset').onclick = () => {
    api.reset()
    dirty = true
  }
  get('loop').onclick = () => {
    playing = !playing
    once = false
    if (s.time >= 1) s.time = 0
    status()
  }
  get('emit').onclick = trigger
  get('rate').onclick = () => {
    bank.rate = bank.rate === 0.5 ? 0.25 : bank.rate === 0.25 ? 1 : 0.5
    status()
  }
  if (key === 'h')
    for (const [name, i] of [
      ['red', 3],
      ['blue', 2],
    ])
      get(name).onclick = () => {
        s.input = 2.2
        get('impact').value = 2200
        s.line = i
        s.focus = 'charge'
        trigger()
      }
  if (gas)
    get('impact').oninput = (e) => {
      s.input = +e.target.value / 1000
      seek(0.68)
    }
  get('time').oninput = (e) => seek(+e.target.value / 240)
  get('zoom').onclick = () => {
    s.zoom = !s.zoom
    if (s.zoom) {
      const gap = Math.abs(data[s.line].nm - data[pairOf(data, s.line)].nm)
      s.resolution = Math.max(0, Math.min(1, Math.log10(gap / 0.002 / 3) / 3.75))
      get('width').value = s.resolution * 1000
    }
    choose(s.line)
  }
  get('width').oninput = (e) => {
    s.resolution = +e.target.value / 1000
    instrument.update()
    status()
  }
  get('save').onclick = () => {
    bank.reference = { key, line: s.line }
    choose(s.line)
  }
  get('clear').onclick = () => {
    bank.reference = null
    choose(s.line)
  }
  get('wide').onclick = () => {
    const on = deck.classList.toggle('sp-hidden')
    press('wide', on)
    get('wide').textContent = on ? t('恢复双屏', 'Split view') : t('放大微观', 'Expand model')
  }
  get('atom').onclick = () =>
    show('atom', { z, q: 0, density: false, shell: null, ...(z === 10 ? { mass: 20 } : {}) })
  if (get('cloud')) get('cloud').onclick = () => show('cloud')
  if (get('atlas')) get('atlas').onclick = () => show('spectra', { gas: key })
  if (get('apply'))
    get('apply').onclick = () => {
      const pose = source.pose()
      const options = {
        light: {
          line: s.line,
          focus: s.focus,
          zoom: s.zoom,
          resolution: s.resolution,
          aim: s.aim,
          input: s.input,
        },
      }
      const q = s.off ? 0 : phaseAt(s.time, key)
      close()
      returnToLab(z, q, pose, options)
    }
  for (const m of modes)
    get(m).onclick = () => {
      s.focus = m
      status()
    }
  for (const b of panel.querySelectorAll('[data-line]')) b.onclick = () => choose(+b.dataset.line)
  for (const b of lower.querySelectorAll('[data-event]')) b.onclick = () => seek(times[b.dataset.event])
  for (const b of panel.querySelectorAll('[data-gas]'))
    b.onclick = () => {
      if (key !== b.dataset.gas) show('spectra', { gas: b.dataset.gas })
    }
  const pause = () => {
    if (document.hidden) seek(s.time)
  }
  document.addEventListener('visibilitychange', pause)
  choose(s.line)
  return {
    frame(dt, w, h) {
      if (playing && !s.off) {
        s.time += (dt * (bank.rate ?? 1)) / 3.8
        if (s.time >= 1) {
          if (once) seek(1)
          else s.time %= 1
        }
        dirty = true
      }
      const { allowed, remaining } = event()
      if (dirty) {
        const step = stageAt(s.time)
        guide.textContent = s.off
          ? t('轻点启动', 'Tap to restart')
          : !allowed
            ? t('选定碰撞能量不足 · 其他粒子仍发光', 'Selected collision only · Others still glow')
            : s.focus === 'charge'
              ? t('同一物种 · 两个状态', 'One species · Two states')
              : s.focus === 'matter'
                ? t('多次碰撞叠加 · 示意', 'Many independent events')
                : t('轻点激发 · 拖动旋转', 'Tap to excite · Drag to orbit')
        cap.textContent = s.off
          ? t('光源已关', 'Source off')
          : lower.querySelector('[data-event="' + step + '"]').textContent
        get('time').value = Math.round(s.time * 240)
        panel.dataset.phase = Math.round(s.time * 10000)
        panel.dataset.spectralSource = key
        levels.draw(s.time, allowed)
      }
      const line = data[s.line],
        color = tint(line.nm)
      source.draw(phaseAt(s.time, key), dirty)
      api.draw(s.time, w, h, {
        key,
        line,
        color,
        power: s.off ? 0 : 1,
        focus: s.focus,
        kind: line.band ? 'band' : kind,
        low: true,
        allowed,
        speed: Math.sqrt(remaining / s.input),
      })
      instrument.draw()
      dirty = false
    },
    dispose() {
      bank.ratio = +get('ratio').value
      deck.classList.remove('sp-hidden')
      delete panel.dataset.phase
      delete panel.dataset.spectralSource
      document.removeEventListener('visibilitychange', pause)
      source.dispose()
      api.dispose()
    },
  }
}
