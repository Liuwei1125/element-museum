# 15.4 · 分子折返，为什么颜色还会向右移？ / Br₂ in a closed cell

打开 `#micro/reaction/35`。先保持默认的「左浓」和 1.00× 相对扩散系数，选择「追踪」，把时间从 0 拖到 20%，再拖到末尾。第一批中编号 003 的 Br₂ 从左半池出发，到 20% 时已到达约 0.91 L，最终又回到了约 0.07 L。现在看右半池总数。即使这颗分子回到了左侧，右侧仍比初始多出 199 颗。

## 三个适合动手检查的问题

1. **两边到底各穿越了多少次？** 默认第一批到末尾，向右 2,949 次，向左 2,750 次。一个分子可以多次穿越。两数之差恰好等于右侧增加的分子数。一次折返给两列各加一，净值不变。
2. **初始浓度相等时还会交换吗？** 点击「等浓度」，再打开隔板。橙色标记起初位于左半池的分子，蓝色标记起初位于右半池的分子。两种标记逐渐混合，宏观颜色保持均匀。相同条件下换一批分子，实际净计数仍会在零附近涨落。
3. **能让净输运反向吗？** 切换到「右浓」，比较相同教学进度上的平均曲线。最初右侧靠近中面的分子更多，向左穿越的机会总数也更多。单个分子每一步抽取的自由位移依然没有方向偏好。若把相对扩散系数调为两倍，在一半进度处能重现原来的位置和累计读数。最近 5% 的时间窗口所覆盖的扩散步数会随之改变。

中央蓝色平面标记计数位置。隔板打开后，计数平面允许自由穿越。亮点记录最近几个采样间隔的过面事件，暖金和蓝色分别对应正向和反向。左右方向固定在容器坐标上，旋转相机不改变计数。追踪模式下，金色折线连接最近最多 95 段三维位移。较大视窗中的小图显示该分子的轴向位置随教学进度变化，虚线是中面。屏幕上绘出的分子、颜色、转动和高光均为示意。

## 从随机位移到一维扩散方程

设容器长为 L，轴向位置为 ξ = x/L，归一化教学进度为 q，相对扩散系数为 r。模型取无量纲时间 τ = Dt/L² = 0.36 rq。系数 0.36 用于安排展示节奏。实验室的扩散时间还取决于容器长度、气体组成、温度和压强。可以对照[威斯康星大学麦迪逊分校的溴蒸气演示](https://demolab.chem.wisc.edu/gases-diffusion-of-bromine-vapor/)和 [Mackenzie 与 Melville 对不同气体中溴扩散的光学研究](https://doi.org/10.1017/S0370164600015625)。

- **微观样本。** 400 个独立的稀释 Br₂ 示踪粒子在无整体流动的背景气体中运动。每步代表多次未分辨的碰撞。按 L 归一化后，每个坐标的自由位移独立抽自均值为 0、方差为 2Δτ 的高斯分布。每步 Δτ = 0.36/480。通过镜像折返使六面壁无通量。热运动从弹道区进入扩散区的过程及载气分子本身没有逐次求解。[扩散极限和位移方差，KIT 第 8 章](https://www.tkm.kit.edu/downloads/ss2014_theof/Theory_F_2014.pdf#page=105)
- **宏观场。** 恒定 D 下，菲克定律给出 J = −D ∂c/∂x，结合守恒得到 ∂c/∂t = D ∂²c/∂x²。两端 ∂c/∂x = 0，横截面内初始分布均匀。圆柱形宏观容器和矩形微观示意窗都采用等截面，轴向平均浓度遵循同一个一维方程。未引入重力驱动的对流、温差、化学反应、凝结或持续蒸发的液溴源。[IUPAC 对扩散系数的定义](https://goldbook.iupac.org/terms/view/D01719) · [杜克大学无通量边界推导，式 21–24](https://webhome.phy.duke.edu/~hsg/414/files/lectures/fourier-analysis-of-a-1d-diffusion-eq.pdf#page=5)

设 f 为初始位于左半池的比例。以全池均值为单位，初始左右浓度分别为 2f 和 2(1−f)。对这条阶跃曲线作余弦展开，可得到以下结果。

```text
c(ξ,τ) / c̄ = 1 + 4(2f−1) Σ [sin(kπ/2) / (kπ)] cos(kπξ) exp(−k²π²τ)
k = 1, 3, 5, …
```

程序直接对每个小区间作解析积分。右侧分布图每一格的预期值等于该格积分乘以 400，柱高来自相同区间内的实际质心数。宏观颜色来自更细的解析浓度分布。它对照的是大量同条件样本的平均行为，换一批分子只会改变微观样本及其实测计数。

## 读数边界和验证

**过面次数依赖采样间隔。** 每个完整步和当前尚未走完的一步都比较两端所在半池，步间用线性插值显示，墙面处折返。未记录一个采样间隔内连续路径可能发生的多次折返。两向过面次数随采样尺度而变，不能直接作为分子碰撞频率或物理通量。净穿越数严格满足 N→ − N← = N右(t) − N右(0)。要从净值估计数通量，还需要除以实际横截面积和观测时间，并考虑统计涨落。前 5% 内的近期读数采用从起点至当前的可用时间。

固定种子可回拖重放，时间倒放仅用于对照。粒子质心决定位置和计数。双球符号经放大以看清一对溴原子，可能互相重叠或伸出质心所在的边界。这里的色彩和空间尺度不用于读取分子大小、真实气体密度或毒性阈值。

运行 `node tests/bromine154.mjs`。测试对 2,420 个进度点检查粒子与穿越守恒，逐个重算 480 个采样间隔，比较 14,411 个远离边界的轴向位移，再把 60 批样本在五组条件下的平均分布与解析值相比较。20 箱平均分布的最大均方根误差为每箱约 0.600 个示踪粒子。这个数字只衡量给定随机模型与解析模型之间的吻合程度。

## English notes

Track Br₂ #003 in the first sample. It visits the right side and returns left while the right compartment gains 199 molecules. At equal initial concentration, colour by origin to see two-way exchange while the mean profile remains flat. Reverse the initial contrast to reverse the expected net transfer. The virtual counting plane remains permeable after the gate opens.

Each sample contains 400 dilute tracers making independent Gaussian steps with reflecting walls. One step represents many unresolved collisions. The macro view uses the closed-cell diffusion equation integrated over axial bins. It assumes a quiescent carrier and constant diffusivity. Molecular icons, rotations, lighting and the dimensionless clock are illustrative. This model does not resolve buoyancy, a liquid reservoir, individual collisions or true apparatus dimensions.

Crossing counts refer to the discrete observation interval. An individual molecule can cross repeatedly. Rightward crossings minus leftward crossings always equal the increase in the population of the right half. The recent counter covers up to the last 5% of the run. The trace inset shows axial position over time, while the three-dimensional line shows up to 95 recent steps. The comparison above tests agreement with the analytic solution within this teaching model.

[模型 / Model](../../src/micro/bromine154-model.js) · [视图 / View](../../src/micro/bromine154.js) · [着色器 / Shaders](../../src/micro/bromine154-field.js) · [验证 / Tests](../../tests/bromine154.mjs)
