# 15.2 · 从碰撞到发光 / A single emission event

先在氦的 587.56 nm 附近停住。选择上下态对照，沿时间轴慢慢向前拖，比较两团采样点哪一个更亮。在向低能态变化的瞬间，光波标志才开始向外传播。接着切到氢 Hβ，再选 Hα。相同视角下，红线对应的相邻波峰间距更大。最后切到群体，比较许多发光事件与其中一次的区别。

## 怎样读图

- **激发**　一个事件从所选跃迁的下态开始。放电图中 e⁻ 表示入射的自由电子。它传给发光体系一部分能量后可以继续运动。火焰图以热碰撞代表能量输入，实际火焰还可能存在化学激发等途径。对于 H 的巴耳末线，下态已是激发态。这个循环没有计算原子从基态到此下态的制备过程。
- **两个态**　亮度切换显示当前示例所处的态。上下叠放的两个视野分别展示同一体系的两个端点。二者的间距、大小和亮度没有能量或绝对概率刻度。蓝色与暖色便于辨认，云的颜色没有实测含义。可旋转视角，对照三维取样。点的位置按固定种子采样，单个点不能读作某个电子。
- **发射**　从上态跃迁到下态的示意事件只给出一个光波包标志。波包内波峰相邻间距按当前空气波长比例绘制，视角与透视会影响投影。曲线表达波的空间周期，没有指示光子走弯路，也没有计算真实脉宽或偏振。旋转到侧面时相邻波峰会在投影里靠近。超出本展可见窗口的波包用辅助色标记。
- **群体**　既能突出一次事件，也能把它放在许多不同步的发射事件中看。背景辉光、粒子数、暖色热流与冷色放电纹理是美术示意。不能靠它们反推密度、温度或谱线强度。各处入射粒子和辐射标志的尺度均被放大。单个事件按教学相位在 0.24 受激，在 0.55 发射。时长不代表寿命或碰撞频率。

## 氢和多电子原子的区别

氢的巴耳末组用一个非相对论例子展示允许的电偶极分支。取 `nd → 2p`，两态的磁量子数都取零。只在该层次比较角向分布和径向节点。每个展出的精细结构分量不一定正好对应这个示例。波长和能级标签的依据见[选线说明](atlas152.md)。

固定原子核，r 以玻尔半径为单位，令 ρ = 2r/n。径向概率按下式归一化后采样。

```text
P(r) ∝ exp(−ρ) ρ^(2ℓ+2) [ L_(n−ℓ−1)^(2ℓ+1)(ρ) ]²
```

使用 4096 个中点区间构造累积分布，截止半径为 9n²。对 μ = cos θ 用勒让德多项式的平方做拒绝采样，方位角均匀分布。每个态按自己的 91.8% 径向分位缩放到视窗。图中亮度受深度、光晕和透明混合影响。[Princeton · Hydrogen atom](https://rosenreview.cbe.princeton.edu/sites/g/files/toruqf6461/files/documents/pchem2.pdf#page=18) · [NIST · Selection rules](https://physics.nist.gov/Pubs/AtSpec/node17.html)

其他原子仅用组态中一个相关轨道的 s、p、d 角向轮廓，配上示意径向包络。没有用氢原子径向波函数替代多电子体系。图形不解析自旋、精细结构、总角动量耦合或定向布居。铜 510.554 nm 的两个组态有多处占据变化，因此用整体球形光团区分两态，详细组态见能级标签。分子带按多个中心示意分子轮廓。中心间距仅供辨认，未求解分子轨道或振转结构。[分子带依据](bands152.md)

## Verification

The selected lower state can already be excited. One cycle illustrates excitation followed by one downward emission. The free projectile in a discharge is distinct from the bound state that changes. Photon spacing follows the wavelength ratio in model coordinates. The entire packet denotes one emission, with the oscillation exaggerated for visibility.

Run `node tests/radiance152.mjs` to verify five hydrogen radial means and angular moments, phase boundaries, dark-state suppression, reference profiles and reversible geometry in all three views. Browser checks complement these geometry tests because shader compilation and display colour depend on the renderer.
