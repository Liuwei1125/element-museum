// Each stop is a live camera path over an existing museum specimen or experiment.
// For a demonstration, the last pair is a normalised time range. For a
// specimen it is the range of the material's own interactive control.
export function programs(tr) {
  function take(id, title, hint, lens, action, extra = {}) {
    const [rx, ry, arc, from, to] = lens
    const [a, b] = action
    return { id: Math.abs(id), lab: id < 0, title, hint, rx, ry, arc, from, to, a, b, ...extra }
  }
  return [
    {
      id: 'prism',
      title: tr('晶体之光', 'Crystal light'),
      tint: '#cab7ff',
      pale: '#6244a2',
      stops: [
        take(
          83,
          tr('铋的阶梯', 'Bismuth steps'),
          tr(
            '盯住一条内凹的棱。表面氧化膜的厚度在变，同一条棱上便有不同的颜色亮起来。',
            'Follow one recessed edge. As the oxide film changes thickness, different colours brighten on that same step.',
          ),
          [0.14, 0.38, 0.29, 0.95, 1.14],
          [0.06, 0.92],
          { light: -8 },
        ),
        take(
          -83,
          tr('离开熔体', 'Out of the melt'),
          tr(
            '棱边比中心长得快，晶体留下了空心的台阶。这里把生长、提起与显色压缩在同一段演示里。',
            'The edges grow faster than the centre, leaving hollow steps. Growth, lifting and colour formation are condensed here.',
          ),
          [0.01, -0.02, 0.12, 1.13, 1.68],
          [0.16, 0.98],
          { low: -0.12, lift: 0.17 },
        ),
        take(
          16,
          tr('硫的薄棱', 'Edges of sulphur'),
          tr(
            '从晶簇顶端往下看。背后的光先透过薄棱，厚实的中心仍是一片浓黄。',
            'Start at the tips. Backlight comes through the thin edges while the thicker centres hold a deeper yellow.',
          ),
          [0.13, -0.41, 0.31, 0.96, 1.12],
          [0.02, 0.98],
          { light: 38 },
        ),
        take(
          6,
          tr('金刚石的火彩', 'Fire in diamond'),
          tr(
            '寻找一闪而过的彩色切面。模型放大了色散，让白光分开的瞬间更容易看清。',
            'Look for brief flashes of colour between facets. Dispersion is exaggerated here to make the split in white light easier to see.',
          ),
          [0.08, 0.02, 0.49, 0.95, 1.08],
          [0.03, 0.73],
        ),
        take(
          -82,
          tr('金色的雨', 'A golden rain'),
          tr(
            '溶液冷却，薄薄的碘化铅晶片翻转着下落。金色的闪光来自晶面反光。这里放大了晶片，也加快了冷却过程。',
            'As the solution cools, thin lead iodide crystals tumble and reflect light. The flakes are enlarged and cooling is sped up.',
          ),
          [0.03, 0, 0.04, 1.53, 2.16],
          [0.18, 0.92],
          { lift: -0.12 },
        ),
      ],
    },
    {
      id: 'metal',
      title: tr('金属生长', 'Metal growth'),
      tint: '#f5ba92',
      pale: '#904721',
      stops: [
        take(
          -119,
          tr('铁片上的铜', 'Copper on iron'),
          tr(
            '沿着浸没线往下看。铁进入溶液，铜离子得到电子，在铁片上形成红褐色的铜。沉积过程已加速。',
            'Watch below the waterline. As iron enters the solution, copper ions gain electrons and form reddish metal. Deposition is sped up.',
          ),
          [0, -0.02, 0.08, 1.1, 1.75],
          [0.06, 0.89],
          { lift: -0.09 },
        ),
        take(
          29,
          tr('自然铜的分叉', 'Branches of copper'),
          tr(
            '从粗壮的主枝追到最细的分叉。移动的亮斑描出铜表面细小的起伏。',
            'Trace a thick stem into its finest forks. Moving glints pick out tiny ridges in the surface of native copper.',
          ),
          [0.06, 0.04, 0.4, 1.01, 1.34],
          [0, 0.08],
          { light: -21 },
        ),
        take(
          -47,
          tr('银树发芽', 'A silver tree'),
          tr(
            '银从溶液中的银离子而来。留意铜丝上细枝的末端，也看看水中逐渐显出的蓝色。生长过程已加速。',
            'Silver ions in solution form metal on the copper wire. Follow the tips and the gradual blue tint in the water. Growth is sped up.',
          ),
          [0, 0, 0.09, 1.36, 2.85],
          [0.08, 0.96],
          { lift: 0.17 },
        ),
        take(
          47,
          tr('自然银的羽片', 'Feathery silver'),
          tr(
            '刚才的银沉积在铜丝上。现在转到自然银标本，比较两种银枝的粗细和分叉角度。',
            'The last branches grew on wire. Compare the thickness and angles of those branches with this specimen of native silver.',
          ),
          [0.08, 0.02, 0.32, 0.99, 1.25],
          [0, 0.09],
        ),
        take(
          -50,
          tr('锡晶的梳齿', 'Combs of tin'),
          tr(
            '锌表面析出金属锡。细看针状主干的两侧，找一排方向相近的小齿。生长过程已加速。',
            'Metallic tin appears on zinc. Follow the small teeth lining both sides of the long spines. Growth is sped up.',
          ),
          [-0.05, 0.01, 0.17, 1.31, 2.68],
          [0.12, 0.96],
          { lift: 0.15 },
        ),
      ],
    },
    {
      id: 'liquid',
      title: tr('流动的边界', 'Liquid edges'),
      tint: '#a2dadf',
      pale: '#216d76',
      stops: [
        take(
          80,
          tr('汞珠的镜面', 'Mercury mirrors'),
          tr(
            '看灯带的倒影。两滴汞靠近时，原来分开的两段反光会在液面上连起来。',
            'Follow the reflections of the strip lights. Two separate highlights join as the mercury droplets merge.',
          ),
          [0.12, -0.03, 0.18, 0.93, 1.1],
          [0.03, 1],
          { light: 11 },
        ),
        take(
          31,
          tr('镓的褶边', 'Folds of gallium'),
          tr(
            '观察两片凝固的褶边。升温时它们渐渐融进液面，留下更连贯的反光。这里略去了表面氧化皮。',
            'Two solid folds sink into the liquid as gallium warms. Look for a smoother reflection. The oxide skin is omitted.',
          ),
          [0.09, -0.1, 0.26, 0.98, 1.42],
          [0.04, 1],
          { low: -0.04, lift: -0.32 },
        ),
        take(
          -31,
          tr('消失的勺子', 'The vanishing spoon'),
          tr(
            '勺头的轮廓先变软，随后液滴落下。留意底部几颗金属小滴靠近时的形状。',
            'The bowl of the spoon loses its shape. Watch the metal droplets fall and approach each other at the bottom.',
          ),
          [0.02, 0.02, 0.1, 0.94, 1.36],
          [0.01, 0.96],
          { low: 0.11, lift: -0.32 },
        ),
        take(
          35,
          tr('溴的弯月面', 'A bromine meniscus'),
          tr(
            '密封管内，上层是红棕色蒸气，下层是颜色更深的液溴。看两层交界处贴着玻璃的小弧线。',
            'Red-brown vapour sits above darker liquid bromine in the sealed ampoule. Trace the curve where the liquid meets glass.',
          ),
          [0.03, 0.04, 0.22, 0.91, 1.11],
          [0, 0.96],
        ),
        take(
          -51,
          tr('橙色悬云', 'A cloud of orange'),
          tr(
            '悬浮的硫化锑微粒随液体卷动。看云团边缘的细丝如何散开，形态为示意。',
            'Fine antimony sulfide particles swirl through the liquid. Watch strands peel away at the edges of this illustrative cloud.',
          ),
          [0, 0.02, 0.06, 1.31, 1.91],
          [0.02, 0.86],
          { lift: -0.29 },
        ),
      ],
    },
    {
      id: 'glow',
      title: tr('玻璃里的光', 'Light in glass'),
      tint: '#ffafbd',
      pale: '#9b4051',
      stops: [
        take(
          2,
          tr('桃色的螺旋', 'A peach spiral'),
          tr(
            '顺着螺旋走一圈。无色的氦气在放电时显出暖桃色，管壁边缘还留着展灯的冷光。',
            'Follow one turn of the spiral. A discharge gives colourless helium a warm peach glow. The glass catches cooler light.',
          ),
          [0, -0.07, 0.32, 0.9, 1.02],
          [0, 0],
        ),
        take(
          10,
          tr('氖的笔画', 'Written in neon'),
          tr(
            '顺着橙红色的笔画找到两端。放电渐暗时，透明的玻璃弯管显露出来。',
            'Follow the orange-red strokes to their ends. As the discharge fades, the bends of the glass tube come into view.',
          ),
          [0, 0.02, 0.28, 0.94, 1],
          [0, 1],
        ),
        take(
          18,
          tr('蓝紫双环', 'Violet rings'),
          tr(
            '内外两支弯管里都是低压氩气。比较环上蓝紫色的光和两端的金属封接处。',
            'Both bent tubes contain low-pressure argon. Compare their violet glow with the metal seals at each end.',
          ),
          [0.04, -0.01, 0.3, 0.93, 1.02],
          [0, 0],
        ),
        take(
          -10,
          tr('游走的光丝', 'Wandering filaments'),
          tr(
            '球里装的是稀有气体的混合物。寻找几条靠近玻璃表面时聚到一起的光丝。',
            'The globe contains a mix of noble gases. Look for filaments that converge near the surface of the glass.',
          ),
          [0, 0, 0.13, 1.01, 1.15],
          [0.04, 0.9],
        ),
        take(
          -74,
          tr('钨丝升温', 'A tungsten filament'),
          tr(
            '通电后，钨丝由暗红转向黄白。这里发光的是炽热的金属丝。',
            'The filament shifts from deep red towards yellow-white. This time the light comes from hot metal.',
          ),
          [0, 0.07, 0.11, 1.02, 1.26],
          [0.035, 0.76],
        ),
      ],
    },
  ]
}
