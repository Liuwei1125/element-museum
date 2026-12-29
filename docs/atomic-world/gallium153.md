# 15.3 · 镓匙边缘的一层原子 / A layer at the edge of the spoon

打开 `#micro/reaction/31`。把进度停在镓匙仍然完整的时刻，点选微观画面里的一颗镓原子，再把进度拖到液滴形成之后。试着固定同一编号，比较下面三件事。

1. 晶格中的原子也在运动。它有自己的平均位置，短时振动通常没有改变最近邻的身份。
2. 在正在熔化的边缘，原来的晶格近邻关系逐步消失。液体中的原子仍然彼此靠近，随时间能够交换邻居。
3. 改看凝固，从晶种出发追踪有序区域的扩展。多颗晶种共享同一示例晶向。这个选项只比较生长前沿相遇的方式，不预测真实晶界结构。

## 从衍射数据到晶格图

α-Ga 是常压室温下的正交晶体。采用 Hosoi 等的粉末 X 射线衍射精修结果，表 I 对应 **90 K**。这组参数用来说明近邻排列，没有外推到熔点以预测晶格常数。[Hosoi et al., 2008, Table I, §3](https://www.mrs-j.org/pub/tmrsj/vol33_no2/vol33_no2_307.pdf#page=3)

| 量 | 本展项采用的值 |
| --- | --- |
| 常规晶胞 | a = 4.49067 Å，b = 7.64018 Å，c = 4.51854 Å |
| 对称性 | 第 64 号空间群，Cmce，旧记法 Cmca。常规晶胞中有 8 个原子。 |
| 8f 代表坐标 | (0, 0.1554, 0.0809) |
| 内部位点的一组近邻 | 1 × 2.4846 Å，2 × 2.6821 Å，2 × 2.7160 Å，2 × 2.7687 Å |

用 [AFLOW 的原胞基底](https://aflow.org/p/A_oC8_64_f-001/A_oC8_64_f-001.pdf#page=2)加上 C 心平移 (½, ½, 0)，再按三个轴的不同长度换算为笛卡尔坐标。取四层近似平行于 (100) 的截面，共 216 个位点。边缘处会缺少邻居。较粗的连线突出一对短邻距，较细的线指向其余近邻。连线是几何辅助标记，不能用来判定键级。原子对视图中用金色标出一对代表性的短近邻。界面上的 2.48 Å 标签始终引用参考结构的短距，与每帧振动后的瞬时距离会有差异。

## 液态运动、轨迹与热量

纯镓在一个标准大气压下的 ITS-90 熔点为 29.7646 °C。[NIST 镓熔点标准](https://www.nist.gov/publications/standard-reference-material-1751-gallium-melting-point-standard) 宏观上先向固体输入能量，再观察相变区间继续吸热时固体比例下降。微观上，蓝色和暖金色分别标记有序和流动区域，薄荷绿突出过渡中的位点。颜色来自教学标注，样品在该温度下不会发出这些颜色。

- 热学模型给出各时刻的固相份额。展示模型按相对于试样边缘或晶种的几何顺序，将连续份额映射到有限数目的晶格位置。略微展宽界面，使原子的自由度逐步改变。每次加热从右侧局部边缘推进，凝固时从一颗或多颗晶种所在的位置向外生长。
- 固相用多个频率的微振动示意。液相采用带阻尼的伪随机扰动、软边界和邻近粒子的短距离排斥约束。相邻粒子能改变相对位置，未将两原子一组的短邻距永久锁定到液体中。关于液态镓的局部几何可参阅 [Yang et al., J. Chem. Phys., 2011](https://pubmed.ncbi.nlm.nih.gov/21806138/)。
- 振动和随机扰动的幅度含绝对温度平方根因子。每段轨迹从有序程度较高的一端生成，凝固时按相反次序读取位置缓存。这样一个编号可以连续并入晶格。每个时间点使用对应热学状态。修改温度或晶种会重新计算整条示意轨迹，一次示意程序有 240 个采样间隔。模型没有拟合镓的原子间势、密度变化、真实扩散系数、振动频谱或实际成核概率。
- 追踪视图的小窗沿相机方向做正投影，取当前编号最近约 44 个间隔的轨迹。空心点是起点，实心点是终点。图中比例尺随窗口自适应，比较振幅时请先读比例尺。|Δr| 给出模型中这两个时刻的三维直线位移大小。投影长度可能更短。窄屏上保留主画面的跟踪标记，省略小窗。

## English notes

Follow one tagged site through the moving front. The bright links highlight the single short neighbour in orthorhombic α-Ga. The six longer neighbours appear as finer links. The cell and short-pair label refer to the 90 K X-ray refinement cited above. The cutaway contains 216 identities. Blue marks the ordered region, warm gold the liquid and mint the interface. The metal does not emit those colours.

The paths use temperature-scaled vibrations and damped random kicks, with a finite-distance constraint for mobile particles. A fixed seed and an ordering schedule tied to the solid fraction permit scrubbing in either direction. Cooling paths are constructed from the more ordered end of the schedule to preserve identity as atoms join the lattice. The model illustrates neighbour exchange without computing a molecular dynamics trajectory or the sample's density change. Multiple nuclei share the illustrated lattice orientation.

The trace inset projects the selected history onto the camera plane. The scale adapts to the projected path. The open dot marks the start and the filled dot the latest point. The readout |Δr| measures the three-dimensional displacement between them in model coordinates. The inset hides on small canvases.

[晶格和运动模型](../../src/micro/gallium153-model.js) · [三维视图](../../src/micro/gallium153.js) · [可重复检查](../../tests/gallium153.mjs)

运行 `node tests/gallium153.mjs`，可独立检查常规晶胞的 8 个位点、短邻距与其余配位、升降温轨迹、最小间距、位移连续性、时间回拖和邻居交换。
