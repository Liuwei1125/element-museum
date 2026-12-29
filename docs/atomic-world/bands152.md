# 15.2 · 火焰里谁在发光 / Emitters in a flame

同一种元素在火焰中可以形成多种气相物种。原子不同电子态之间的跃迁可以产生窄线。分子还可以改变振动和转动状态，许多波长相邻的跃迁在有限分辨率下会合成一个谱带。试着比较锂红焰的双线和含硼绿焰的四个带标记。即使两个标记对应同一对电子态，参与的振动态不同，发射光子的能量也能不同。

## 对照资料

| 剧场展项 | 光谱视图里的参照 | 解释范围 |
| --- | --- | --- |
| x3 · 锂盐 | 中性锂 670.7775 和 670.7926 nm | 两条 2p → 2s 跃迁的上态分别为 J = 3/2、1/2。分开它们需要足够的光谱分辨率。[NIST Li I](https://physics.nist.gov/PhysRefData/Handbook/Tables/lithiumtable3.htm) |
| x5 · 含硼焰 | BO₂ 在 492.7、518.1、546.5、581.2 nm 的参考带 | 四项取自论文补充资料表 S3 的 e 到 h 行，使用参考波长一列。它们属于 A ²Πᵤ → X ²Πg 电子带系，涉及不同的振动组合。该研究中的拟合带心会偏离参考值。馆内没有复现论文的反应体系。[表 S3](https://uhmreactiondynamics.org/publication_papers/p585_SI.pdf#page=15) · [NIST 气相 BO₂](https://webbook.nist.gov/cgi/cbook.cgi?ID=C61419792&Mask=800&Units=SI) |
| x20 · 钙盐 | CaOH 参考带峰 554、622 nm | 所选低温火焰测量的作者把两个峰归于 CaOH。另有空气–氢火焰文献把 622 nm 附近归于 CaO，单看该波段不足以鉴定组成。原子 Ca I 的线另列。[低温焰，图 3](https://pubs.acs.org/doi/10.1021/ed4008149) · [另一体系的归属](https://www.sciencedirect.com/science/article/abs/pii/0584854784800853) |
| x29 · 含铜焰 | CuH 约 429 nm 及 CuOH 的 B → X 带原点约 543.1 nm | 铜盐焰可同时出现 CuH、CuO、CuOH 和原子铜等发射。文献报告 CuOH 的弥散带位于约 535–555 nm。543.1 nm 由气相能级之差换算，作用是标出这个带系的位置。实际最亮处随环境与仪器而异。[铜盐焰的测量](https://www.nature.com/articles/248326a0) · [NIST CuOH 气相能级](https://webbook.nist.gov/cgi/cbook.cgi?ID=C12125212&Mask=187F) |

CuOH 的 B–X 零振动态能差为 18406.779 cm⁻¹。先用 10⁷ 除以这个数得到真空波长 543.2781 nm，再用约 1.000278 的折射率换算并舍入到 0.1 nm，得到空气中的参考位置 543.1 nm。分子带刻度只用于估算附近一个光子的能量。屏幕上的展宽既不反推实际温度，也不确定物种浓度。

## 宏观画面和操作

从原实验剧场进入，保留载盐丝环、扁匙、铜线和点火器。蓝色基焰与样品发光区使用独立的体积场。四组形态根据受热区外形、热羽流走势和卷曲程度区别建模。灯口和金属底座的高光跟随火焰位置、强弱与观察角度。显微放大和选波只改变观察对象。宏观焰色综合了背景、样品及相机的示意响应，无法由一条选中的谱线确定。

[分子带标记](../../src/micro/bands152.js) · [主剧场体积渲染](../../src/experiments/salts.js) · [数值及动作回放检查](../../tests/bands152.mjs)

## English notes

Lithium's red resonance pair separates two upper fine-structure levels. Four BO₂ markers share the same electronic system and include distinct vibrational branches. The CaOH maxima follow the specific low-temperature experiment cited above. A different flame can give a different assignment at 622 nm. Copper-bearing flames can contain several radiators. The CuOH marker is an approximate band origin within a diffuse system, while CuH is represented by a reported band centre.

The volume renderer integrates a blue burner cone separately from an advected sample plume. Apparent flame colours, vessel highlights and band widths are illustrative. No camera calibration, abundance fit, temperature inference or measured spectral intensity is claimed.
