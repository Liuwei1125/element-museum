# 原子结构与核子分布 · Atomic atlas

## 怎样观察

打开原子结构，选择铜。先在 ⁶³Cu 和 ⁶⁵Cu 之间切换，质子数保持 29，中子数从 34 变成 36。再依次选择 Cu、Cu⁺、Cu²⁺，核子数不变，电子数依次是 29、28、27。选 M 层可展开 3s、3p、3d。点击某个亚层可以读出该亚层中的电子数与未成对数。

转动原子核、放大、点击质子或中子进行高亮，也可按下「分组」。颜色、相对大小、核子分组、表面纹理和旋转只为辨识、计数服务。球的中心没有测量坐标，旋转的是观察视角，分组属于界面操作。左上角带电荷的符号描述所选**完整物种**。核电荷始终由原子序数决定。

The nucleus view counts protons and neutrons. Use the element, isotope and charge controls independently. Select a principal shell and subshell to inspect the orbital diagram. Turn the model or pick a nucleon to isolate its type. The packed arrangement, colours and scale are illustrative. The density view below uses a separate statistical model.

## 数据与处理

- **118 个元素，379 个选例。** [核素和离子表](../../src/micro/atom-data.js)每行第一项是质量数列表。对照 [IAEA LiveChart 的基态记录](https://www-nds.iaea.org/relnsd/v1/data?fields=ground_states&nuclides=all)核查 Z、N 和 A＝Z＋N，接口说明见 [LiveChart API](https://www-nds.iaea.org/relnsd/vcharthtml/api_v0_guide.html)。当前下载表格记载的提取日为 2023-10-18。标准原子量档案通常以表中丰度较高的示例开始，方括号档案沿用馆藏指定核素。另选部分有丰度记录、实验相关或寿命较长的核素。列表含放射性核素，只表示可供比较的质量数，不作天然丰度表、稳定性表或最新发现名录。核同质异能态不按不同质量数计数。鿫目前只列 294。锎卡片默认质量数 251，中子计数实验选 252。参见 [CIAAW 同位素丰度](https://ciaaw.org/isotopic-abundances.htm)及[馆藏规则](../elements.md)。
- **电子组态。** 中性原子按[馆藏原始记录](../../src/data/elements-records.ts)展开稀有气体内核，103–118 号保留预测标记。1–102 号的气相阳离子使用 [NIST Atomic Spectra Database](https://physics.nist.gov/PhysRefData/ASD/ionEnergy.html) 的 Ground Shells，查询元素范围 H–U 与 Np–No，取电荷数 +1 至 +3 中仍有电子的条目。表中每行第二至第四项正好对应这三种电荷。[Cu I、Cu II、Cu III](https://physics.nist.gov/cgi-bin/ASD/ie.pl?biblio=on&e_out=0&format=0&shells_out=on&sp_name_out=on&spectra=Cu&unc_out=on&units=1) 分别对应中性、+1、+2。Cd、Hg 内核已按 [Kr] 4d¹⁰ 5s² 和 [Xe] 4f¹⁴ 5d¹⁰ 6s² 展开。部分条目来自估计或理论归属，数据库记录不表示每个物种均有直接测量。
- **其他物种。** H⁺、He²⁺、Li³⁺ 以空组态表示裸核。展示的负离子限于具有闭壳层的 H⁻、F⁻、Cl⁻、Br⁻、I⁻，分别使用与 He、Ne、Ar、Kr、Xe 相同的占据。参阅 [H⁻ 的基态](https://lweb.cfa.harvard.edu/~hrs/PubList/H-DalgarnoSymposium09.pdf#page=2) 和[卤素价层](https://chem.libretexts.org/Bookshelves/General_Chemistry/Book%3A_General_Chemistry%3A_Principles_Patterns_and_Applications_%28Averill%29/21%3A_The_p-Block_Elements/21.05%3A_The_Elements_of_Group_17_%28The_Halogens%29)。这些选项代表孤立物种，无法据此推导水溶液中的配位环境、金属能带、化合物氧化数或同位素的实际寿命。
- **轨道方框。** [组态解析](../../src/micro/atom-model.js)按主量子数统计壳层，s、p、d、f 亚层分别绘 1、3、5、7 格。同一格最多两个自旋投影相反的电子，简化的简并亚层图优先单占。格子顺序任选一种，重元素的相对论分裂、组态混合和精细结构都未展开。[威斯康星大学轨道图](https://www2.chem.wisc.edu/deptfiles/genchem/sstutorial/Text5/Tx54/tx54.html)

## 七种轻核的统计分布

[Argonne 单核子密度](https://www.phy.anl.gov/theory/research/density/)提供了轻核的计算曲线。使用 [²H](https://www.phy.anl.gov/theory/research/density/h2.density) 的 AV18 直接解，以及 [³H](https://www.phy.anl.gov/theory/research/density/h3.density)、[³He](https://www.phy.anl.gov/theory/research/density/he3.density)、[⁴He](https://www.phy.anl.gov/theory/research/density/he4.density)、[⁶Li](https://www.phy.anl.gov/theory/research/density/li6.density)、[⁷Li](https://www.phy.anl.gov/theory/research/density/li7.density)、[⁹Be](https://www.phy.anl.gov/theory/research/density/be9.density) 的 AV18+UX 变分蒙特卡洛结果。原始工作见 [Wiringa 等，Phys. Rev. C 89, 024305 (2014)](https://doi.org/10.1103/PhysRevC.89.024305)。同站另有 [Piarulli 等，Phys. Rev. C 107, 014314 (2023)](https://doi.org/10.1103/PhysRevC.107.014314) 的 Norfolk 模型，当前视图只采用前一组相互作用。

1. 以核质心为原点，按样本的 0.10 fm 宽度分箱，取每箱密度乘体积 4π[(r＋0.05)³－(r－0.05)³]/3。对质子、中子分别求和，核对积分与相应粒子数近似相等，再将各自累积量归一化。原表仅给一组的对称核复用同一分布。
2. [离线数据](../../src/micro/atom-density.js)只记录由上述积分求得的径向分位点，精确到 0.001 fm。分位点之间用 r³ 线性插值。显示中位数至 0.01 fm 是为了阅读，不能将小数位当作原始研究精度。忽略最外侧 0.1% 的长尾。
3. [三维场景](../../src/micro/atom-scene.js)固定随机种子，先按核子数比例选质子或中子，再反演半径分布，按均匀立体角抽样。42,000 个点只代表**单核子球平均密度的独立采样**。它们不描述多体相关、实际核子数量、相干态时间演化或一颗核子的轨迹。不同核素按各自 95% 径向分位数取景，比较物理长度要读取以 fm 为单位的中位数。

The seven light-nucleus plots use derived radial quantiles of Argonne AV18 and AV18+UX one-body calculations. Each point is an independent isotropic sample. Separate proton and neutron distributions are weighted by Z and N. The count model and the density view have independent scales. Rotation, separation and recolouring never represent nuclear reactions.

## 复验

运行 `node tests/atom.mjs` 核对 118 个元素、379 个选例、1,426 种核素和电荷组合。检查电荷、核子数、电子总数、各亚层容量、特殊组态、预测标记和全部分位点。对七个轻核的分位点反演结果计算均方根半径，要求与原表对应半径的相对偏差小于 2%。此阈值只检验抽样近似误差，不代表理论与实验间的精度。

电子图把各层电子数排成同心的计数带。每个点代表一个电子占据。带半径只编码主量子数顺序，角度只用于排版。点击某一层可在右侧选择亚层，对应占据点出现白边。无电子的核不显示此入口。

### 薄层扫描 / Slab scan

在任一轻核的分布页选择「薄层扫描」。沿模型 z 轴拖动厚 0.40 fm 的薄层，偏移量从核质心量起。转动视角可以从侧面检查薄层。点质子或中子只查看该类样本，点中心恢复偏移为零。读数统计选取范围中的模拟采样点，包含取景框外的点。滑块步长只为交互服务，数据精度受原始分箱和分位点压缩限制。

The scan selects positions within ±0.20 fm of the chosen local z plane. The readout counts selected samples, including those outside the camera crop. It uses the same seeded positions as the point renderer. Moving the plane leaves the underlying distribution fixed.
