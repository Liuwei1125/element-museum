# 15.0 · 镁带的白昼 / Magnesium in air

[宏观模型](../../src/experiments/ignition.js) · [微观模型](../../src/micro/burn-mg.js) · [光场示意](../../src/micro/burn-mg-field.js)

## 先追氧，再看电子

选中橙色的氧分子，随后看它在图解中对应到两个氧离子位置。金属镁以银色表示，晶格中的镁离子以青色表示。入射气体、金属表面、前景四个计量位置、晶格和后方的晶粒使用不同的显示比例。四个位置只帮助核对净收支。周围的氧分子、背景晶粒和金属层不计入这组数目。

| 核对项 | 表达式 | 展示含义 |
| --- | --- | --- |
| 镁被氧化 | 2 Mg → 2 Mg²⁺ + 4 e⁻ | 每个镁的形式氧化数从 0 升至 +2 |
| 氧被还原 | O₂ + 4 e⁻ → 2 O²⁻ | 每个氧的形式氧化数从 0 降至 −2 |
| 总反应 | 2 Mg + O₂ → 2 MgO | 两侧各有两个镁、两个氧。四份电子得失相抵 |

这里用离子模型说明固体的组成。MgO 是化学式单位。光晕标识被选中的位置，细线标识晶格近邻。动画不指定电子的轨迹、自由离子的存在时间或基元反应。过渡画面将反应物与产物图解对齐，不能据此判定三个反应物需要同时碰撞。

## 为什么会有白光和白烟

- 镁火焰的实验光谱包含连续背景，也有 Mg 原子及 MgO 分子发射。微观层的亮纹表现放热区域和点燃前沿，颜色、强度及宽度未经光谱或温度标定。[The anomalous brightness of magnesium-air flames](https://www.sciencedirect.com/science/article/pii/0010218087900630)
- 燃烧产生的细小固体可随热气流上升。含氧和氩的受控气氛下，研究者通过透射电镜观察到尺寸分布很宽的 MgO 微晶，常见立方外形。背景中逐渐显出的微小方晶取材于这一观察，不移用其尺寸分布与产率到本馆的空气实验。[Nucleation and growth of MgO smoke](https://www.sciencedirect.com/science/article/pii/S0022024811005434)
- 立方岩盐型 MgO 的两类位置相间。视图展示 4 × 4 × 4 个离子位点，内部位置有六个异类最近邻，外缘为了展示而截断。球半径、热振动与晶格展开速度均为示意。[MgO X 射线衍射资料，COD 1000053](https://www.crystallography.net/cod/1000053.html)
- 该分支只跟踪主要产物 MgO。空气中氮可能参与反应，但不能给残灰指定统一的氮化镁含量。滑铁卢大学的特定实验中，作者未检出氮化物证据。[Purdue 演示说明](https://chemed.chem.purdue.edu/demos/demosheets/10.2.html) · [Waterloo 对残灰的实验检验](https://uwaterloo.ca/centre-advanced-science-education/news/magnesium-nitride-formed-combustion-magnesium)

## Timing and reproducibility

The micro display follows the normalized phase of the ribbon model. Its light envelope rises over 0.06104–0.06397 and fades over 0.762–0.865. The selected example changes accounting state at 0.435, where the macro front coordinate is 0.4965. That convention links the central portion of the ribbon to a single balanced example. It does not imply a measured reaction time. The smoke, gas motion and site interpolation all use the same normalized phase. Rewinding reconstructs a view of the recorded sequence without reversing the chemistry.

The lower-light option reduces the displayed radiance. Toggling it leaves the electron count and distribution of atoms unchanged. The charge view emphasizes one balanced group. The oxygen view highlights the oxygen sites within the oxide.
