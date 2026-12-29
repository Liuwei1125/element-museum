# 15.1 · 纳米尺度的两种颜色 / Two kinds of nanoscale colour

先看发光的量子点，再看透光的金溶胶。两者的颜色都与纳米尺度有关。比较时先固定展览时间，分别改变一个几何量，观察光谱里哪一支在动。

## Cd · 硒化镉量子点

1. 暂停在「五色」。在「五色对照」中点选任意一颗晶体。左边突出相应样瓶，右边的标记圈、发射曲线和读数一起变化。转动视角观察晶格。单晶视图中轻点晶体可轮换样瓶。
2. 固定样品编号，拖回「暗场」。从左到右点亮的先后由照明程序确定。曲线随照明变高，峰位保持原值。按从 0 开始的瓶号 i 计，起亮阶段从 0.04 + 0.084i 至 0.18 + 0.084i。0.85 至 1.00 全排减光。
3. 打开「能级跃迁」，看高处的激发态、较低的发光态和基态。紫色波包表示入射，橙色折线表示向周围环境释放部分能量。电子和空穴复合时可以发出能量较低的光子。符号只在能级上改变占据，不显示中间能量轨迹。两次亮灭之间的时间经过放大，不能据此求荧光寿命。

**限域视图**。采用闪锌矿型晶格的有限切块，分别表示 Cd 和 Se 的两个面心立方子晶格彼此错开 (¼, ¼, ¼) 个常规晶胞。内部四个最近邻呈四面体排列，近表面截断。晶体迎光面在绘制时局部剖开，以便观察中央的概率分布。点云按理想球形无限深势阱中单载流子基态采样。令 u = r/R，径向概率密度为 2 sin²(πu)，积分为 u − sin(2πu)/(2π)。每个亮点代表一次位置采样，亮度和颜色用于辨识。没有从样品寿命、显微照片或材料波函数反推出这些点。[球对称无限深势阱](https://farside.ph.utexas.edu/teaching/qmech/lectures/node81.html) · [真实 CdSe 晶体的切面与缺陷研究](https://pubmed.ncbi.nlm.nih.gov/30517780/)

**光谱视图**。该模型将样瓶按相对尺寸排序。用 480、530、570、605、640 nm 五个示例峰解释红移，用 E = hc/λ 换算对应光子的能量。五种大小的晶格仅为结构样本，原子数目不用于计算示例波长。高斯曲线的宽度和颜色只作演示。光子能量与发光跃迁相连，不能直接替代材料的体相带隙。实际光谱也受晶型、形状、表面和环境影响。[2023 诺贝尔化学奖科学背景资料](https://www.nobelprize.org/uploads/2023/10/advanced-chemistryprize2023-2.pdf) · [CdSe 量子点形状与尺寸研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC7466547/)

馆内实拍片段拍摄的是 CdTe 量子点生长延时。这里的五瓶 CdSe 采用固定样品。实拍只供比较色彩变化。

**Reading the diagram.** Pick one of five CdSe crystallites. The cutaway shows a sampled spherical-well ground state. The energy diagram distinguishes pumping, relaxation and radiative recombination. The five wavelengths are illustrative. The CdTe time-lapse supplied for colour comparison uses a different material.

## Au · 金溶胶的宝石色

1. 停在「对照」，点一颗金球切换聚集程度，或者缓慢拖动滑杆。比较左瓶和右瓶。两颗金粒子的直径 D 保持不变，模型中的表面缝宽 s 缩小。计量条显示 s/D。
2. 进入「集体振荡」，看每颗粒子两侧的正负标记同时交换。两个粒子各自保持电中性。青色点云表示传导电子的整体位移。外侧箭头按两个同向点偶极子的准静态外场叠加绘制，仅表示方向。间隙亮斑提示局域场增强，不能解读成金颗粒在发出荧光。图中的光振荡经过大幅减速。
3. 打开「消光对照」。灰线表示孤立颗粒，金线表示入射电场沿连心线偏振时的双球纵向响应。缩小缝宽，此支共振通常向长波移动。消光包括吸收与散射。读出的是示例消光峰，透过样品的颜色还取决于剩余各波长的共同贡献。

**计算边界**。右瓶按展览相位乘以聚集滑杆值推进混合前沿。微观示意沿同一前沿等高采样 32 层，忽略瓶内角向涡动，得到代表性的混合程度 m。令 s/D = 1.06 − m，始终保留正间隙。纵向示例峰取 520 nm × [1 + 0.18 exp(−(s/D)/0.20)]。该式借鉴金属纳米粒子间耦合随相对间距近似指数衰减的规律。常数、线型及展览时间为图解选择。真实溶胶含多种取向和形状的团簇，可能同时出现数个谱带。模型未反演真实粒径、浓度或光谱。[Jain、Huang 与 El-Sayed 的距离标度研究](https://experts.illinois.edu/en/publications/on-the-universal-scaling-behavior-of-the-distance-decay-of-plasmo/) · [Sendroiu 等对水中金纳米粒子间距和光谱的实验](https://pubmed.ncbi.nlm.nih.gov/16633625/)

**Reading the diagram.** Vary the gap at fixed gold particle diameter. Each sphere remains neutral while its polarization reverses. Arrows sample an illustrative two-dipole field. The gold curve follows one longitudinal extinction branch. An aggregate suspension can show several bands. The model does not infer a measured spectrum from the colour of a flask.

[场景控制](../../src/micro/nanolight151.js) · [光学与晶格模型](../../src/micro/nanolight151-optics.js) · [材质](../../src/micro/nanolight151-field.js) · [独立验证](../../tests/nanolight151.mjs)
