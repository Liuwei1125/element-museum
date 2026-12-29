import { generatorSample, module156 } from './generator156-model.js'
import { coupleSample, typeC } from './couple156-model.js'

export const signed = (x, n = 2) =>
  Math.abs(x) < 0.5 * 10 ** -n ? (x === 0 ? '0' : x < 0 ? '−ε' : '+ε') : (x > 0 ? '+' : '') + x.toFixed(n)
const path = (fn, n = 200) =>
  Array.from({ length: n + 1 }, (_, i) => (i ? 'L' : 'M') + (i * 1000) / n + ',' + fn(i / n).toFixed(3)).join(
    '',
  )
export function timeline156(s, te) {
  const f = te ? generatorSample : coupleSample
  const span = te ? Math.abs(s.a - s.b) || 140 : Math.max(5, typeC(Math.max(s.a, s.b)))
  const limit = s.pin ? (te ? Math.abs(s.pin.a - s.pin.b) : typeC(Math.max(s.pin.a, s.pin.b))) : 0
  const unit = (te ? module156.alpha : 1) * Math.max(limit, span)
  const y0 = (x) => 50 - 44 * x
  const main = (v) => y0(v.voltage / unit)
  const aux = (v) => y0(te ? v.power / ((unit * unit) / (4 * module156.r)) : v.emfA / unit)
  const data = Array.from({ length: 201 }, (_, i) => f({ ...s, t: i / 200 }))
  const plot = (func) => path((u) => func(data[Math.round(200 * u)]))
  const v = plot(main)
  const pin = s.pin ? '<path class="ec-old" d="' + path((t) => main(f({ ...s.pin, t }))) + '"/>' : ''
  return {
    main,
    aux,
    svg: `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="th-area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#70ffde" stop-opacity=".27"/><stop offset="1" stop-color="#4087ff" stop-opacity=".05"/></linearGradient></defs>
 <path d="M0 50H1000" stroke="#b2d3e980"/>${(te ? [0.05, 0.3, 0.55, 0.7, 0.85] : [0.1, 0.6]).map((x) => '<path stroke="#a4e9ff55" stroke-dasharray="4 3" d="M' + x * 1000 + ' 0v100"/>').join('')}
 <path d="${v}L1000 50H0Z" fill="url(#th-area)"/><path class="mc-temp" d="${v}"/>
 <path class="mc-solid" stroke-dasharray="6 4" d="${plot(aux)}"/>${pin}</svg>`,
  }
}

export function instrumentPlot(te) {
  const y = te ? (x) => (4 * x * 5) / (1 + 5 * x) ** 2 : (x) => typeC(1600 * x) / typeC(1600)
  const line = path((x) => 92 - 80 * y(x))
  return `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="th-spectrum"><stop stop-color="#67ceff"/><stop offset=".53" stop-color="#7cf5d5"/><stop offset="1" stop-color="#ffbe62"/></linearGradient></defs>
 ${te ? '<path d="M200 0V96" stroke="#ffc683" stroke-width="3" stroke-dasharray="5 5"/>' : ''}
 <path fill="url(#th-spectrum)" opacity=".1" d="${line}L1000 92H0Z"/>
 <path class="mc-temp" style="stroke:url(#th-spectrum)" d="${line}"/></svg>`
}

export function guide156(te, f, t) {
  if (!te) {
    if (f.same)
      return [
        t('两条相同的路径', 'Two identical paths'),
        t(
          '两根线的热电势相同，测量回路中相减为零。切回不同合金再看指针。',
          'Both wires contribute equally. Their difference vanishes. Return to the alloy pair and check the needle.',
        ),
      ]
    if (!f.delta)
      return [
        t('两端等温', 'Equal temperatures'),
        t(
          '即使接点很热，只要参考端也同温，回路的净热电势就为零。',
          'Even a hot junction reads zero if the reference is at the same temperature.',
        ),
      ]
    if (f.mode === 'trace')
      return [
        t('有电压，没净电流', 'Voltage without current'),
        t(
          '高阻表按理想开路处理。电子仍有随机运动，热驱动与反向电响应在每条导线内抵消。',
          'At ideal open circuit electrons still move. Electrical and thermal contributions cancel within each wire.',
        ),
      ]
    return [
      t('以参考端为起点', 'Mind the reference'),
      t(
        '每根合金线对温度梯度的响应不同。表读两种合金在 A、B 两个温度之间累积的净电压。试试同一温差的两组温度。',
        'The two alloys respond differently along the gradient. The meter reads their integrated difference. Compare two intervals of equal width.',
      ),
    ]
  }
  if (!f.delta)
    return [
      t('没有温差驱动', 'No thermal drive'),
      t(
        '两端等温时没有净热输运或热电压。电子和空穴仍在随机运动。',
        'At equal temperatures there is no net heat flow or thermovoltage. Electrons and holes still move randomly.',
      ),
    ]
  if (f.open)
    return [
      t('开路 · 有电压，无输出功率', 'Open · Voltage without power'),
      t(
        '热扩散使两端产生电荷分离，电势差逐渐抵消净扩散。此时热仍通过材料传导。',
        'Charge separation builds an opposing electrical response until net charge flow stops. Heat still conducts.',
      ),
    ]
  if (!f.load)
    return [
      t('短路 · 电流最大', 'Short · Largest current'),
      t(
        '端电压为零，负载得到的功率也为零。内部电阻仍有焦耳热。',
        'The terminal voltage and load power vanish. The internal resistance still dissipates heat.',
      ),
    ]
  if (f.mode === 'balance')
    return [
      t('两个方向相反的贡献', 'Two opposing contributions'),
      t(
        '每条腿内，热驱动与电响应反向。负载电阻越大，端电压越接近开路值，净运动越小。',
        'In each leg electrical drift opposes the thermal drive. A larger load resistance raises the voltage magnitude and reduces the net flow.',
      ),
    ]
  if (f.load !== 1)
    return [
      t('找出功率峰值', 'Find peak power'),
      t(
        '固定两端温度。负载电阻太小会损失端电压，太大又会限制电流。把曲线上的圆点拖到峰顶。',
        'At fixed temperatures a small load loses terminal voltage. A large one limits current. Drag the point to the peak.',
      ),
    ]
  return [
    f.delta > 0
      ? t('上热下冷 · 匹配负载', 'A hotter · Matched')
      : t('下热上冷 · 匹配负载', 'B hotter · Matched'),
    t(
      '两条腿里的多数载流子都净移向冷端，所带电荷符号相反。冷热互换时电压和电流反号，功率相同。',
      'Majority carriers in both legs move on average towards the cooler end. Their charges differ. Swapping ends reverses voltage and current at equal power.',
    ),
  ]
}
