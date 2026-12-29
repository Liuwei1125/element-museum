# 水中的质子接力 · Proton relay

## 观察方法

进入微观世界的质子体验。起点包含一个 H₃O⁺ 和三个 H₂O。青色标出正在追踪的氢核，金色光圈标出过量正电荷所处的局部区域。下方两条记录按所关联的氧编号排列。氢核编号 H₁、H₂、H₃ 是界面标签，不能读成氢同位素或氢分子。

1. 沿虚线把 H₁ 从 O₁ 一侧拖向 O₂。也可以按“下一步”或用进度条。定格在中间状态时，靠近的两个氧短暂共享一个氢核。
2. 保持追踪 H₁，依次让另两个氢核接力。H₁ 最终留在 O₂ 所在的水分子上，过量正电荷移动到 O₄ 一侧。
3. 轻点另一个接力氢核或选 H₂、H₃，回看同一段示意。分别隐藏一类标记，观察哪一个具体的核更换了成键对象。拖动空白区域旋转，滚轮或双指缩放。键盘可操作所有步骤、标记、进度和复位。
4. “上一步”复查已经显示的状态。倒放时间轴不代表一次独立测得的逆过程。

| 步骤 | 本步更换成键对象的核 | H₁ 关联的氧 | H₂ 关联的氧 | H₃ 关联的氧 | H₃O⁺ 所在的氧 |
| --- | --- | --- | --- | --- | --- |
| 起点 | — | O₁ | O₂ | O₃ | O₁ |
| 1 | H₁ | O₂ | O₂ | O₃ | O₂ |
| 2 | H₂ | O₂ | O₃ | O₃ | O₃ |
| 3 | H₃ | O₂ | O₃ | O₄ | O₄ |

## 模型边界

[局部构型模型](../../src/micro/protons-model.js) 始终保留 4 个氧核和 9 个氢核。4 个氧编号固定，6 个不参与传递的氢核随其所在分子调整取向。处于各步端点的三个中性水采用约 104.5° 的 H–O–H 角。示意链上每相邻两氧先接近，原来的 O–H 关联减弱，新的关联增强，两个氧再分开。连杆粗细只用来表现关联变化。各步端点各有一个氧与三个氢相连。

这是对结构扩散的局部、分步示意。过量正电荷对应氢键网络中的电荷缺陷。真实水中存在更复杂的溶剂重排、非局域分布、协同传递和回跳。这里将邻氧间的位置和光圈平滑插值，保持用于绘图的权重之和为一。该图不能用来读出电荷密度、键级、物理长度、反应能垒或时间常数。没有把固定长度的链当作液态水的普遍结构。这里只考虑存在水合过量质子的环境，不把这段机制当作金属与水反应的模拟。

The labels follow three specific hydrogen nuclei in an illustrative sequence. Successive changes of O–H connectivity carry a positive charge defect farther than a single tracked nucleus. The amber indicator interpolates between sites. It is a visual aid, independent of any electron-density calculation. The actual liquid can exhibit solvent reorganization, back-hopping and correlated transfers. This exhibit uses an illustrative clock and geometry.

## 资料与复核

质子接力及氢键网络重排的依据见 [Hassanali 等，PNAS，2013](https://doi.org/10.1073/pnas.1306642110)。水合过量质子结构和动态分布的讨论见 [JACS，2021](https://doi.org/10.1021/jacs.1c08552)。画面为程序绘制，未嵌入这些论文中的图像或轨迹。

在项目根目录运行 `node tests/protons.mjs` 可检查 601 个时点的原子数、绘图权重、运动连续性、共享中点、成键归属和中性水角度。这些检查只验证程序遵循上述示意假设，不验证真实溶液的动力学。
