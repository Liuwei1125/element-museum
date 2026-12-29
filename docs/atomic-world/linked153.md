# 15.3 · 晶体从哪里开始生长？ / Where does a crystal begin?

[冰 Ih 与水分子](ice153.md) · [直拉硅与四面体](silicon153.md) · [镓匙与 α 镓](gallium153.md) · [双语图版和短片](../../press/linked153/README.md)

从网站首页进入 **晶体生长与相变**，也可以打开 **微观世界 → 实验联动**，选择 Si、Ga 或 N。N 的原实验是液氮玫瑰。选择 H₂O 时，观察对象是独立的纯水样品。保留原 24 项，本次新增 3 项，共 27 / 119。三种模式和多种温度设置共用这些展项。

## 三次值得停下来的观察

1. **纯水薄层**　进入 `#micro/reaction/7`。点“无晶种”，等曲线越过熔点。轻点左侧样品池，观察晶种周围生长的冰枝和一小段向上的温度曲线。用“三晶种”看生长区域相遇，再转动“六元环”观察起伏。切换到液氮玫瑰后，左侧显示花朵的冷却与脆裂，右侧仍是纯水参照。下方可独立播放馆藏的 5.75 秒无声花朵实拍。外部液氮、组织内的水和纯水样品有各自的环境，不能共用温度或结晶量。
2. **直拉硅单晶**　进入 `#micro/reaction/14`。观察晶肩变宽、晶棒拉升和固液界面。点一颗液相中的硅原子，慢放到它进入晶格。切换到“四面体”看四个最近邻，再回到“追踪”看固态振动。这里已有明确取向的籽晶，跳过均匀成核。升温视图表现局部界面后退，未重建真实炉内的加热、对流、热场与拉速。
3. **镓的熔化与凝固**　进入 `#micro/reaction/31`。选中匙面附近微观视图中的原子。先看特别近的原子对，再看液态近邻交换与轨迹。选择降温后，独立的镓样品池接替原匙。移动晶种位置会改变固相最先出现的区域。槽内金属凝固后不会自行长回匙形。

**定温看热运动** 固定读数和固相比例，为同一粒子编号计算一段独立的教学轨迹。拖动细条可回看，主时钟保持不变。开始主时间轴播放或改变热浴会退出观察。两套轨迹可在同一状态下采用不同的具体位置。教学运动放大了振幅，时间经过压缩。室温量级下改变几度，单靠温度引起的振幅差本来就很小。固体与液体最容易观察的区别是粒子是否长期停留在同一格点附近。三种模型都有局部结构和近距离约束，均未拟合绝对扩散系数。

## 热量如何驱动相变

滑杆设置热浴温度 Tᵦ，整段历史会根据该边界条件重算。下方青线是样品温度，金色虚线是固相质量分数。温度范围随所选热浴和初温变化，分数的纵轴固定为 0 到 1。拖动的横轴是教学进度。每克样品在近常压下以熔点处的固体焓为零，固相比例为 f，简化比焓为

```text
h = (1 − f)L + [f cₛ + (1 − f)cₗ](T − Tₘ)
Δq = h − h₀
```

固相与液相比热取熔点附近常数。热浴不等于样品。单相段按牛顿换热关系逐渐接近热浴。以积分热导 x 代替真实秒数，温差满足 (T − Tᵦ) = (T₀ − Tᵦ) exp(−x/c)。x 随教学进度的 1.46 次方推进，方便看清最初一段。相变平台上 T = Tₘ，热量仍能穿过界面，等温段的固相变化满足 df/dx = (Tₘ − Tᵦ)/L。热浴设在熔点时没有足够的持续温差推动相变。改变温度后，给定观察窗口内可以只完成一部分过程。

| 参照物 | Tₘ / °C | cₛ / J g⁻¹ K⁻¹ | cₗ / J g⁻¹ K⁻¹ | L / J g⁻¹ |
| --- | ---: | ---: | ---: | ---: |
| H₂O | 约 0 | 2.10 | 4.22 | 333.4 |
| Si | 约 1414 | 1.041 | 0.968 | 1788 |
| Ga | 29.7646 | 0.375 | 0.408 | 80.24 |

- 水的熔化焓取 [Harvey, NIST · Properties of Ice and Supercooled Water](https://www.nist.gov/publications/properties-ice-and-supercooled-water)。热容采用近 0 °C 的舍入值，仅作教学近似。[IAPWS · Ice Ih](https://iapws.org/technical-guidance/release/Ice-2009)
- 镓的定点见 [NIST SRM 1751](https://www.nist.gov/publications/standard-reference-material-1751-gallium-melting-point-standard)。硅的熔点取 [RSC](https://periodic-table.rsc.org/element/14/silicon)。[NIST 镓热化学](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7440553&Mask=2)与[硅热化学](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7440213&Mask=2)列出两相 Shomate 系数。以两段数据的衔接温度 302.92 K 与 1685 K 计算热容和两相焓差，换算为质量比值。计算焓差时要恢复各相的参考焓。硅用表格衔接点附近的近似热性参数，温标仍以约 1414 °C 为熔点。超过表列区间时不外推多项式。
- 页面显示的“凝固放热”或“熔化吸热”对应发生相变部分的潜热。外界净换热还包括显热。成核后快速回温时，释放的潜热主要留在样品内部，两项读数可以不同。

## 为什么结冰反而升温

纯水和镓的冷却演示允许过冷。无晶种时，模型在整个教学窗口内抑制成核。默认晶种在预设进度引入。手动放入时，若已处于过冷阶段且剩余窗口足够，就从此刻开始。否则重设到一段可观察的预设时间。一个晶种与三个晶种只改变空间分布，本版没有用晶种数预测整体散热。

若过冷量为 ΔT，在快速回温期间忽略向外散热，达到熔点仅需约 f = cₗ ΔT/L 的液体凝固。以默认纯水程序为例，成核前约 −4.32 °C，回到约 0 °C 时固相仅占约 5.5%。剩下的液体还要继续散热才能冻结。热量守恒决定回温量，进度轴留出 5.6% 表示快速阶段，与真实持续时间无固定对应关系。[过冷水滴的两阶段冻结](https://doi.org/10.1038/s41598-024-53730-9) · [冰枝的生长方向](https://www.cambridge.org/core/journals/journal-of-glaciology/article/rapid-production-of-single-crystals-of-ice/3E57F9DDD1837584441ABE2DAE5D2AA7)

“成核的门槛”小图单独讨论固定过冷度下的经典球形均匀成核。令 r* = 2γ/|Δgᵥ|，x = r/r*，归一化形成自由能为 ΔG/ΔG* = 3x² − 2x³。小于临界半径的晶胚倾向缩小，超过临界半径后继续长大更有利。真实成核有涨落、表面和杂质等因素。外加晶种提供现成界面，图中的半径不控制实际成核时刻。[Illinois · Solidification, Chapter 7](https://solidification.mechanical.illinois.edu/Book/pdf/Chap7-7page.pdf#page=3) · [镓相图与成核的研究](https://doi.org/10.1038/s41467-020-16372-9)

## 对应关系与复核

- [热学模型](../../src/micro/thermal153.js)按事件联系剧场。硅的局部固相分数对应拉晶进度，镓匙按变形、坠落和汇聚分段映射。玫瑰用教学进度并列展示。熔化后再降温用独立液滴。原剧场镜头并不包含新增样品池，返回后再进入可找回设置。
- [样品池光学](../../src/micro/cell153.js)按枝干和侧枝、台阶及填隙的先后排序，使用面积分位数驱动画面。二维投影面积和微观视窗中的有序位置数都是质量分数的视觉类比。没有做三维体积或密度反演。同一视窗的多个晶种共享一种晶格取向，未求解晶界和多晶竞争。
- [热学复核](../../tests/thermal153.mjs) · [浏览器操作](../../tests/crystal-browser.mjs) · [冰](../../tests/ice153.mjs) · [硅](../../tests/silicon153.mjs) · [镓](../../tests/gallium153.mjs)

## English guide

Choose **Lab link** and open N, Si or Ga. In the water cell, press **No seed**, then tap the supercooled liquid. A little ice forms rapidly, releasing enough latent heat to bring the sample back towards its melting point. Further heat removal solidifies the rest. Compare one and three growth sites. The rose in nitrogen is a separate demonstration. Its archive film runs on an independent clock. The water readout cannot measure the temperature or ice content of petal tissue.

In silicon, follow a mobile atom into the growing lattice. Check tetrahedral coordination and the magnified vibration of a captured site. In gallium, compare the short neighbours in the solid with local rearrangement in the melt. Switching to cooling presents a separate sample. Use **Hold and track** for a fresh motion sample at constant temperature and solid fraction. The main thermal clock stays fixed.

Each bath setting recomputes an entire run. The teal curve shows temperature and the dashed amber curve shows solid mass fraction. A unit-mass enthalpy balance with constant heat capacities, Newton cooling, adiabatic recalescence and an equilibrium plateau drives the event order. A fixed growth schedule and the absence of spontaneous nucleation in the unseeded control are teaching assumptions. The images represent a local window. The model supplies no measured rate, grain structure, molecular dynamics trajectory, furnace simulation or temperature calibration of a filmed experiment.
