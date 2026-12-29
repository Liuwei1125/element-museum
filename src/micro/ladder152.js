import { eV, tint, format, THz, mixLight, stageAt, why } from './emission152.js'

export function ladder({ panel, s, cfg, t, get, pinned }) {
  const { data, key } = cfg
  const at = (sel) => panel.querySelector(sel)
  const chart = at('.sp-pair'),
    wave = at('.sp-wave'),
    marks = panel.querySelectorAll('[data-event]')
  const drawMix = () => {
    const a = pinned(),
      b = data[s.line]
    const one = a?.data[a.line]
    const ok = !!one && !one.band && !b.band && one.nm < 780 && b.nm < 780
    at('.sp-mix').hidden = !ok
    at('.sp-compare').hidden = !one
    if (!one) return
    at('.sp-compare span').textContent = a.symbol + ' · ' + format(one, s.zoom) + ' nm'
    const d = b.energy - one.energy
    at('.sp-compare b').textContent = (d >= 0 ? '+' : '') + d.toFixed(one.band || b.band ? 2 : 4) + ' eV'
    if (ok) {
      const value = +get('ratio').value
      at('.sp-mix output').textContent = 100 - value + ' ∶ ' + value
      const ramp = Array.from({ length: 41 }, (_, i) => mixLight(one.nm, b.nm, i / 40)).join(',')
      const tile = at('.sp-mixture')
      tile.style.background = 'linear-gradient(to right,' + ramp + ')'
      tile.style.setProperty('--sample', mixLight(one.nm, b.nm, value / 100))
      tile.style.setProperty('--u', value + '%')
      at('.sp-mix small').textContent = format(one) + ' / ' + format(b) + ' nm'
    }
  }
  get('ratio').oninput = drawMix
  function select() {
    const line = data[s.line],
      band = !!line.band
    const tintColor = tint(line.nm)
    for (const section of [panel, document.querySelector('#micro-world .mw-display')])
      section.style.setProperty('--photon', tintColor)
    at('.sp-read strong').textContent = format(line, s.zoom)
    const heading = band
      ? line.label + ' · ' + t('谱带参考', 'Band marker')
      : cfg.symbol +
        ' I · ' +
        (line.nm >= 780 ? t('近红外 · 伪色', 'NIR · false colour') : t('原子线', 'Atomic line'))
    at('.sp-species').textContent = heading
    at('.sp-energy').textContent = (band ? '≈ ' : '') + line.energy.toFixed(band ? 2 : s.zoom ? 5 : 3) + ' eV'
    at('.sp-freq').textContent = THz(line.energy).toFixed(band ? 0 : 2) + ' THz'
    at('.sp-top .sp-term').textContent = line.from || t('较高能态', 'Upper states')
    at('.sp-bottom .sp-term').textContent = line.to || t('较低能态', 'Lower states')
    const term = (x) =>
      x == null ? '' : (line.approximate ? '≈ ' : '') + eV(x).toFixed(s.zoom ? 5 : 3) + ' eV'
    at('.sp-top small').textContent = term(line.upper)
    at('.sp-bottom small').textContent = term(line.lower)
    chart.classList.toggle('is-band', band)
    at('.sp-detail').textContent = band
      ? t(
          '标记为文献带位置，光子能量按标记波长近似。',
          'Literature band marker. Approximate photon energy only.',
        )
      : (line.approximate ? '≈ ' : '') + line.upper.toFixed(2) + ' → ' + line.lower.toFixed(2) + ' cm⁻¹'
    at('.sp-source').href = line.url || cfg.url
    at('.sp-source').textContent =
      (band
        ? t('分子带资料', 'Band reference')
        : key === 'he'
          ? 'NIST ASD · Ritz'
          : 'NIST · ' + cfg.symbol + ' I') + ' ↗'
    at('.sp-why').textContent = t(...why[key])
    chart.style.setProperty('--extent', (line.energy / 3.35) * 100 + '%')
    at('.sp-extra').textContent = band
      ? t(
          '带内有许多相邻的振转跃迁。宽度用于区分谱带和原子线，发光物种依赖样品和火焰条件。',
          'Each band contains many transitions. Widths are illustrative. Emitting species depend on the sample and flame.',
        )
      : key === 'h'
        ? t(
            '氢的巴耳末组使用近似能级，不分辨精细结构。示例取 nd → 2p 分支。',
            'Hydrogen uses approximate Balmer levels without fine structure. An nd → 2p example is shown.',
          )
        : t(
            '谱项描述整个原子。亮点示意价层分布，不能据此定位电子。',
            'Terms describe atomic states. Dots illustrate valence distributions, not individual electron locations.',
          )
    const branches = data.filter((l) => l.aki && l.upper === line.upper)
    const box = at('.sp-branch')
    box.hidden = branches.length < 2
    if (!box.hidden) {
      const total = branches.reduce((k, l) => k + l.aki * l.energy, 0)
      box.innerHTML =
        '<summary>' +
        t('共上能级 · 三条分支', 'Three branches from one level') +
        '</summary><p>' +
        t(
          '在光学薄、同一上态布居的近似下，仅将三条线的辐射功率 A × hν 归一。',
          'Optically thin source, common upper population. Relative power A × hν normalized across these three branches.',
        ) +
        '</p>' +
        branches
          .map(
            (l) =>
              '<div class="mw-split"><small>' +
              format(l) +
              ' nm</small><b>' +
              ((100 * l.aki * l.energy) / total).toFixed(1) +
              '%</b></div>',
          )
          .join('')
    }
    panel.querySelectorAll('[data-line]').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === s.line))
      b.textContent =
        (data[i].label ? data[i].label + ' ' : '') + format(data[i], s.zoom || key === 'li' || key === 'na')
    })
    drawMix()
  }
  let last = -1
  function draw(q, allowed) {
    const i = stageAt(q)
    if (last !== i || s.off || !allowed || chart.dataset.allowed !== String(allowed)) {
      chart.dataset.allowed = allowed
      chart.dataset.stage = i
      chart.dataset.level = s.off ? 'off' : allowed && i === 1 ? 'upper' : 'lower'
      marks.forEach((b, n) => b.setAttribute('aria-pressed', String(!s.off && i === n)))
      last = s.off ? -1 : i
    }
    const showing = allowed && !s.off && q >= 0.55 && q < 0.84
    wave.style.opacity = showing ? '1' : '0'
    if (showing) {
      const l = data[s.line]
      const k = (q - 0.55) / 0.29,
        pos = k * 128
      let d = ''
      for (let x = 0; x <= 140; x += 1.5) {
        const y = 21 + 14 * Math.sin(6.283 * (x / (l.nm * 0.047) - q * 6)) * Math.exp(-(((x - pos) / 32) ** 2))
        d += (x ? 'L' : 'M') + x + ',' + y.toFixed(2)
      }
      wave.setAttribute('d', d)
    }
  }
  return { draw, select, drawMix }
}
