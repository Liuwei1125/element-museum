import { inductionFrame, landmarks157 } from './induction157-model.js'
export const read157 = (x, n = 2) =>
  Math.abs(x) < 1e-10
    ? '0'
    : Math.abs(x) < 0.5 * 10 ** -n
      ? x < 0
        ? '−ε'
        : '+ε'
      : (x > 0 ? '+' : '') + x.toFixed(n)
export function chart157(id, s) {
  const times = landmarks157(id, s)
  const count = id === 60 && s.split ? 2000 : 500
  const sample = (p) =>
    Array.from({ length: count + 1 }, (_, i) => inductionFrame(id, { ...p, t: i / count }, false))
  const set = sample(s),
    old = s.pin && sample(s.pin)
  const points = old ? set.concat(old) : set
  const curve = (field, min) => {
    const scale = Math.max(min, ...points.map((x) => Math.abs(x[field])))
    return (x) => 50 - (44 * x[field]) / scale
  }
  const a = curve('current', 0.001),
    b = curve('force', 0.001),
    c = curve('flux', 1e-9),
    d = curve('emf', 1e-9)
  const path = (fn, data = set) =>
    data.map((x, i) => (i ? 'L' : 'M') + (i * 1000) / count + ',' + fn(x).toFixed(2)).join('')
  const markers = (id === 60 ? [times[2]] : [0.05, 0.17, 0.29, 0.41, 0.53])
    .map((u) => '<path d="M' + u * 1000 + ' 0v100" stroke="#86bfee88" stroke-dasharray="3 4"/>')
    .join('')
  const svg = (inner) =>
    '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50H1000" stroke="#95afc586"/>' +
    markers +
    inner +
    '</svg>'
  const timeline = svg(
    '<path class="im-area" d="' +
      path(b) +
      'L1000 50H0Z"/><path class="mc-temp" d="' +
      path(a) +
      '"/><path class="mc-solid" d="' +
      path(b) +
      '" stroke-dasharray="6 3"/>' +
      (old ? '<path class="ec-old" d="' + path(a, old) + '"/>' : ''),
  )
  const scope = svg('<path class="im-flux" d="' + path(c) + '"/><path class="im-emf" d="' + path(d) + '"/>')
  return { times, a, b, c, d, timeline, scope }
}
export function lesson157(f, nd, t) {
  if (nd) {
    if (f.motion === 'hold')
      return [
        t('有磁通，为什么没电流？', 'Flux without current'),
        t(
          '磁铁相对铜管静止，穿过各截面的磁通都不随时间变化。电子仍有随机运动，平均环向漂移为零。',
          'The magnet is stationary. Flux through each loop is constant. Random motion continues with zero mean drift.',
        ),
      ]
    if (f.split)
      return [
        t('纵缝切断完整环流', 'A slit interrupts the loop'),
        t(
          '磁通变化仍产生感应电动势。模型只计完整环流，故制动力为零。真实开缝管仍可能产生较弱的局部涡流。',
          'Changing flux still induces emf. Here the complete loop is broken. A real slit tube can still support weaker local eddies.',
        ),
      ]
    if (f.stage === 'ready')
      return [
        t('先看两个落点', 'Watch both catches'),
        t(
          '左管绝缘，右管导电。选择一个截面，看磁铁穿过它时，环流如何反向。',
          'Compare the insulating and copper tubes. Pick one section and watch its current reverse as the magnet passes.',
        ),
      ]
    if (f.stage === 'stop')
      return [
        t('运动停止，磁通不再变', 'The flux stops changing'),
        t(
          '感应电流消失。制动过程中，铜管电阻把机械能转化为热。上拉时能量来自外力做功。',
          'Currents vanish at rest in this model. Resistance converts mechanical work into heat. A lift requires external work.',
        ),
      ]
    if (!f.current)
      return [
        t('这里归零，邻环仍在制动', 'Zero here, drag elsewhere'),
        t(
          '磁心正对所选截面，磁通瞬时达到极值。这一环的电流为零，附近各环的磁力仍叠加。',
          'Flux is at an extremum. This section carries no current, but forces from neighbouring loops still add.',
        ),
      ]
    if (f.motion === 'lift')
      return [
        t('向上拉，制动力向下', 'Drag now points down'),
        t(
          '比较同一位置。运动反向使磁通变化率和环流反号，合磁力仍阻碍运动。上拉轨迹由外力控制。',
          'At the same height, reversing the motion reverses the emf and current. Drag opposes the externally driven lift.',
        ),
      ]
    return [
      f.polarity * f.emf < 0
        ? t('接近 · 排斥', 'Approach · Repulsion')
        : t('远离 · 吸引', 'Retreat · Attraction'),
      t(
        '下方环流排斥磁铁，上方环流吸引磁铁，两者都向上制动。电子净漂移和约定电流方向相反。',
        'Loops below repel the falling magnet. Loops above attract it. Both slow the fall. Electrons drift against conventional current.',
      ),
    ]
  }
  if (f.split)
    return [
      t('环上有缺口', 'The ring is split'),
      t(
        '即使有感应电动势，电子也无法持续绕环一周。模型中没有整环电流，铝环留在底座。',
        'Even with an induced emf, electrons cannot circulate through the gap. The ring stays on its seat.',
      ),
    ]
  if (!f.amplitude || f.stage === 'ready')
    return [
      t('等待磁通变化', 'Waiting for a drive'),
      t(
        '闭环相当于一个短接的次级线圈。调高励磁电流，观察最初两个周波。',
        'The closed ring acts as a shorted secondary. Increase the drive and inspect the first two cycles.',
      ),
    ]
  if (f.on && f.force < -1e-8)
    return [
      t('磁力短暂向下', 'A moment of attraction'),
      t(
        '自感让环流滞后于电动势。一段时间内，线圈与铝环电流同向，磁力转向下。速度取决于此前累积的冲量。',
        'Self-inductance delays the current. The two currents briefly agree and the force points down. Velocity reflects the impulse accumulated so far.',
      ),
    ]
  if (f.on)
    return [
      t('看径向磁场与环流', 'Radial field × ring current'),
      t(
        '环流与径向磁场共同决定竖直磁力。环流滞后使两个周波的平均磁力向上。能否起跳还要看重力。',
        'Ring current in the radial field produces vertical force. Inductive lag gives a positive mean over the pulse. Lift-off also depends on weight.',
      ),
    ]
  if (!f.apex)
    return [
      t('留在底座', 'Below lift-off'),
      t(
        '磁力没有克服重力。试着降低电阻或增加励磁电流。',
        'The force did not overcome weight. Try less resistance or a larger drive.',
      ),
    ]
  if (f.stage === 'stop')
    return [
      t('回到底座', 'Back on the seat'),
      t(
        '对比不同电阻下的最高点。电阻同时改变环流大小和相位，影响起跳冲量。',
        'Compare peak heights. Resistance changes both amplitude and phase of the induced current.',
      ),
    ]
  return [
    Math.abs(f.v) < 1e-7
      ? t('最高点 · 速度为零', 'Apex · zero speed')
      : f.v > 0
        ? t('断电后仍上升', 'Coasting upwards')
        : t('重力使环落回', 'Gravity brings it back'),
    t(
      '励磁已关，线圈磁力归零。残余环流按 L/R 衰减。环在重力下运动，最高点仍有向下的加速度。',
      'The drive field is off. Residual current decays with time constant L/R. Gravity accelerates the ring downwards even at the apex.',
    ),
  ]
}
