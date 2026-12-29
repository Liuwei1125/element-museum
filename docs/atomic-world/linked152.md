# 15.2 · 一次碰撞能点亮哪条线？ / Light from a collision

[原子线与能级表](atlas152.md) · [分子谱带与焰色](bands152.md) · [三维取样与事件时序](radiance152.md) · [双语图版和短片](../../press/linked152/README.md)

在 **微观世界 → 发射光谱** 打开氢。先猜一猜，给一颗自由电子同样的碰撞能量，红光和蓝绿光哪一种更容易激发？点 **Hα · 红** 和 **Hβ · 蓝绿** 试两次。切换到 **对照两态**，拖动时间轴，观察能级标签亮起的顺序。再把入射能量提高到 3.00 eV，重试蓝绿线。屏幕左侧能一直看到灯管，右侧只跟踪选中的一次事件。

## 为什么会有不同的颜色

原子中电子的束缚态有分立的能量。核电荷、电子排布和电子间作用会改变这些能级，选择定则又限制了容易发生的辐射跃迁。相同元素可有许多条线。发生一次自发辐射跃迁时，原子能量降低，放出的一个光子带走相应的能量。忽略反冲，**ΔE = E上 − E下 = hν = hc/λ真空**。能差更大的跃迁发出的光频率更高、波长更短。[NIST 波长和能级](https://physics.nist.gov/PhysRefData/ASD/Html/lineshelp.html) · [跃迁规则与强度](https://physics.nist.gov/Pubs/AtSpec/node17.html)

这里预设氢处在 n = 2。所选通道的下态可能本身就是激发态。滑杆给出碰撞双方在质心系的初始动能，刻线显示所选能差。以氢的近似能级计算，空气波长按参考线分组显示。[NIST 氢谱线](https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable2.htm)

| 选择 | 示例过程 | 需要的能量 | 投入 2.200 eV 时的结果 |
| --- | --- | ---: | --- |
| Hα · 656.29 nm | 2p → 3d → 2p | 约 1.889 eV | 激发通道开放。演示一次成功碰撞，余下动能约 0.311 eV。随后发出一个红光光子。 |
| Hβ · 486.14 nm | 2p → 4d → 2p | 约 2.550 eV | 还差约 0.350 eV。演示弹性散射，原子留在下态，这次没有光子。 |

达到门槛只说明能量允许。没有求散射截面、其他开放通道或激发成功率。改变这一颗入射电子的能量不会关掉整管放电。每次只有一个通道被特写。真实光源还会有逐级激发、级联退激、无辐射碰撞等过程。波包是一次发射的标志，点云表示两态的空间分布，不提供单个束缚电子在两态之间的飞行轨迹。

## 建议观察顺序

从网站或离线文件的地址末尾进入 `#micro/spectra/he`，把最后一段换成下表中的键即可切换。单击微观窗口触发一次事件，拖动可旋转。时间轴有 240 个间隔，支持逐段定位和循环。**跟拍** 突出单次碰撞与光子，**对照两态** 保留同一体系的两个端点，**粒子群** 将一次发光放回多次事件中观察。

| 键 | 光源 / Source | 试试看 / Look for |
| --- | --- | --- |
| he | 氦放电 / Helium | 点选仪器上的黄线和蓝线，比对波峰间距、能级差和碰撞余能。 |
| h | 氢放电管 / Hydrogen | 用相同能量检验两条巴耳末线。氢的点云采用非相对论 nd → 2p 示例。 |
| ne | 纯氖管 / Neon | 在多条橙红线之间切换。观察退激后原子还剩多少激发能。 |
| mix | 混合气体球 / Plasma globe | 拖动玻璃球使光丝聚拢。只展示其中 Ne I 的参考线，未测量混合比例。 |
| rb | 铷 / Rubidium | 从紫色双线切到约 795 nm，查看灰色辅助标记。 |
| cs | 铯 / Caesium | 比较两条蓝线的上态精细结构和共同终点。 |
| li | 锂盐 / Lithium | 局部放大 670.8 nm 附近，调窄仪器带宽，分出相距 0.0151 nm 的两条线。 |
| na | 钠遇水 / Sodium | 比较相隔 0.5974 nm 的 D 双线。改变分辨率，观察刚好能看见两个峰的时刻。 |
| k | 钾遇水的焰色 / Potassium | 比较紫端和深红边缘。原剧场另有电子转移与产气演示。 |
| b | 含硼焰 / Boron | 四个 BO₂ 带标记涉及不同振动组合。缩小带宽后仍保留弥散轮廓。 |
| ca | 钙盐 / Calcium | 比较同一上态到三个末态的分支。展开分支表，区分单次事件与群体能流。 |
| cu | 含铜焰 / Copper | 在中性 Cu 线、CuH 和 CuOH 带之间切换。火焰环境影响发光物种。 |

原 15 项保留，增加剧场编号 2、3、5、10、11、20、29、37、55 的往返路径。氢和纯氖灯管是独立对照，钾是已有展项的另一观察角度，共计 **24 / 119**。同一份氖数据只计一次。10 种中性原子的 62 条代表线与 8 个分子带参考位置分开统计。

## 两种很容易混淆的操作

**换线与混色**　选线只改变正在观察的跃迁。点击“留作对照”，再选另一条可见原子线，拖动两束光的功率比。先分别对 CIE 1931 2° XYZ 表做线性插值，再按相对辐射功率相加。转换到线性 sRGB 后，将负分量截到零，统一按最大分量归一化，再编码供屏幕显示。单色光可能超出屏幕色域，色块只作相对比较。780 nm 及以上用灰色辅助标记，不加入可见光混色。这个显示边界不代表人眼有绝对截止点。近红外、分子带和全光源亮度均不能由这块色样重建。

**放大与分辨**　放大只改变横轴窗口。带宽滑杆调节高斯仪器响应的半高全宽，范围约 0.002–11.25 nm。全景模式为可读性保留最小像素宽度。分子带额外叠加 11 nm 示意宽度。参考峰高没有强度刻度，不能反演浓度、温度或实际线宽。钙的三条同上态分支另按光学薄近似比较 A × hν，仅在这三条线间归一化。[NIST 谱线形状](https://physics.nist.gov/Pubs/AtSpec/node20.html)

## 模型、证据与复核

教学时间在 0.24 标记激发，0.55 开始辐射，0.68 对齐各场景的宏观观察点，0.84 进入末段。两端通过分段线性映射往返。时间轴刻度不表示真实寿命。火焰用热碰撞举例，实际物种的形成、化学激发及碰撞环境更复杂。多电子原子的云形是组态示意，分子只示意多个中心。场景均为模拟，无新增实拍或同期声。

- [参考数据与颜色合成](../../src/micro/emission152.js) · [图谱与带宽](../../src/micro/prism152.js) · [能级读数](../../src/micro/ladder152.js)
- [数值复核](../../tests/physics152.mjs) · [浏览器联动检查](../../tests/emission-browser.mjs) · [碰撞门槛对照](../../tests/impact-browser.mjs)
- [颜色数据](../../src/micro/observer152.json) · CIE 2019, Colour-matching functions of CIE 1931 standard colorimetric observer, International Commission on Illumination (CIE), Vienna, AT. [DOI 10.25039/CIE.DS.xvudnb9b](https://doi.org/10.25039/CIE.DS.xvudnb9b) · [原始表 / CIE data](https://www.cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer). The CSV was converted to JSON, preserving all 471 XYZ samples in wavelength order from 360 to 830 nm at 1 nm steps. The adapted table retains [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## English walkthrough

Choose **Emission spectrum → H**. With hydrogen prepared in n = 2, compare Hα and Hβ at the same relative collision energy of 2.20 eV. In this example excitation to n = 3 is energetically possible, while reaching n = 4 would require about 0.35 eV more. Raise the energy to 3.00 eV to open both channels. The slider controls one collision in the centre-of-mass frame. Other impacts sustain the discharge. An open channel illustrates a possible outcome, with no claim about its probability.

Use **States** to compare the endpoints of the radiative transition. Dots sample spatial distributions. The moving projectile represents a separate, free electron. **Follow** highlights one photon packet and **Ensemble** shows many events. The gap fixes the photon frequency. Nuclear charge, configuration, electron interactions and selection rules give different species different patterns of lines.

Pin the hydrogen red line and add a visible helium line to compare their radiant powers. The display adds CIE XYZ values before gamut mapping. Choose Li or Na and narrow the instrument width to resolve the fine structure. In Ca, compare three lines with a common upper state. In B and Cu, distinguish molecular bands from atomic lines. Air wavelengths label atomic lines, energy comes from the levels. Band energies are estimates. The diagrams illustrate events on a teaching clock. They provide no measurement of the displayed apparatus, lifetime, line intensity or emission probability.
