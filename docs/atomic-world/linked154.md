# 15.4 · 扩散、吸附与物质输运 / Diffusion, sorption and transport

[中英文画面](../../press/linked154/README.md) · [溴蒸气推导与参考](bromine154.md) · [钯晶格、来源与限制](palladium154.md) · [验收记录](../VALIDATION.md)

## 从一次折返开始

在实验联动选择 Br₂，保持初始左侧 100%、相对扩散系数 1.00× 和第一批分子。按「追踪」，将时间拖至 20%。003 号分子已到右侧。再拖至末尾，它又回到左边。默认轨迹里，向右穿越中面的次数为 2,949，向左为 2,750，右半池增加了 199 个分子。同一颗分子可以被统计很多次。点选任意分子或切换编号，可看到最近一段三维路径和轴向位置记录。

试着选择「等浓度」并按来源着色。两色逐渐混杂，气室的平均颜色不变。改为「右浓」，再看曲线为什么转到零线以下。换一批分子只改变抽样路径，调整扩散系数或初始比例则会重算整段过程。每一帧右侧的柱状图沿空间分箱，底部的曲线沿时间展开。滑过柱列可以比较当前计数与扩散方程的期望。

模型假定静止载气、恒定扩散系数和反射端壁。每一步表示许多未展开的碰撞。固定总数下，浓的一侧在界面附近通常有更多分子，因此即使各分子步长分布左右对称，也能产生平均净通量。等温稀释模型中，J = −D ∂c/∂x。时间轴上的带符号累计穿越数是从开始到当前的净迁移量。它与通量的量纲不同。真实气体还可能受对流影响。[MIT 的随机游走与菲克定律课程](https://ocw.mit.edu/courses/res-tll-004-stem-concept-videos-fall-2013/resources/diffusion-and-ficks-law/) · [IUPAC 的扩散定义](https://goldbook.iupac.org/terms/view/D01716)

宏观气室按解析浓度场计算沿观察方向的消光，微观粒子采用同一条件下的独立统计样本。馆藏[伍珀塔尔大学溴蒸气录像](https://chemiedidaktik.uni-wuppertal.de/de/digitale-medien/videos-zu-klassischen-schulversuchen/allgemeine-chemie-i-anorganische-chemie/diffusion-von-brom/)为竖直双瓶。参考裁片两组各六帧的稠密区琥珀色、稀薄区浅金色和边界消退，未用其拟合速率。模拟为理想水平池，时钟独立。

## 从一对氢到两种位置

在 Pd 中将供氢比例调到 100%，观察 01 号从与 02 号相伴的 H₂ 解离，在表面停留，进入晶格后再和 20 号重组离开。换搭档是这次示意路径的一种可能。按「看配位」再跳至膨胀阶段，中央亮点周围的六个近邻标记八面体间隙。将供氢比例调到 60%，在 54% 处有 4 个 H₂ 留在气相，12 个 H 位于钯内部。薄膜与衬底的应变差驱动弯曲，反射光斑放大角度变化。真实装置的量测方式见[钯基光机械氢传感器研究](https://www.nature.com/articles/micronano201687)。

供氢比例描述这一批氢分子中参与过程的份额。计数图显示离散状态，形变使用连续入体进度。供氢比例、曲率和亮度均不能换算成实测压力或含氢比。没有求解原子间势、氢化物相图、电子结构、各向异性应力或真实反应时间。

## English guide

Choose Br₂ and trace molecule 003 to 20%, then to the end. It returns left while the right half gains 199 molecules. Switch to **Equal** and **Origins** to watch two-way exchange at zero expected net flux. Reverse the initial gradient, change diffusivity and resample. The bars compare local counts with expected counts in space. The time plot compares signed cumulative crossings with the integrated diffusion prediction. The two ends reflect particles. The sealed cell excludes bulk flow.

Choose Pd and track H 01 through surface adsorption, absorption, interstitial hops and recombination. Select **Sites** when loaded to inspect the six Pd neighbours. Change supply and follow the optical spot. The population counts conserve hydrogen atoms. The paths, the time scale and the beam deformation are illustrative. The film of vertical gas jars has its own clock. No new synchronous audio or direct film of hydrogen atoms was added.
