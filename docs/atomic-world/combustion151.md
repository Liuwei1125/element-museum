# 15.1 · 氢气球与铁丝绒

这两项分别讨论气相中分子的连接方式、氧气与金属表面的相互作用。可以从同一个问题开始观察。画面最亮的时候，物质的变化已经完成了吗？

## 氢气球爆燃

在「火焰前沿」暂停。右侧是起始端，点击画面或拖动滑块，对照青色取样线与金色前沿的位置。让金点经过取样线，再切换到「成键对照」。金色标出初始的两条 H–H 键和一组 O=O 双键，青色标出最终的四条 O–H 键。「追踪氢」把来自两组氢分子的四个氢核分别标作 A1、A2、B1、B2。倒放时，每个编号都能回到原来的位置。

**守恒检查限于前景六个核。** 高温下的总反应可写为 2H₂(g) + O₂(g) → 2H₂O(g)。水分子端点采用约 104.5° 的 H–O–H 夹角。画面有透视和旋转，从屏幕量到的角度会变化。[哈佛大学演示资料](https://sciencedemonstrations.fas.harvard.edu/presentations/reaction-hydrogen-and-oxygen) · [NIST 实验键角](https://cccbdb.nist.gov/listangleexp3x.asp?bi=1&descript=aHOH&mi=59)

图中提前并排摆出膜两侧的反应物。中间的位移和键线淡入淡出仅帮助追踪编号。总反应没有列出自由基及链反应，不能从中推断三分子同时碰撞，或每一对氢核必定按这一种组合进入水。背景分子用于提示局部阶段，省略了氮气、剩余反应物和完整的空间分布。纯氢火焰的可见光很弱。蓝色轮廓强调前沿，金色辉光提示宏观亮区，两者都没有进行光谱标定。[美国能源部氢的性质资料](https://www.energy.gov/sites/default/files/2014/03/f12/fcm01r0.pdf#page=29)

## 铁丝绒燃烧

先在「纤维热点」中选择一处冷亮的金属，慢放到热区通过。切到「氧到表面」，跟随一对氧原子接近表面，观察 O₂ 标记分开和邻近表面位点变化。再切至「截面」，看炽光消失后仍然保留的氧化层。比较不同位置时，时间轴可以保持不动。

- 细丝提供较大的比表面积。氧进入固体后，如果产物全部保留，称量时可见质量增加。实际观察还会受颗粒飞散影响。[英国皇家化学会铁丝绒演示](https://edu.rsc.org/experiments/the-combustion-of-iron-wool/717.article)
- 表面示意取体心立方 α-Fe 的三层 (110) 晶面。理想表面有氧分子解离吸附的实验依据。发光的钢丝表面可能已有氧化物或发生相变，图中取向、连接线与位点只用来说明表面过程。[普林斯顿大学铁素体资料](https://www.princeton.edu/~maelabs/mae324/glos324/ferrite.htm) · [O₂ 在 Fe(110) 上的分子束研究](https://www.sciencedirect.com/science/article/pii/0039602894905746)
- 材料、温度、反应时间和供氧影响产物。展项用 FeₓOᵧ 概括氧化物，未根据亮度指定单一晶相。截面上的暗层刻意放大，不可据此测算膜厚、反应速率或质量增量。铁粉研究可以帮助理解产物差异，试样几何与铁丝绒不同。[埃因霍温理工大学收录的铁粉氧化研究](https://research.tue.nl/files/328049017/1-s2.0-S0032591024004297-main.pdf#page=3)

## 时钟、画面与实拍

令 `t` 为 10 秒展项的归一化时间，`u` 为取样位置，均在 0 到 1 范围内。拖动和倒放沿用同一套时间函数。取样改变观察位置，不会改变反应条件。

| 展项 | 前沿或热区到达取样点的模型时间 | 对照范围 |
| --- | --- | --- |
| 氢气球 | `0.083 + 0.264u` | 近似对齐破膜、亮区扩展和上升。原片的慢镜头经过重新剪速。 |
| 铁丝绒 | `0.52 + 0.76(u − 0.5) / 1.42` | 跟随宏观模型主热区。实拍片头已经起亮，对应模型约 2.02 到 7.08 秒，区间外停在边界帧。 |

局部亮度会回落，反应进度保持单调。铁丝绒的宏观画面还包含交错纤维各自的时间差。两项均通过已有的 `timing.js` 地标近似对齐实拍，既没有按实拍反推微观时间，也没有把微观轨迹叠加在实拍上。

15.1 复用五份无声剪辑，每份 6 秒、24 帧/秒、共 144 帧。视频来源、作者和授权链接随展项显示，完整记录位于 [rights.json](../../src/witness/rights.json)。这些片段没有同期声。

| 展项 | 署名及原片 | 许可 | 用法 |
| --- | --- | --- | --- |
| 氢 | [Maxim Bilovitskiy](https://commons.wikimedia.org/wiki/File:Hydrogen_balloon_explosion_2.webm) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 事件近似对齐 |
| 铁 | [Dahlin Science](https://commons.wikimedia.org/wiki/File:Lj13DCrueI0-Burning_Steel_Wool.webm) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | 事件近似对齐，约 1.17 倍速 |
| 钇 | [Maxim Bilovitskiy](https://commons.wikimedia.org/wiki/File:YBCO_video.webm) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 独立观察低温超导悬浮，内部磁通不可见 |
| 镉 | [P. F. G. M. da Costa 等，补充视频 S1](https://pmc.ncbi.nlm.nih.gov/articles/PMC10991554/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 独立观察 CdTe 生长延时，再加速 2.1 倍。模型比较 CdSe 样品，仅参照发光颜色 |
| 碘 | [NCSSMDistanceEd](https://commons.wikimedia.org/wiki/File:Physical_Properties_of_Iodine.ogv) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | 独立观察紫色蒸气分布，约 1.33 倍速 |

## Verification

Run `node tests/combustion151.mjs` to check the six labelled nuclei, the H–O–H endpoint angle, the BCC reference slab, deterministic instance buffers after seeking, and the two monotonic film mappings. The molecular interpolation illustrates net bond changes only. The iron section illustrates oxygen uptake and leaves the oxide composition unspecified. All five film extracts are silent. Only the hydrogen and iron clips drive the model clock. The CdTe growth film is a qualitative colour reference for a different material, CdSe.
