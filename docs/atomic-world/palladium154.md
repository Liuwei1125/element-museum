# 钯中的氢 · Hydrogen in palladium

在微观馆选择 **Pd**，供氢调到最大。停在约 20% 并打开配位视图，观察四个表面 Pd 围成的空心位。拖到 54%，选中的 01 号 H 已进入体内，六个最近邻 Pd 围成八面体。再切到追踪，观察它在光斑几乎不动时仍会跳迁。拖到终点，检查全部氢是否已回到气体中。再比较起点和终点的氢分子标签，01 号与 02 号一起到来，却与 20 号重组离开。

Choose **Pd** at maximum supply. In Sites, inspect a surface hollow at about 20% and the octahedron around H 01 at 54%. Switch to Track. Hydrogen continues hopping even while the reflected spot barely moves. At the end, check how many H₂ molecules have returned to the gas. Compare the labels at the start and end. H 01 arrives with H 02 and leaves with H 20.

## 如何读图 · Reading the cutaway

| 颜色或图形 · Mark | 含义 · Meaning |
| --- | --- |
| 冰蓝双球 · Pale blue pair | 气相 H₂。每对含两个氢原子。 / One gas-phase H₂ molecule. |
| 琥珀 · Amber | 表面吸附的 H。 / Adsorbed H on the surface. |
| 青绿 · Mint | 吸收进钯的 H。 / Absorbed H in an interstice. |
| 金色 · Gold | 正在观察的 H 及其过往路径。 / Selected H and its previous path. |
| 细线与几何框 · Lines and cage | 晶面和近邻关系。 / A guide to the lattice and local coordination. |

每帧都满足 `2 × 气相 H₂ + 表面 H + 体内 H = 20`。四个深度格计数之和等于体内 H 数。供氢改变本轮接触钯面的分子数，余下的分子留在气相。重组时可以换搭档。色彩、辉光和振幅为教学标记。配位视图临时隐去遮挡的粒子，原子计数不变。

Every frame conserves 20 H atoms. Add twice the gas molecule count, the adsorbed atoms and the absorbed atoms. Four depth bins partition the absorbed count. The supply selects how many of ten representative molecules reach the metal. Other pairs stay in the gas. Partners can change upon recombination. Colour, glow and exaggerated motion aid identification. The Sites cutaway suppresses obstructing particles without changing counts.

## 模型与证据 · Model and evidence

- **解离和表面吸附。** 以 Pd(100) 面为例，H₂ 解离成 H，表面 H 以四配位空心位示意。氦原子散射为这种几何安排提供了实验依据。 / Adsorption on Pd(100) is represented by dissociation and occupation of fourfold hollows. [IBM Research · He scattering on Pd(100)](https://research.ibm.com/publications/hydrogen-chemisorption-on-pd100-studied-with-he-scattering)
- **吸收和体内扩散。** 钯原子组成面心立方晶格。准弹性中子散射支持体内 H 主要占据八面体间隙，并在相邻间隙间跳迁。 / The host is face-centred cubic. Quasielastic neutron scattering supports octahedral occupation and hopping between adjacent interstices. [Single-crystal experiment](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.29.1250) · [NIST · bulk and nanocrystalline Pd](https://www.nist.gov/publications/hydrogen-diffusion-bulk-and-nanocrystalline-palladium-quasielastic-neutron-scattering)
- **返回和重组。** 实际表面重组脱附和向体内扩散可以同时发生。循环将两者分段，便于比较。关于重组的动力学论文研究了其他晶面，此处仅引用机制。 / Recombination can compete with uptake. The cycle separates them for observation. The recombination study concerns other Pd faces, so only the mechanism is used. [Transient kinetics on Pd(111) and Pd(332)](https://pubs.acs.org/doi/abs/10.1021/acs.jpcc.2c04567)
- **悬臂读出。** 钯层吸氢膨胀，衬底的约束使悬臂弯曲，光斑移动使形变更容易观察。 / Hydrogen expands a Pd film. The backing constrains expansion and the resulting curvature changes the reflected beam. [Pd-coated cantilever experiment](https://iopscience.iop.org/article/10.1143/JJAP.39.3584) · [Laser readout in thin films](https://www.sciencedirect.com/science/article/abs/pii/S0360319909018576)

## 近似及验证 · Limits and checks

以半个常规晶胞边长为一单位。三个坐标之和为偶数的 231 个位置表示 Pd，坐标和为奇数的点在表面给出 22 个空心位，在内部给出 90 个完整八面体间隙。程序为起点和终点已定的路径选择相邻位点，允许驻留，避免双占位和对向换位。01 号轨迹特意选取更深的路径。路径以当前晶格为参照绘制。教学周期将进入和退出分别安排，入口采用几何插值。实际进入机制随晶面、覆盖度、缺陷和温度变化。低温 Pd(100) 实验观察到缺陷介导的进入。[Pd(100) 吸收路径实验](https://www.sciencedirect.com/science/article/pii/S003960289800020X)

Coordinates use half a conventional cell edge. Even coordinate sums define 231 Pd sites. Odd sums give 22 surface hollows and 90 complete interstitial octahedra. A seeded path search connects fixed endpoints by nearest-neighbour moves and waits, excludes double occupation and opposing swaps, and favours a deep example for H 01. Trails use the current lattice frame. Interpolated entry and exit simplify the real mechanism. Facet, coverage, defects and temperature matter. Defect-mediated entry has been observed on cold Pd(100).

供氢档位、时钟和悬臂偏移使用相对量。模型将进入晶格的氢占所展示氢的比例平滑插值，用同一比例控制光斑和晶格放大效果。上限 6.5% 的线性放大仅为显示参数。模型未拟合压力、浓度、吸氢速率、应变或相分数，也未解析 α/β 两相、量子隧穿、真实过渡态或局部电子结构。

Supply, time and deflection are relative. A smoothed fraction of the displayed H inventory inside the lattice drives both the spot and a deliberately enlarged lattice displacement. The maximum 6.5% length increase is a visual setting. The model does not estimate pressure, composition, rates, strain or phase fractions. It omits α/β phase coexistence, tunnelling, transition states and local electronic structure.

`node tests/palladium154.mjs` 验证八档供氢下的几何、计数、占位、跳迁、重组、路径和重放。 / Tests cover geometry, counts, exclusion, hops, pairing, history and deterministic replay at eight doses.
