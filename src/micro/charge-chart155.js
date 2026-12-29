// Signed currents share a fixed scale across settings. Insert one-sided
// limits at switching edges, even when the sample period misses the edge.
export function scope155(sample, s, other, switches) {
  const times = Array.from({ length: 251 }, (_, i) => i / 250)
  for (const u of switches) times.push(u - 1e-8, u)
  times.sort((a, b) => a - b)
  const y = (n) => 50 - 44 * n
  const series = (settings) => times.map((t) => sample({ ...settings, t }))
  const path = (data, field) =>
    data.map((f, i) => (i ? 'L' : 'M') + (f.t * 1000).toFixed(2) + ',' + y(f[field]).toFixed(2)).join('')
  const samples = series(s),
    primary = path(samples, 'current')
  const old = s.pin ? '<path class="ec-old" d="' + path(series(s.pin), 'current') + '"/>' : ''
  return {
    y: (n) => y(n) + '%',
    svg:
      '<svg aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none">' +
      '<defs><linearGradient id="ec-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#60ead8" stop-opacity=".26"/><stop offset="1" stop-color="#44b1ee" stop-opacity=".06"/></linearGradient></defs>' +
      '<path d="M0 50H1000" stroke="#b6e3fe66"/>' +
      switches
        .map((x) => '<path d="M' + x * 1000 + ' 0v100" stroke="#a1cdeb44" stroke-dasharray="3 3"/>')
        .join('') +
      '<path fill="url(#ec-fill)" d="' +
      primary +
      'L1000 50H0Z"/><path class="mc-temp" d="' +
      primary +
      '"/><path class="mc-solid" stroke-dasharray="6 4" d="' +
      path(samples, other) +
      '"/>' +
      old +
      '</svg>',
  }
}

export function guide155(id, f, t) {
  if (id === 49) {
    if (!f.field)
      return [
        t('无净漂移', 'No drift'),
        t(
          '盯住一颗电子。它仍在不断改变方向，但群体的平均位移为零，薄膜没有电热输入。',
          'Follow one electron. It keeps changing direction while the group has zero mean displacement. No electrical power enters the film.',
        ),
      ]
    if (f.stage === 'drift')
      return [
        t('逆着电场漂移', 'Against the field'),
        t(
          '负电荷受力与电场反向。散射不断打乱运动方向，平均漂移逐渐建立。',
          'The field pushes negative charge the other way. Scattering randomises motion as the mean drift builds.',
        ),
      ]
    if (f.clear > 0.52)
      return [
        t('雾滴变小', 'Droplets shrink'),
        t(
          '薄膜升温后，水滴蒸发。锁定曲线再反接电源，电流翻转，发热和除雾进度保持不变。',
          'Heating evaporates droplets. Pin the curve and reverse the bias. The current flips while heating and clearing stay the same.',
        ),
      ]
    return [
      t('漂移与发热', 'Drift and heat'),
      t(
        '从轨迹切到群体。散射把能量传给晶格。固定电压时，提高散射率会减小电流，薄膜升温也变慢。',
        'Compare a path with the ensemble. Scattering transfers energy to the lattice. More scattering at fixed voltage reduces current and slows heating.',
      ),
    ]
  }
  if (id === 34) {
    if (!f.intensity || f.stage === 'dark')
      return [
        t('暗态基线', 'Dark baseline'),
        t(
          '遮光后仍可能有暗电流。把偏压调到零，再打开光源，看光生载流子能否出现。',
          'A biased sensor can carry a small dark current. Set the bias to zero and illuminate it. Can light still generate carriers?',
        ),
      ]
    if (f.mode === 'hole' && f.occupancy.active)
      return [
        t('空位如何移动', 'How a hole moves'),
        t(
          '一个价电子填入相邻空位，原来的位置就空了。空穴向电子补位的反方向移动。',
          'A neighbouring valence electron fills a vacancy and leaves a new one behind. The hole moves opposite to the filling electron.',
        ),
      ]
    if (!f.field)
      return [
        t('有光，无偏压', 'Light without bias'),
        t(
          '吸光仍能产生电子和空穴。这里假设对称接触且无内建场，平均漂移电流为零。',
          'Light still creates pairs. Symmetric contacts and no built-in field give zero drift current in this model.',
        ),
      ]
    if (f.stage === 'generate')
      return [
        t('一对载流子诞生', 'A pair is born'),
        t(
          '吸收足够能量的光子，电子进入可导电的状态，留下一个空穴。上下两层表示能量差。',
          'An absorbed photon can promote an electron, leaving a hole. Vertical separation represents energy.',
        ),
      ]
    if (f.t >= 0.6)
      return [
        t('载流子逐渐减少', 'Carriers fade'),
        t(
          '光减弱后，产生速率下降。复合使过剩载流子逐渐消失，电流滞后回落到暗态。',
          'Generation slows as light fades. Recombination removes excess carriers, so current returns gradually towards the dark level.',
        ),
      ]
    return [
      t('相反漂移，同向电流', 'Opposite drift, currents add'),
      t(
        '电子带负电，空穴等效带正电。它们向相反方向漂移，对常规电流的贡献却同向。试试反接偏压。',
        'Electrons and holes have opposite charge signs. They drift apart but contribute current in the same direction. Try reversing the bias.',
      ),
    ]
  }
  if (!f.bias || f.stage === 'ready')
    return [
      t('两极尚未带净电荷', 'Uncharged plates'),
      t(
        '引线中的自由电子仍在随机运动。施加正向电压后，电子只在外电路重新分布。',
        'Free electrons still move randomly in the leads. A forward supply redistributes them through the external circuit.',
      ),
    ]
  if (f.stage === 'charge')
    return [
      t('电场逐渐建立', 'Field building up'),
      t(
        '电源从左极抽走电子，在右极补入电子。介质中的电场增强，两端电压越接近电源，充电电流越小。',
        'The source removes electrons from the left and adds them on the right. The field grows as the charging current falls.',
      ),
    ]
  if (f.stage === 'hold')
    return [
      t('电流停，电场留', 'Field without current'),
      t(
        '断开开关后，理想绝缘层阻止漏电。极板保持异号电荷，能量储存在电场中。',
        'The open circuit and ideal insulation preserve opposite plate charges. Energy remains in the field.',
      ),
    ]
  return [
    t('外电路电流反向', 'Lead current reverses'),
    t(
      '放电时引线电流换向，氧化层中的电场减弱但不反向。增大负载电阻，峰值电流更小，放电更慢。',
      'During discharge the lead current reverses. The oxide field weakens without flipping. Higher load resistance lowers the peak and prolongs discharge.',
    ),
  ]
}
