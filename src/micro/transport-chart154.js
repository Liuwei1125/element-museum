import { bromineHistory } from './bromine154-model.js'
import { palladiumFrame } from './palladium154-model.js'

// Both series use one linear axis. Give a flat initial gradient a tighter,
// symmetric domain so its statistical fluctuations remain visible.
export function series154(s, br) {
  const data = br
    ? bromineHistory(s)
    : Array.from({ length: 121 }, (_, i) => palladiumFrame({ ...s, t: i / 120 }))
  const a = br ? 'net' : 'absorbed'
  const b = br ? 'expectedNet' : 'adsorbed'
  const samples = data.flatMap((f) => [f[a], f[b]])
  const edge = Math.max(30, 10 * Math.ceil(Math.max(...samples.map(Math.abs)) / 10) + 10)
  const min = br ? (s.left <= 0.5 ? -edge : Math.min(-20, Math.floor(Math.min(...samples) / 10) * 10 - 10)) : 0
  const max = br
    ? s.left >= 0.5
      ? edge
      : Math.max(20, Math.ceil(Math.max(...samples) / 10) * 10 + 10)
    : data[0].total
  const y = (v) => 64 - (58 * (v - min)) / (max - min)
  const path = (key) =>
    data.map((f, i) => (i ? 'L' : 'M') + (1000 * f.t).toFixed(1) + ',' + y(f[key]).toFixed(2)).join('')
  const baseline = y(0)
  return {
    a,
    b,
    y: (v) => Math.min(98, Math.max(2, (y(v) * 100) / 70)) + '%',
    svg:
      '<svg viewBox="0 0 1000 70" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mt-area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#61e5da" stop-opacity=".23"/><stop offset="1" stop-color="#61e5da" stop-opacity=".01"/></linearGradient></defs>' +
      '<path d="M0 ' +
      baseline +
      'H1000" stroke="#93c4d066" vector-effect="non-scaling-stroke"/><path fill="url(#mt-area)" d="' +
      path(a) +
      ' L1000 ' +
      baseline +
      ' H0Z"/><path class="mc-temp" d="' +
      path(a) +
      '"/><path class="mc-solid" stroke-dasharray="6 4" d="' +
      path(b) +
      '"/></svg>',
  }
}

// Histogram of *positions*, distinct from the time plot below the stage.
// Accessible bin probe is driven by a native slider, mouse hover or touch.
export function profile154(root, br, t) {
  const n = br ? 20 : 4
  const input = root.querySelector('input')
  const output = root.querySelector('output')
  let current
  const cols = Array.from({ length: n }, (_, i) => {
    const el = document.createElement('i')
    el.innerHTML = '<b></b>' + (br ? '<em></em>' : '<small></small>')
    root.querySelector('.mt-bars').append(el)
    return el
  })
  function read() {
    const k = Number(input.value)
    const label = br
      ? 5 * k + '–' + (5 * k + 5) + '% · ' + current.profile[k] + ' / ' + current.expected[k].toFixed(1)
      : t('第 ' + (k + 1) + ' 层', 'Layer ' + (k + 1)) + ' · ' + current.profile[k] + ' H'
    output.textContent = label
    input.setAttribute('aria-valuetext', label)
    cols.forEach((e, i) => e.classList.toggle('mt-active', i === k))
  }
  input.oninput = read
  input.onpointermove = (e) => {
    if (e.pointerType === 'mouse' && !e.buttons) {
      input.value = Math.min(n - 1, Math.max(0, Math.floor((n * e.offsetX) / input.clientWidth)))
      read()
    }
  }
  return (f) => {
    current = f
    const max = br ? Math.max(56, ...f.profile) : Math.max(10, ...f.profile)
    cols.forEach((e, i) => {
      e.firstChild.style.height = (98 * f.profile[i]) / max + '%'
      if (br) e.lastChild.style.bottom = (98 * f.expected[i]) / max + '%'
      else e.lastChild.textContent = f.profile[i]
    })
    read()
  }
}

export function chapter154(br, f, t) {
  if (br) {
    if (f.t === 0)
      return [
        t('隔板两侧', 'Before mixing'),
        t(
          '改变初始分布，再打开隔板。跟踪一颗分子，猜它下一步往哪走。',
          'Set the initial split, then open the gate. Pick a molecule. Which way will it go next?',
        ),
      ]
    if (f.initialLeft === f.total / 2)
      return [
        t('同浓度，仍有交换', 'Equal densities, ongoing exchange'),
        t(
          '两边起初一样浓。按来源着色可见两群持续互穿。平均净输运为零，单次计数仍有涨落。',
          'Both halves start equally dense. Colour by origin to see exchange. The expected net transfer is zero, but each run fluctuates.',
        ),
      ]
    const right = f.initialLeft > f.total / 2
    if (f.tau < 0.018)
      return [
        t('打开隔板', 'Opening the gate'),
        t(
          '每一步都没有方向偏好。浓的一侧靠近中面分子更多，最初越过中面的机会总数也更多。',
          'Steps are unbiased. More molecules are near the plane on the dense side, so more can cross from there.',
        ),
      ]
    if (f.tau < 0.26)
      return [
        right
          ? t('平均净输运向右', 'Mean transfer to the right')
          : t('平均净输运向左', 'Mean transfer to the left'),
        t(
          '追踪一颗分子，看它折返。对所有分子，把向右次数减去向左次数，正好等于右半池增加的分子数。',
          'Follow one molecule as it doubles back. Rightward crossings minus leftward crossings exactly equals the gain in the right half.',
        ),
      ]
    return [
      t('颜色趋匀，运动仍在继续', 'The colour evens out'),
      t(
        '浓度梯度变小，平均通量随之减弱。晚一些的短时间里，净计数甚至可能反向。累计值保留了早期的迁移。',
        'As the gradient fades, mean flux falls. A short sample can even reverse. The cumulative count still records earlier transfer.',
      ),
    ]
  }
  return {
    gas: [
      t('双原子氢分子', 'Hydrogen molecules'),
      t(
        '冰蓝色的氢分子成对接近钯。改变供氢比例，可以比较一次循环中有多少氢进入薄膜。',
        'Ice-blue H₂ approaches palladium. Vary the supply to see how many H atoms enter the film in one cycle.',
      ),
    ],
    adsorb: [
      t('解离吸附', 'Dissociative adsorption'),
      t(
        '一个 H₂ 在表面解离成两个 H。琥珀色标出吸附在表面的氢，钯原子仍留在晶格里。',
        'One H₂ splits into two H atoms on the metal. Amber marks surface hydrogen. Pd atoms remain in their lattice.',
      ),
    ],
    absorb: [
      t('间隙扩散', 'Interstitial diffusion'),
      t(
        '氢从表面进入钯内部，在间隙间跳迁。选择配位视图，观察一个八面体间隙周围的六个钯原子。',
        'H moves below the surface and hops between interstitial sites. Choose Sites to inspect the six Pd neighbours around an octahedral site.',
      ),
    ],
    loaded: [
      t('晶格膨胀，悬臂弯曲', 'Expansion bends the beam'),
      t(
        '钯层吸氢后膨胀，基底限制了伸长，悬臂因此弯曲。反射光斑将微小的角度变化放大。',
        'Hydrogen expands the Pd layer. Its backing constrains that expansion, bending the beam. A reflected spot makes the tilt easier to see.',
      ),
    ],
    release: [
      t('氢返回表面', 'Return to the surface'),
      t(
        '外界供氢降低，晶格内部的氢逐步迁回表面，薄膜的膨胀减弱。观察光斑如何回移。',
        'As the surrounding hydrogen supply falls, H diffuses back towards the surface. The film contracts and the reflected spot returns.',
      ),
    ],
    desorb: [
      t('重组脱附', 'Recombinative desorption'),
      t(
        '两个表面氢原子重组成 H₂ 离开。比较开始与结束的氢原子总数，再检查悬臂是否复位。',
        'Pairs of surface H atoms leave as H₂. Compare the atom count at the start and finish, then check the relaxed beam.',
      ),
    ],
  }[f.stage]
}
