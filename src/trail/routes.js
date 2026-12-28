// Stops use the catalogue number for specimens and the x-prefixed theatre
// key for experiments. Keep the order independent of the active language.
export function routes(tr) {
  return [
    {
      id: 'metals',
      title: tr('从铁片到银树', 'From iron to a silver tree'),
      intro: tr(
        '跟着铜走。它先在铁片上出现，下一次却让银长了出来。',
        'Follow copper as it coats iron, then gives silver a place to grow.',
      ),
      stops: [
        {
          id: '26',
          hint: tr(
            '施加磁场，看看铁屑在哪两处聚得最密。',
            'Switch on the field. Where do the iron filings cluster most densely?',
          ),
        },
        {
          id: 'x119',
          hint: tr(
            '看浸没线下的红褐色颗粒。反应后，轻点铜层前往铜标本。',
            'Find the reddish grains below the liquid line. After the reaction, tap the coating to visit copper.',
          ),
        },
        {
          id: '29',
          hint: tr(
            '沿自然铜的主枝找到最细的分叉，记住它的形状。',
            'Trace a branch of native copper to its finest fork. Remember its shape.',
          ),
        },
        {
          id: 'x47',
          hint: tr(
            '看铜丝上长出的银枝。反应后，轻点银枝前往银标本。',
            'Watch silver branch out on copper wire. After the reaction, tap a branch to visit silver.',
          ),
        },
        {
          id: '47',
          hint: tr(
            '转动自然银，把蕨叶状的分枝和刚才的银树比一比。',
            'Turn the native silver. Compare its fern-like branches with the silver tree.',
          ),
        },
      ],
      question: tr('铜丝上的银来自哪里？', 'Where did the silver on the wire come from?'),
      options: [
        tr('铜丝内部', 'Inside the wire'),
        tr('溶液中的银离子', 'Silver ions in solution'),
        tr('空气中的银粉', 'Silver dust in the air'),
      ],
      answer: 1,
      why: tr(
        '铜失去电子进入溶液，银离子得到电子，在铜丝上形成金属银。',
        'Copper loses electrons and enters the solution. Silver ions gain those electrons and form solid silver on the wire.',
      ),
    },
    {
      id: 'glow',
      title: tr('玻璃管里的光', 'Light inside the glass'),
      intro: tr(
        '看三种气体如何发光，再看看混合气体里的光丝。',
        'Compare three glowing gases, then follow the filaments in a gas mixture.',
      ),
      stops: [
        {
          id: '2',
          hint: tr('顺着螺旋找一圈暖桃色的氦光。', 'Follow one turn of the peach-coloured helium glow.'),
        },
        {
          id: '10',
          hint: tr(
            '沿着 Ne 的笔画看橙红光，再关闭放电，观察管壁。',
            'Trace the orange-red Ne. Switch off the discharge and inspect the glass.',
          ),
        },
        {
          id: '18',
          hint: tr(
            '看看两圈氩气弯管。蓝紫色和刚才的氖光差多少？',
            'Compare the blue-violet argon rings with the neon glow.',
          ),
        },
        {
          id: 'x10',
          hint: tr(
            '球里装的是混合气体。追踪一条光丝，看它往哪里汇聚。',
            'The globe contains a gas mixture. Follow a filament as the strands converge.',
          ),
        },
      ],
      question: tr('纯氖灯管的橙红光来自哪里？', 'What produces the orange-red light in the pure neon tube?'),
      options: [
        tr('发热的电极', 'Hot electrodes'),
        tr('染色的玻璃', 'Tinted glass'),
        tr('放电激发的氖原子', 'Neon atoms excited by the discharge'),
      ],
      answer: 2,
      why: tr(
        '氖原子受激后回到较低能级时会发光。这里最显眼的是橙红色。',
        'Excited neon atoms emit light as they return to lower energy levels. Orange and red stand out in this tube.',
      ),
    },
    {
      id: 'crystals',
      title: tr('晶体里的颜色', 'Colour in crystals'),
      intro: tr(
        '从薄棱、切面到薄膜，找出颜色随光线变化的地方。',
        'Look for colour at a thin edge, inside a cut gem and on a surface film.',
      ),
      stops: [
        {
          id: '16',
          hint: tr(
            '打开逆光，比较硫晶体的尖端和厚实的中心。',
            'Backlight the sulphur. Compare the pointed tips with the thick centres.',
          ),
        },
        {
          id: '6',
          hint: tr(
            '缓慢转动金刚石，再放大色散，找切面间的彩色闪光。',
            'Turn the diamond slowly. Increase dispersion to spot flashes of colour between facets.',
          ),
        },
        {
          id: '83',
          hint: tr(
            '先找到内凹的阶梯，再改变膜厚，盯住同一条棱。',
            'Find a hollow step in the bismuth. Watch one edge as you change the film thickness.',
          ),
        },
      ],
      question: tr('铋表面的虹彩主要是怎样形成的？', 'What gives this bismuth its iridescent colours?'),
      options: [
        tr('氧化薄膜中的光发生干涉', 'Light interferes in the oxide film'),
        tr('晶体受热发光', 'The hot crystal glows'),
        tr('棱边附着彩色染料', 'Dyes coat the edges'),
      ],
      answer: 0,
      why: tr(
        '从薄膜上下两面反射的光互相叠加。膜厚变化时，增强的颜色也随之改变。',
        'Light reflected from both sides of the film overlaps. Its thickness affects which colours are reinforced.',
      ),
    },
    {
      id: 'liquids',
      title: tr('金属何时流动', 'When metals flow'),
      intro: tr(
        '看圆珠、褶边和晶面，找出金属熔化的线索。',
        'Watch beads, ridges and crystal faces for clues that a metal is melting.',
      ),
      stops: [
        {
          id: '80',
          hint: tr(
            '晃动托盘，观察两颗汞珠相遇后，倒影怎样连在一起。',
            'Rock the tray. Watch the reflections join as two mercury beads merge.',
          ),
        },
        {
          id: '31',
          hint: tr(
            '给镓升温，找出固体褶边塌入液面的位置。',
            'Warm the gallium and find where its solid ridges sink into the liquid.',
          ),
        },
        {
          id: 'x31',
          hint: tr(
            '再看一把镓匙，跟着匙面上的一滴金属往下看。',
            'Follow a drop of metal as it falls from the melting gallium spoon.',
          ),
        },
        {
          id: '55',
          hint: tr(
            '把密封安瓿中的铯调到 30 °C，看看金色晶面怎样消失。',
            'Set the sealed caesium ampoule to 30 °C. Watch the golden crystal faces disappear.',
          ),
        },
      ],
      question: tr(
        '常压、20 °C 下，哪种纯金属的平衡状态是液态？',
        'At 20 °C and normal pressure, which pure metal is liquid at equilibrium?',
      ),
      options: [tr('镓', 'Gallium'), tr('汞', 'Mercury'), tr('铯', 'Caesium')],
      answer: 1,
      why: tr(
        '汞的熔点约为 −39 °C。镓和铯的熔点都接近 30 °C，高于 20 °C。',
        'Mercury melts at about −39 °C. Gallium and caesium both melt near 30 °C, above 20 °C.',
      ),
    },
    {
      id: 'superheavy',
      title: tr('看不见的元素，留下的证据', 'Traces of superheavy elements'),
      intro: tr(
        '这些展柜里陈列的是仪器与信号示意。找找科学家能读出什么。',
        'Explore models of instruments and signals. What can researchers learn from each one?',
      ),
      stops: [
        {
          id: '113',
          hint: tr(
            '打开偏转示意，沿两条彩线追踪离子的不同去向。',
            'Show the deflection paths. Trace the two coloured lines to see where the ions go.',
          ),
        },
        {
          id: '112',
          hint: tr(
            '扫描吸附面。金色来自镀层，浅蓝线标出读数位置。',
            'Scan the gold-coated surface. The pale blue line marks where a reading is taken.',
          ),
        },
        {
          id: '118',
          hint: tr(
            '回放信号，留意同一位置发生的先后事件。间隔仅作示意。',
            'Replay the signals. Notice successive events at one spot. The timing is illustrative.',
          ),
        },
      ],
      question: tr(
        '探测器上哪种记录有助于辨认鿫（Og）？',
        'Which detector record helps identify oganesson (Og)?',
      ),
      options: [
        tr('探测器表面的颜色', 'The surface colour'),
        tr('读数线的亮度', 'The brightness of the scan line'),
        tr('同一位置接续出现的衰变信号', 'Successive decay signals at one location'),
      ],
      answer: 2,
      why: tr(
        '同一位置的连续信号有助于追踪衰变链。展柜只示意事件顺序，脉冲高度和间隔都经过简化。',
        'Events at one spot help trace a decay chain. The display shows their order, with simplified pulse heights and timing.',
      ),
    },
  ]
}
