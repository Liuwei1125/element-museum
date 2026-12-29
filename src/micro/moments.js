// One phase t=0..1 for the model. The caption changes at 'start'. The
// bookmark lands at 'at' inside that interval. No physical reaction clock.
export const linked = [12, 19, 82, 51, 83]
export const extended = [1, 26, 39, 44, 48, 53, 79]
export const lightLabs = {
  2: 'he',
  3: 'li',
  5: 'b',
  10: 'mix',
  11: 'na',
  20: 'ca',
  29: 'cu',
  37: 'rb',
  55: 'cs',
}
export const luminous = Object.keys(lightLabs).map(Number)
export const crystals = [14, 31, 7]
export const transport = [35, 46]
export const charge = [49, 34, 73]
export const induction = [60, 13]
export const thermal = [52, 75]
export const choices = [
  ...linked,
  119,
  47,
  50,
  ...extended,
  ...luminous,
  ...crystals,
  ...transport,
  ...charge,
  ...thermal,
  ...induction,
]
export const symbols = {
  60: 'Nd',
  13: 'Al',
  52: 'Te',
  75: 'Re',
  49: 'In',
  34: 'Se',
  73: 'Ta',
  35: 'Br',
  46: 'Pd',
  14: 'Si',
  31: 'Ga',
  7: 'N',
  2: 'He',
  3: 'Li',
  5: 'B',
  10: 'Ne',
  11: 'Na',
  20: 'Ca',
  29: 'Cu',
  37: 'Rb',
  55: 'Cs',
  12: 'Mg',
  19: 'K',
  82: 'Pb',
  51: 'Sb',
  83: 'Bi',
  119: 'Fe/Cu',
  1: 'H',
  26: 'Fe',
  39: 'Y',
  44: 'Ru',
  48: 'Cd',
  53: 'I',
  79: 'Au',
  47: 'Ag',
  50: 'Sn',
}
export const titles = {
  60: ['涡流制动', 'Eddy brake'],
  13: ['汤姆孙跳环', 'Jumping ring'],
  52: ['温差发电', 'Generator'],
  75: ['钨铼热电偶', 'Thermocouple'],
  49: ['透明电热膜', 'Heated film'],
  34: ['硒光电导', 'Photoconductor'],
  73: ['钽电容', 'Capacitor'],
  35: ['溴蒸气扩散', 'Bromine diffusion'],
  46: ['钯吸氢', 'Hydrogen in Pd'],
  14: ['熔池中的单晶', 'Crystal pulling'],
  31: ['消失的镓匙', 'Gallium spoon'],
  7: ['液氮里的玫瑰', 'Rose in nitrogen'],
  2: ['氦的光谱指纹', 'Helium discharge'],
  3: ['锂盐的绯红焰', 'Lithium flame'],
  5: ['硼的翠绿焰光', 'Boron flame'],
  10: ['霓虹等离子球', 'Mixed-gas globe'],
  11: ['水面上的金焰', 'Sodium flare'],
  20: ['钙盐的砖红焰', 'Calcium flame'],
  29: ['铜的蓝绿火焰', 'Copper flame'],
  37: ['铷的紫端双线', 'Rubidium pair'],
  55: ['铯的天蓝双线', 'Caesium pair'],
  1: ['氢气球爆燃', 'Hydrogen balloon'],
  26: ['铁丝绒的星火', 'Burning steel wool'],
  39: ['超导磁悬浮', 'Flux pinning'],
  44: ['钌催化化学波', 'Chemical waves'],
  48: ['量子点彩虹', 'Quantum dots'],
  53: ['碘的紫色旅程', 'Iodine vapour'],
  79: ['金溶胶变色', 'Colloidal gold'],
  12: ['镁带燃烧', 'Burning magnesium'],
  19: ['钾遇水', 'Potassium on water'],
  82: ['黄金雨', 'Golden rain'],
  51: ['硫化锑', 'Antimony sulfide'],
  83: ['铋晶出液', 'Bismuth terraces'],
  119: ['铁片析铜', 'Copper on iron'],
  47: ['银树', 'Silver tree'],
  50: ['锡晶', 'Tin crystals'],
}
export function gallery(id, tr) {
  return (
    '<div class="mx-gallery" role="group" aria-label="' +
    tr(choices.length + ' 组宏微联动实验', choices.length + ' linked experiments') +
    '">' +
    choices
      .map(
        (z) =>
          '<button data-link-id="' +
          z +
          '" aria-label="' +
          tr(...titles[z]) +
          '" title="' +
          tr(...titles[z]) +
          '" aria-pressed="' +
          (z === id) +
          '">' +
          symbols[z] +
          '</button>',
      )
      .join('') +
    '</div>'
  )
}
export function bindGallery(panel, id, show) {
  for (const b of panel.querySelectorAll('[data-link-id]'))
    b.onclick = () => {
      const next = Number(b.dataset.linkId)
      if (next !== id) show('reaction', { id: next })
    }
}
export function moments(id, hit = 0.12) {
  const rows = {
    12: [
      [
        0,
        0.027,
        '预热',
        'Heat',
        '氧分子靠近镁表面。只有部分位置达到起燃条件，先看金属与周围气体的分界。',
        'Molecular oxygen approaches the ribbon. Locate the interface before the hot zone develops.',
      ],
      [
        0.06104,
        0.065,
        '起燃',
        'Ignite',
        '亮区从局部开始。氧化释放能量，温度升高，镁蒸气也会参与反应。',
        'Light first appears locally. Oxidation releases heat, and magnesium vapour can also react.',
      ],
      [
        0.17,
        0.354,
        '白热',
        'Glare',
        '看一组净收支。两个镁原子共失去四个电子，氧的氧化数从 0 降为 −2。强白光包含热辐射及原子、分子的发射。',
        'Two Mg atoms lose four electrons in total. Oxygen goes from 0 to −2. Thermal radiation, atomic lines and molecular emission contribute to the glare.',
      ],
      [
        0.51,
        0.659,
        '成烟',
        'Fume',
        '微小固体颗粒随热气流上升并散射光。拉近晶格，检查 Mg²⁺ 与 O²⁻ 如何交替排列。',
        'Solid particles carried by hot gas scatter light. Zoom in to inspect alternating magnesium and oxide ions.',
      ],
      [
        0.762,
        0.924,
        '余灰',
        'Ash',
        '白光逐渐减弱，氧仍留在固体里。画面选取主要产物 MgO，不能推定整份灰样纯净。',
        'Light fades while oxygen remains in the solid. The model follows the major product MgO. The residue may contain other material.',
      ],
    ],
    19: [
      [
        0,
        hit * 0.54,
        '临水',
        'Approach',
        '还没有接触。对照金属中可移动的电子与水分子中的 O–H 键。',
        'Before contact, distinguish the mobile electrons of the metal from the O–H bonds of water.',
      ],
      [
        hit,
        hit + (0.3 - hit) * 0.65,
        '触水',
        'Contact',
        '钾失去电子成为 K⁺，水接受电子。切换到电子收支，看两份电荷如何配平。',
        'Potassium is oxidized to K⁺ and water is reduced. Inspect the paired half-reactions and balance the charge.',
      ],
      [
        0.3,
        0.399,
        '放氢',
        'Gas',
        '追踪来自两个水分子的氢。净反应生成 H₂ 与两个 OH⁻，溶液呈碱性。许多反应事件可以同时发生。',
        'Follow two H nuclei from water. The net products include H₂ and two OH⁻. Many such exchanges can overlap at the interface.',
      ],
      [
        0.443,
        0.451,
        '爆闪',
        'Flash',
        '模型在这里突出闪光与飞溅。两电子的收支解释了放氢，无法单独判定突发冲击的成因。',
        'The model highlights glare and spray here. The two-electron balance accounts for hydrogen evolution. It cannot identify the sole cause of an impulse.',
      ],
      [
        0.512,
        0.735,
        '回落',
        'Fallout',
        '水滴受重力回落，K⁺ 与 OH⁻ 仍在水中。氢气可能继续与空气中的氧反应，图中只追踪一组界面产物。',
        'Droplets fall. K⁺ and OH⁻ remain in solution. Hydrogen may also burn in air. The scene follows one interfacial balance.',
      ],
    ],
    82: [
      [
        0,
        0.056,
        '冷却',
        'Cool',
        '降温使溶解度下降，体系可能进入过饱和状态。成核有能垒，降温并不保证立刻出现晶片。',
        'Cooling can leave a supersaturated solution as solubility falls. A nucleation barrier can delay crystal formation.',
      ],
      [
        0.115,
        0.149,
        '晶核',
        'Seed',
        '选取一个能继续长大的晶核。溶液中铅与碘的净结合比例为 1 ∶ 2。',
        'Follow a nucleus that survives and grows. The net lead to iodide ratio in the solid is one to two.',
      ],
      [
        0.17,
        0.252,
        '铺展',
        'Grow',
        '片层沿晶面展开。切换到层间视图观察碘、铅、碘的层状排列。',
        'Inspect the layered arrangement of iodide, lead and iodide while the crystal expands across its face.',
      ],
      [
        0.313,
        0.449,
        '翻转',
        'Turn',
        '晶片在流动中转向，反射条件改变，闪光忽明忽暗。晶片由碘化铅组成。',
        'Platelets of lead iodide turn in the moving liquid. Reflections sweep across their broad faces.',
      ],
      [
        0.735,
        0.856,
        '沉降',
        'Settle',
        '晶片在重力、浮力和阻力共同作用下沉降。不同尺寸与取向的晶片不必同步抵达底部。',
        'Gravity, buoyancy and drag shape the descent. Platelets of different sizes and orientations can settle at different rates.',
      ],
    ],
    51: [
      [
        0,
        0.022,
        '分隔',
        'Before',
        '先找出两股液体相遇的位置。此视图从混合尺度观察，不对溶液物种和酸度作额外假设。',
        'Locate where the liquids meet. We follow mixing without assuming a particular dissolved species or acidity.',
      ],
      [
        0.061,
        0.137,
        '初生',
        'Onset',
        '混合区首先出现橙色细粒。颜色与光的吸收、散射以及视线穿过的厚度有关。',
        'Fine orange particles emerge in the mixing zone. Absorption, scattering and optical thickness affect the colour.',
      ],
      [
        0.197,
        0.287,
        '团聚',
        'Cluster',
        '碰撞可能让一些细粒聚成较大的疏松絮团，仍有分散颗粒随液体运动。',
        'Some particles aggregate on contact. Others remain dispersed and move with the liquid.',
      ],
      [
        0.36,
        0.403,
        '悬浮',
        'Suspend',
        '追踪一团，看它受局部液流影响。橙色云团是液体中的固体颗粒。',
        'Track one floc as local flow redirects it. The orange plume contains suspended solids.',
      ],
      [
        0.47,
        0.553,
        '沉积',
        'Settle',
        '部分团块逐渐抵达底部，仍有细小颗粒悬浮在上层。',
        'Some aggregates accumulate below while finer particles remain suspended above.',
      ],
      [
        0.668,
        0.802,
        '余粒',
        'Tail',
        '观察管壁与沉积层附近的剩余小颗粒。这里无法从颜色反推出粒径或纯度。',
        'Observe suspended particles near the walls and sediment. Colour alone cannot establish size or purity.',
      ],
    ],
    83: [
      [
        0,
        0.039,
        '熔池',
        'Melt',
        '夹持之前，铋晶已在冷却的熔体中形成。观察边缘与凹陷中心的高度差。',
        'The crystal has already grown in a cooling melt. Compare the raised edges with the recessed centre.',
      ],
      [
        0.058,
        0.233,
        '提起',
        'Lift',
        '棱边优先生长可以留下层层凹阶。右侧放大局部台阶，模拟熔体流回液面。',
        'Preferential growth at edges can leave recessed terraces. The model enlarges the steps as melt drains away.',
      ],
      [
        0.352,
        0.506,
        '露面',
        'Expose',
        '新露出的热表面接触空气。台阶是晶体本身的形貌，彩色来自表层的光学效应。',
        'The hot surface meets air. The steps belong to the crystal. Optical effects near its surface produce the colours.',
      ],
      [
        0.576,
        0.704,
        '成膜',
        'Film',
        '部分光从薄膜上表面反射，部分进入膜内再返回。两束光叠加时，不同波长增强或减弱。',
        'Light reflecting at the top of the oxide overlaps light returning from below. Interference favours different wavelengths.',
      ],
      [
        0.814,
        0.892,
        '转面',
        'Tilt',
        '固定形貌，改变入射角或示例膜厚。对照两条光路和反射色，单张照片不能给出唯一的膜厚。',
        'Hold the steps fixed. Change incidence or the example film thickness. A single colour does not determine a unique thickness.',
      ],
    ],
  }
  return rows[id].map(([start, at, cn, en, zh, text]) => ({ start, at, title: [cn, en], body: [zh, text] }))
}
export const entry = { 12: 0.354, 19: 0.451, 82: 0.449, 51: 0.403, 83: 0.892 }
export const momentIndex = (rows, t) =>
  Math.max(
    0,
    rows.findLastIndex((r) => t >= r.start),
  )
export const windows = {
  12: [0.048, 0.101, 1 / 12],
  19: [0.424, 0.529, 1 / 8],
  82: [0.114, 0.314, 0.25],
  51: [0.105, 0.39, 1 / 3],
  83: [0.486, 0.963, 0.5],
}
export const slowNames = {
  12: ['慢看起燃', 'Slow ignition'],
  19: ['慢看爆闪', 'Slow flash'],
  82: ['慢看长大', 'Slow growth'],
  51: ['慢看团聚', 'Slow clustering'],
  83: ['慢看成膜', 'Slow film'],
}
export const focusNames = {
  12: [
    ['全景', 'Overview'],
    ['电子收支', 'Charge'],
    ['氧的去向', 'Oxygen'],
  ],
  19: [
    ['全景', 'Overview'],
    ['电子收支', 'Charge'],
    ['追踪氢', 'Hydrogen'],
  ],
  82: [
    ['晶片全景', 'Platelets'],
    ['层间展开', 'Layers'],
    ['追踪一片', 'Track one'],
  ],
  51: [
    ['全景', 'Overview'],
    ['混合区', 'Mixing'],
    ['追踪一团', 'Track one'],
  ],
  83: [
    ['晶阶', 'Steps'],
    ['薄膜光路', 'Light paths'],
    ['晶格', 'Lattice'],
  ],
}
export const balance = {
  12: [
    ['2Mg → 2Mg²⁺ + 4e⁻', 'O₂ + 4e⁻ → 2O²⁻'],
    '2Mg + O₂ → 2MgO',
    4,
    [
      [12, 2],
      [8, 0],
    ],
  ],
  19: [
    ['2K → 2K⁺ + 2e⁻', '2H₂O + 2e⁻ → H₂ + 2OH⁻'],
    '2K + 2H₂O → 2K⁺ + 2OH⁻ + H₂',
    2,
    [
      [19, 1],
      [1, 0],
    ],
  ],
  82: [
    [],
    'Pb²⁺ + 2I⁻ → PbI₂ (s)',
    0,
    [
      [82, 2],
      [53, -1],
    ],
  ],
  51: [
    [],
    'Sb₂S₃ (s)',
    0,
    [
      [51, 0],
      [16, 0],
    ],
  ],
  83: [
    [],
    'Bi (s)  ·  Bi₂O₃',
    0,
    [
      [83, 0],
      [8, 0],
    ],
  ],
}
