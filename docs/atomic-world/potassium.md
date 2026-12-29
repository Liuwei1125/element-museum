# 钾遇水 · Potassium on water

## 观察同一组原子

在钾遇水里选择「追踪氢」，回到接触前。青色和琥珀色光圈各标出一个来自水的氢核，分别记为 A、B。拖动进度条，它们与原来的氧逐渐分开、组成 H₂。每个氧仍和另一个氢相连。切换「电子收支」，看两个钾与水之间的净电子转移。

| 所选物种 | 电子收支 |
| --- | --- |
| 钾被氧化 | 2K → 2K⁺ + 2e⁻ |
| 水中的一部分氢被还原 | 2H₂O + 2e⁻ → H₂ + 2OH⁻ |
| 净反应 | 2K + 2H₂O → 2K⁺ + 2OH⁻ + H₂ |

两端均含 2 个钾核、2 个氧核和 4 个氢核，总电荷为零。两个钾符号指从金属中选取的两个计量单位。背景水分子提供溶剂环境，不计入这组净反应。标记 A、B 是便于核账的一种原子对应关系，不指定同位素，也不意味着摄像机能追踪特定氢核。水溶液中存在氢键重排和交换。气体离开局部界面后的燃烧不计入上述净反应。

The cyan and amber markers follow two hydrogen nuclei from water into H₂. Two other hydrogens remain with oxygen in two hydroxide ions. The corresponding two potassium ions stay in solution. Background water provides context. These three renderings of matter, charge and the interface illustrate the same net stoichiometry.

## 画面证据与边界

- [宏观展项](../../src/experiments/water3.js)呈现的是钾遇水。展馆的[影像参考记录](../water-refs.json)将 [Maxim Bilovitskiy 的钾遇水影片](https://commons.wikimedia.org/wiki/File:Potassium_metal_in_water.webm)与肉眼可见的亮焰、飞溅及回落相联系。此类实拍无法逐帧给出电子密度或化学键变化。
- [波士顿大学的反应记录](https://people.bu.edu/straub/courses/demomaster/alkaliwater.html)给出钾与水的净离子反应。[科罗拉多大学的碱金属示范](https://www.colorado.edu/lab/lecture-demo-manual/x818-periodic-trends-alkali-metals-water)列出水的还原半反应。
- Mason 等在 2015 年的高速摄影中观察的是**液态钠钾合金**。他们结合分子动力学讨论早期电荷分离和金属界面失稳。不能把该实验当成纯钾的逐帧记录，也无法单用两电子收支判断后续闪光、燃烧、蒸气和飞溅的相对贡献。[Nature Chemistry 原始研究](https://doi.org/10.1038/nchem.2161) · [PubMed 摘要](https://pubmed.ncbi.nlm.nih.gov/25698335/)
- [微观场景](../../src/micro/burst-k.js)用固定标记、连续插值比较净反应两端，水分子的初始键角用约 104.5° 的理想化示意。尺寸、光圈、水面、溶剂取向和时间均为教学简化。受空间限制时字母标签可隐藏，两个氢核始终以原颜色标出。[光场绘制](../../src/micro/burst-k-field.js)采用独立、固定随机种子的采样点分布及交叉淡变。亮度只强调界面电子分布变化的概念，不给出计算电荷密度、电子运动路线、中间态或反应速率。

The high-speed photography in Mason et al. used a liquid sodium–potassium alloy. It cannot establish a unique mechanism for the visible impulse in this potassium exhibit. The interpolated positions, particle colours, optical envelopes and illuminated surface are teaching aids. No camera observation or molecular dynamics calculation of this scene is implied.

## 与原实验同步

相位是现有普通展项进度的 0 至 1 归一化值。接触点由手势决定，双屏读取剧场实际落水相位，标准抛掷约为 0.09607。独立模型在没有输入时使用 0.12。0.30 是教学分界。宏观模型约 0.443 出现水面响应，闪光于 0.445 开始，在 0.448 至 0.453 处达到峰值，于 0.512 结束。这里的数字只用于程序同步。实拍研究中另一个浅碗镜头有独立时间轴，不能沿用这些相位。

核查时在接触前、0.236、0.397、0.451 和 0.77 处暂停，再从末尾拖回前面，检查光圈与原子同位、H₂ 与两个 OH⁻ 的计数，以及减光时产物和键的数量不变。放大或旋转不会重新抽样。

## 界面近景 · 水下气泡与液滴

[界面近景](../../src/micro/bubbles.js)单独展示液面附近的一小块剖面。先看金属接触液面，注意水下的气泡随局部液流下卷，随后向液面浮升。闪光附近观察水冠边缘，沿时间轴向后拖动，比较飞出的水滴与回落时产生的细小波纹。水面之下的气泡和上方的水滴具有相反的折射率对比，亮边随观察角度变化。

这一视图与分子视图共用展厅相位与触水时刻，空间比例独立。水下气泡可以包含反应生成的氢气、卷入的空气或水蒸气。仅凭亮边和外形无法判定成分。图中一颗气泡不对应一个 H₂ 分子，气泡数量也不表示产氢量。水冠和气泡用各自的运动函数绘制。它们在时间上相邻，不能由此认定气泡破裂导致爆闪。

The cutaway shares the model clock and contact point in time with the molecular view. It uses a separate spatial scale. Bubble motion, liquid sheets, ballistic drops and return ripples are analytic illustrations. Their appearance cannot establish gas composition, pressure or the cause of a visible flash. The lighting approximates reflection and refraction without solving the fluid flow or tracing a recorded event.
