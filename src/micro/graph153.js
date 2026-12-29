import { clamp153, materials153, barrier153 } from './thermal153.js'

const stages = {
  warm: ['固体升温', 'Warming solid'],
  chill: ['液体降温', 'Cooling liquid'],
  super: ['过冷液体', 'Supercooled'],
  flash: ['成核与回温', 'Recalescence'],
  freeze: ['凝固前沿', 'Solidification'],
  melt: ['熔化前沿', 'Melting'],
  solid: ['晶体冷却', 'Cooling crystal'],
  liquid: ['液体升温', 'Warming liquid'],
}
export const stage153 = (f, t) => t(...stages[f.stage])
export function caption153(f, t) {
  const { stage, id } = f
  if (stage === 'super')
    return t(
      '温度已低于熔点，液体仍能维持一段时间。点选样品池，在这里引入晶种。',
      'This liquid is below its melting point. Tap the sample to introduce a seed at this moment.',
    )
  if (stage === 'flash')
    return t(
      '少量液体快速凝固。释放的潜热使样品回温，即使外部仍在降温。',
      'The first crystals release latent heat. The sample warms even as it sits in a cold bath.',
    )
  if (stage === 'warm')
    return t(
      '固体吸热，原子或分子仍在格点附近振动。靠近熔点时，振幅的变化可能很小。',
      'The solid absorbs heat and vibrates about lattice positions. A small temperature change need only change the amplitude slightly.',
    )
  if (stage === 'chill')
    return id === 14
      ? t(
          '熔体散热。籽晶为之后凝固的硅提供既有取向。',
          'The melt loses heat. The seed provides the orientation of the growing solid.',
        )
      : t(
          '液体持续交换近邻。冷却使运动放缓，但达到熔点并不保证立刻结晶。',
          'Liquid neighbours exchange as the sample cools. Reaching the melting point alone cannot guarantee freezing.',
        )
  if (stage === 'liquid')
    return t(
      '熔化完成，继续吸热使液体升温。跟踪一个粒子，看它如何离开原来的近邻。',
      'Melting has finished. Further heat raises the temperature. Follow a particle as it trades neighbours.',
    )
  if (stage === 'solid')
    return t(
      '凝固完成后温度继续降低。原子或分子仍在振动，长程有序得以保留。',
      'Temperature falls after solidification. Vibrations continue within a long-range ordered structure.',
    )
  if (stage === 'melt')
    return id === 31
      ? t(
          '匙缘失去长程有序。热量用于熔化，液态镓仍有短程关联。',
          'The spoon edge loses long-range order. Heat drives melting. Liquid gallium retains short-range correlations.',
        )
      : id === 7
        ? t(
            '冰的长程有序消退。水分子仍保持完整，液态氢键不断重组。',
            'Ice loses long-range order. Water molecules remain intact while hydrogen bonds rearrange.',
          )
        : t(
            '界面向晶体内部退去。熔体中的近邻随时间改变。',
            'The interface retreats into the crystal. Neighbours in the melt change with time.',
          )
  return id === 7
    ? t(
        '热量持续流出，水分子并入起伏的六元环。两相共存时，理想样品的温度维持在熔点。',
        'Heat flows out as water molecules join puckered rings. The ideal two-phase sample stays at its melting point.',
      )
    : id === 14
      ? t(
          '硅在上方籽晶下延续同一取向。放出的潜热需要被带走，界面才能继续推进。',
          'Silicon extends the seed orientation from above. Latent heat must escape for the interface to advance.',
        )
      : t(
          '晶种周围形成有序区域。每个 α 镓原子有一个特别近的邻居和六个稍远的邻居。',
          'Order grows around a seed. Each α-Ga site has one particularly close neighbour and six more distant neighbours.',
        )
}
export function chart153(s, p) {
  const m = materials153[s.id],
    sign = s.process === 'heat' ? 1 : -1
  const lo = Math.min(-sign * m.start, sign * s.drive),
    hi = Math.max(-sign * m.start, sign * s.drive)
  const y = (v) => 5 + ((hi - v) / (hi - lo)) * 60
  const a = [],
    b = []
  for (let i = 0; i <= 600; i++) {
    const f = p.at(i / 600)
    a.push(i + ' ' + y(f.temperature - m.tm).toFixed(2))
    b.push(i + ' ' + (65 - 60 * f.solid).toFixed(2))
  }
  return `<svg viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
   <path d="M0 ${y(0)}H600" stroke="#97adc966" stroke-dasharray="4 4" />
   <path fill="#85ece809" d="M${a.join('L')}V70H0Z" />
   <path class="mc-solid" d="M${b.join('L')}" stroke-dasharray="5 3"/>
   <path class="mc-temp" d="M${a.join('L')}" />
   ${p.onset <= 1 ? '<path d="M' + p.onset * 600 + ' 0v70" stroke="#fce19261"/>' : ''}
   </svg>`
}
export function chapters153(s, p, t) {
  const cool = s.process === 'cool'
  const cut = (v) => Math.round(clamp153(v) * 1000)
  const marks = [[0, t('起点', 'Start')]]
  if (cool && s.id !== 14) {
    if (p.onset <= 1 && p.dip > 0.01) {
      marks.push([cut(p.onset - 0.0006), t('过冷', 'Chill')], [cut(p.onset + 0.036), t('回温', 'Reheat')])
    } else if (!isFinite(p.onset) && p.cross < 1)
      marks.push([cut(p.cross + 0.2 * (1 - p.cross)), t('过冷', 'Chill')])
  } else if (p.onset < 1) marks.push([cut(p.onset + 0.001), cool ? t('籽晶', 'Seed') : t('初熔', 'Onset')])
  if (p.plateau < 1) marks.push([cut(0.48 * p.plateau + 0.52 * Math.min(p.finish, 1)), t('两相', 'Coexist')])
  marks.push([1000, t('终点', 'End')])
  return marks.map(([q, label]) => '<button data-cue="' + q + '">' + label + '</button>').join('')
}
// Reduced work of formation, a fixed ideal undercooling. The apex is at R/R*=1.
export function barrierChart153(q) {
  const y = (x) => 43 - barrier153(x, 1) * 36
  const curve = Array.from({ length: 161 }, (_, i) => i + ' ' + y(i * 0.01).toFixed(2)).join('L')
  return `<svg viewBox="0 0 160 66" aria-hidden="true"><path d="M0 43H160M100 0V66" fill="none" stroke="currentColor" opacity=".3" stroke-dasharray="2 3"/>
    <path d="M${curve}" class="mc-temp"/><circle r="3" fill="currentColor" cx="${q * 100}" cy="${y(q)}"/></svg>`
}
