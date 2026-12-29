import { occupancy } from './occupancy.js'
import { elements } from '../data/elements-records.ts'
import { atomScene } from './atom-scene.js'
import { charges, composition, superscript } from './atom-model.js'
import { profiles } from './atom-density.js'
import './atom.css'

const shellName = 'KLMNOPQ'
const ion = (q) => (q === 0 ? '' : (Math.abs(q) === 1 ? '' : superscript(Math.abs(q))) + (q > 0 ? '⁺' : '⁻'))
const glyph = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${name}"/></svg>`
const left = glyph('M15 6L9 12L15 18'),
  right = glyph('M9 6L15 12L9 18')

function delta(model, tr) {
  if (!model.q) return ''
  const seen = new Map()
  for (const r of composition(model.z).orbitals) seen.set(r.label, -r.count)
  for (const r of model.orbitals) seen.set(r.label, (seen.get(r.label) || 0) + r.count)
  const changes = [...seen]
    .filter(([, v]) => v)
    .map(([label, v]) => label + ' ' + (v < 0 ? '−' : '+') + Math.abs(v))
  return tr('与中性原子相比', 'Relative to the neutral atom') + '　' + changes.join(' · ')
}

export function atom({ stage, panel, tr, renderer, canvas, state, z, updateHash }) {
  const surface = document.createElement('div')
  surface.className = 'atom-overlay'
  stage.append(surface)
  const aside = document.createElement('div')
  aside.className = 'atom-aside'
  panel.append(aside)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  state.z ??= z || 29
  state.highlight ??= -1
  state.turn ??= !reduced
  state.split ??= false
  state.density ??= false
  state.section ??= false
  state.offset ??= 0
  const scene = atomScene({ canvas, renderer, state, pick: focusKind })
  const name = (e) => tr(e.name, e.english)
  const labels = [tr('中子', 'Neutrons'), tr('质子', 'Protons'), tr('电子', 'Electrons')]
  const button = (key, value, pressed, disabled = false, title = '') =>
    `<button type="button" data-at="${key}"${pressed === undefined ? '' : ' aria-pressed="' + pressed + '"'}${disabled ? ' disabled' : ''}${title ? ' title="' + title + '" aria-label="' + title + '"' : ''}>${value}</button>`
  let model
  function focusKind(kind) {
    state.highlight = state.highlight === kind ? -1 : kind
    draw()
  }
  function renderOverlay() {
    const { profile, mass, z, q, element, neutrons } = model
    if (!model.electrons || state.density) state.wheel = false
    canvas.hidden = !!state.wheel
    if (state.wheel) {
      surface.innerHTML =
        occupancy(model, state, tr) +
        '<div class="mw-legend">' +
        tr('电子分层 · 计数图', 'Shell counts') +
        (model.predicted ? tr(' · 预测', ' · Predicted') : '') +
        isotopeMarkup() +
        '</div>' +
        '<div class="atom-controls">' +
        button('wheel', tr('返回原子核', 'Nucleus')) +
        '</div>' +
        '<div class="mw-hint">' +
        tr(
          '点按分层 · 每点代表一个电子占据，不表示轨迹或距离',
          'Pick a shell · Dots count electrons, radii show shell order',
        ) +
        '</div>'
      return
    }
    const short = state.density
      ? tr('核子分布 · 计算', 'Nucleon density · Model')
      : tr('原子核 · 计数示意', 'Nucleus · Count model')
    function isotopeMarkup() {
      return `<div class="atom-symbol"><span><b>${mass}</b><b>${z}</b></span>${element.symbol}<sup>${ion(q)}</sup></div>`
    }
    const isotope = isotopeMarkup()
    const legend = (k, n) => button('type' + k, `<i></i>${labels[k]} <b>${n}</b>`, state.highlight === k, !n)
    const control = state.density
      ? button('density', tr('计数示意', 'Count view'))
      : button('split', state.split ? tr('合拢', 'Combine') : tr('分组', 'Separate'), state.split, !neutrons)
    const controls = `<div class="atom-controls">${control}${button('turn', state.turn ? glyph('M9 5v14 M15 5v14') : glyph('M7 4l12 8-12 8Z'), state.turn, false, state.turn ? tr('暂停转动', 'Pause rotation') : tr('自动转动', 'Auto rotate'))}${button('reset', glyph('M4 11a8 8 0 1 1 2 7 M4 4v7h7'), undefined, false, tr('重置视角', 'Reset camera'))}</div>`
    surface.innerHTML = `<div class="mw-legend">${short}${isotope}</div>${controls}
      <div class="atom-key">${legend(1, z)}${legend(0, neutrons)}${!state.density && model.electrons ? button('wheel', tr('电子图', 'Shells')) : ''}</div>
      <div class="mw-hint">${state.density ? tr('球平均径向采样 · 点数与核子数无关', 'Spherical radial sampling · Dots are independent samples') : tr('点选核子 · 拖动旋转 · 缩放观察 · 非真实比例', 'Pick a nucleon · Drag to rotate · Zoom · Not to scale')}</div>`
    canvas.setAttribute(
      'aria-label',
      name(element) +
        '-' +
        mass +
        ' · ' +
        short +
        ' · ' +
        z +
        ' ' +
        labels[1] +
        ' · ' +
        neutrons +
        ' ' +
        labels[0],
    )
  }
  function renderShells() {
    const { shells, orbitals, electrons, predicted, ground } = model
    if (!electrons)
      return `<p>${tr('全部电子已移除。这里只剩下裸原子核。', 'All electrons have been removed. This is a bare nucleus.')}</p>`
    const current = state.shell
    const menu = shells
      .map((n, i) =>
        button(
          'n' + (i + 1),
          `<small>${shellName[i]}</small><b>${n}</b>`,
          current === i + 1,
          false,
          tr('电子层', 'Shell ') + shellName[i] + ' · ' + n + ' e⁻',
        ),
      )
      .join('')
    const groups = orbitals.filter((r) => r.n === current)
    const rows = groups
      .map((o) => {
        const slots = o.boxes.map((b) => `<span class="atom-box">${['', '↑', '↑↓'][b]}</span>`).join('')
        return button(
          o.label,
          `<b>${o.label}${superscript(o.count)}</b><span class="atom-block">${slots}</span>`,
          state.active === o.label,
          false,
          o.label +
            ' · ' +
            o.count +
            ' e⁻ · ' +
            o.boxes.filter((b) => b === 1).length +
            tr(' 个未成对', ' unpaired'),
        )
      })
      .join('')
    const sub = groups.find((o) => o.label === state.active)
    const unpaired = sub.boxes.filter((n) => n === 1).length
    const info = tr(
      `${sub.label} 有 ${sub.boxes.length} 个轨道、${sub.count} 个电子，其中 ${unpaired} 个未成对。`,
      `${sub.label} has ${sub.boxes.length} orbital${sub.boxes.length === 1 ? '' : 's'} and ${sub.count} electron${sub.count === 1 ? '' : 's'}. Unpaired in this subshell · ${unpaired}.`,
    )
    return `
      <div class="atom-caption">${tr('电子排布', 'Electron configuration')}<span>${predicted ? tr('预测', 'Predicted') : tr('孤立基态', 'Isolated ground state')}</span></div>
      <p class="atom-config">${ground}</p>
      <div class="atom-shells">${menu}</div>
      <div class="atom-caption">${tr('轨道占据', 'Orbital occupancy')} <span>n = ${current} · ${shells[current - 1]} e⁻</span></div>
      <div class="atom-boxes">${rows}</div>
      <p aria-live="polite">${info}</p>
      <p>${tr('每格一个轨道，箭头表示自旋投影。等价轨道的排列仅举一例。', 'Each box is an orbital. Arrows show spin projections. Equivalent orbitals can be ordered differently.')}</p>
    `
  }
  function renderDensity() {
    const { profile, mass, element } = model
    const id = element.symbol + mass
    const options = Object.keys(profiles)
      .map((key) => {
        const [sym, m] = key.match(/[A-Za-z]+|\d+/g)
        return button('rho' + key, superscript(m) + sym, state.density && key === id)
      })
      .join('')
    const extent = profile ? Math.max(...profile.map((p) => p[14])) : 0
    state.offset = Math.max(-extent, Math.min(extent, state.offset))
    const chart = state.density
      ? `
      <div class="atom-scan">
      <div class="mw-split">${button('section', tr('薄层扫描', 'Scan a slab'), state.section)}${state.section ? button('centre', tr('回到中心', 'Centre')) : ''}<output data-layer-count></output></div>
      ${state.section ? `<label><div class="mw-split">${tr('切面偏移', 'Offset')}<output data-layer-offset></output></div><input data-layer type="range" step="0.001" min="${-extent}" max="${extent}" value="${state.offset}"></label><p>${tr('薄层厚 0.40 fm。转动视角可从侧面观察。读数为当前可选范围内的采样点数，与真实核子数无关。', 'Thickness 0.40 fm. Rotate to see the slab edge-on. The count refers to samples inside the selection, independent of the actual nucleon count.')}</p>` : ''}
      </div>
      <div class="atom-caption">${tr('径向距离中位数', 'Median radial distance')} <span>${id === 'H2' ? 'AV18' : 'AV18 + UX'}</span></div>
      ${[1, 0]
        .map((kind) => {
          const median = (profile[1 - kind] ?? profile[0])[9]
          return `<div class="atom-quantile">${labels[kind]}<i><b style="width:${(median / 3) * 100}%"></b></i>${median.toFixed(2)} fm</div>`
        })
        .join('')}
      <p>${tr('半数采样位置距质心小于此值。图中显示单核子分布的统计样本，省略最外侧约 0.1% 的长尾。', 'Half of sampled positions fall inside this radius from the centre of mass. The view samples single-nucleon densities and omits the outer 0.1% tail.')}</p>
      ${button('density', tr('返回核子计数', 'Back to counts'))}`
      : `<p>${tr('选择下列轻核，查看计算所得的质子与中子径向分布。', 'Choose a light nucleus to inspect the calculated radial distributions of protons and neutrons.')}</p>`
    return `<div class="atom-density"><div class="atom-caption">${tr('核子分布', 'Nucleon densities')}<span>Argonne</span></div>
       <div class="atom-options">${options}</div>${chart}
       ${state.beforeDensity ? button('return', tr('回到原选择', 'Restore previous atom')) : ''}</div>`
  }
  function renderPanel() {
    const { z, q, mass, choices, element, neutrons, electrons, predicted } = model
    const masses = choices.slice().sort((a, b) => a - b)
    const list = elements
      .map(
        (e) => `<option value="${e.z}"${e.z === z ? ' selected' : ''}>${e.z}　${e.symbol}　${name(e)}</option>`,
      )
      .join('')
    const opts = charges(element.symbol)
      .map((k) => button('q' + k, element.symbol + ion(k), q === k))
      .join('')
    const isotopes = masses.map((a) => button('a' + a, superscript(a) + element.symbol, a === mass)).join('')
    const note = predicted
      ? tr('本馆只列中性原子预测排布。', 'Only a predicted neutral configuration is listed.')
      : delta(model, tr)
    const counts = [
      [1, z, 'p⁺'],
      [0, neutrons, 'n⁰'],
      [2, electrons, 'e⁻'],
    ]
      .map(([k, n, s]) => `<div><small>${s} ${labels[k]}</small><b>${n}</b></div>`)
      .join('')
    const evidence = `<details ${state.open ? 'open' : ''}><summary>${tr('怎样读图 · 数据来源', 'How to read this · Sources')}</summary>
      <p>${tr('质子数 Z 决定元素。中子数为质量数 A 减 Z，电子数为 Z 减电荷数。质量数取自具体核素。所列核素可能具有放射性。', 'Protons identify the element. Neutrons equal mass number A minus Z. Electrons equal Z minus the signed charge. Some listed nuclides are radioactive.')}</p>
      <p>${tr('核子的位置与颜色只用于计数。电子排布对应孤立物种，不能直接套用到金属或水溶液中。高原子序数物种的方框是简化的占据图。', 'Position and colour in count mode illustrate composition. Isolated species have different environments from metals or hydrated ions. Boxes simplify relativistic structure for heavy elements.')}</p>
      <p>${tr('核素', 'Nuclides')} · <a href="https://www-nds.iaea.org/relnsd/vcharthtml/api_v0_guide.html" target="_blank" rel="noopener">IAEA LiveChart</a><br>
      ${tr('排布', 'Occupancy')} · <a href="https://pubchem.ncbi.nlm.nih.gov/periodic-table/" target="_blank" rel="noopener">PubChem</a> · <a href="https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html" target="_blank" rel="noopener">NIST ASD</a><br>
      ${tr('核子分布', 'Nuclear profiles')} · <a href="https://www.phy.anl.gov/theory/research/density/" target="_blank" rel="noopener">Argonne</a> · <a href="https://doi.org/10.1103/PhysRevC.89.024305" target="_blank" rel="noopener">Wiringa et al.</a></p></details>`
    aside.innerHTML = `
      <div class="mw-kicker">${tr('原子档案', 'ATOMIC ATLAS')}　${String(z).padStart(3, '0')} / 118</div>
      <div class="atom-selector">${button('prev', left, undefined, z === 1, tr('上一元素', 'Previous element'))}
      <select aria-label="${tr('选择元素', 'Choose element')}" data-at="element">${list}</select>
      ${button('next', right, undefined, z === 118, tr('下一元素', 'Next element'))}</div>
      <div class="atom-counts" aria-live="polite">${counts}</div>
      <div class="atom-caption">${tr('同位素', 'Isotope')}<span>A = ${mass}</span></div>
      <div class="atom-options">${isotopes}</div>
      <div class="atom-caption">${tr('电荷态', 'Charge')}<span>q = ${q > 0 ? '+' : ''}${q}</span></div>
      <div class="atom-options">${opts}</div>
      ${note ? '<p class="atom-delta">' + note + '</p>' : ''}
      ${renderShells()}
      ${renderDensity()}
      ${evidence}
    `
    aside.querySelector('details').ontoggle = (e) => {
      if (e.target.isConnected) state.open = e.target.open
    }
  }
  function scan() {
    if (!state.density) return
    const count = scene.section(state.section ? state.offset : null)
    aside.querySelector('[data-layer-count]').textContent =
      count.toLocaleString('en-US') + tr(' 个样本', ' samples')
    if (state.section) {
      const value = state.offset.toFixed(2) + ' fm'
      aside.querySelector('[data-layer-offset]').textContent = value
      aside.querySelector('[data-layer]').setAttribute('aria-valuetext', value)
    }
  }
  aside.oninput = (e) => {
    if (!e.target.matches('[data-layer]')) return
    state.offset = Number(e.target.value)
    scan()
  }
  function draw() {
    const active = document.activeElement?.dataset.at
    model = composition(state.z, state.mass, state.q)
    state.mass = model.mass
    state.q = model.q
    if (!model.profile) state.density = false
    if (!model.neutrons) {
      state.split = false
      if (state.highlight === 0) state.highlight = -1
    }
    if (!model.shells[state.shell - 1]) state.shell = model.shells.length
    if (!model.orbitals.some((o) => o.n === state.shell && o.label === state.active)) {
      state.active = model.orbitals.filter((o) => o.n === state.shell).at(-1)?.label
    }
    scene.setData(model)
    renderOverlay()
    renderPanel()
    scan()
    if (active)
      (
        aside.querySelector('[data-at="' + active + '"]') || surface.querySelector('[data-at="' + active + '"]')
      )?.focus({ preventScroll: true })
    updateHash?.()
  }
  function choose(num, a, charge = 0) {
    Object.assign(state, {
      z: num,
      q: charge,
      mass: a,
      highlight: -1,
      shell: null,
      active: null,
      density: false,
      split: false,
      beforeDensity: null,
    })
    scene.reset()
    draw()
  }
  aside.onchange = (e) => {
    if (e.target.tagName === 'SELECT') choose(+e.target.value)
  }
  function onClick(e) {
    const ring = e.target.closest('[data-shell]')
    if (ring) {
      state.shell = +ring.dataset.shell
      draw()
      return
    }
    const key = e.target.closest('button[data-at]')?.dataset.at
    if (!key) return
    if (key === 'prev' || key === 'next') return choose(state.z + (key === 'prev' ? -1 : 1))
    if (key === 'reset') return scene.reset()
    if (key === 'return') return choose(...state.beforeDensity)
    if (key === 'wheel') state.wheel = !state.wheel
    else if (key === 'density') state.density = !state.density
    else if (key === 'turn') state.turn = !state.turn
    else if (key === 'section') {
      state.section = !state.section
      if (state.section) {
        state.turn = false
        scene.reset()
      }
    } else if (key === 'centre') state.offset = 0
    else if (key === 'split') state.split = !state.split
    else if (key.startsWith('type')) return focusKind(+key.slice(4))
    else if (key.startsWith('rho')) {
      const [sym, m] = key.slice(3).match(/[A-Za-z]+|\d+/g)
      if (!state.beforeDensity) state.beforeDensity = [state.z, state.mass, state.q]
      Object.assign(state, {
        z: elements.find((e) => e.symbol === sym).z,
        mass: +m,
        density: true,
        highlight: -1,
        q: 0,
        split: false,
        shell: null,
      })
      scene.reset()
    } else if (key[0] === 'a') state.mass = +key.slice(1)
    else if (key[0] === 'q') {
      state.q = +key.slice(1)
      state.shell = null
    } else if (key[0] === 'n') state.shell = +key.slice(1)
    else state.active = key
    draw()
  }
  surface.onclick = aside.onclick = onClick
  draw()
  return {
    frame(...args) {
      if (!state.wheel) scene.frame(...args)
    },
    dispose() {
      scene.dispose()
      surface.remove()
      aside.remove()
    },
  }
}
