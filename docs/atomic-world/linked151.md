# 15.1 · 同一时刻，两种尺度 / Seven new linked exhibits

[展项配图与短片](../../press/linked151/README.md) · [上一版八件微距实验](linked.md) · [全部选题](119项演示微观选题表.md) · [验证](../VALIDATION.md)

打开微观世界 → 实验联动。第二排从 H 到 Au 是本轮新增的七项。点选时间轴上方任一章节，或拖动时间轴停在两个章节之间。两边可各自转动和缩放。“回实验剧场看这一刻”带回宏观镜头、相位和选项，切换语言不改变这组实验的观察位置。离线文件也可在网址末尾加表中的片段。

**本版覆盖 15 / 119**，其余 104 项仍沿用原有剧场。首批八项保留。选题同时考虑肉眼可见的变化、可以操作的变量和容易误解的物理量。十秒是统一教学时钟，动画中距离、速度、光强和数量经过缩放。物种、晶体、场线等采用不同的表示法。

| 入口 | 可以动手验证什么 | 怎样解读 |
| --- | --- | --- |
| H · `#micro/reaction/1` | 固定时刻，点选亮区两边，再追踪 A、B 两组氢。 | 比较净反应前后的四个氢核和两个氧核。真实链反应有自由基中间步骤。火球的颜色还受气球材料等影响。 |
| Fe · `#micro/reaction/26` | 沿一根细丝移动取样点，切入氧接近表面和氧化层剖面。 | 表面参照 α-Fe (110)。亮度峰可以过去，氧化层仍在。实际产物组成依赖反应条件。 |
| Y · `#micro/reaction/39` | 在“轻推”阶段直接横拖宏观磁体，松手看回位。转动微观视角找金色缺陷。 | Y 是陶瓷成分之一。磁场、局部涡旋和钉扎三个视野跨越不同尺度。百分比表示模型位移。 |
| Ru · `#micro/reaction/44` | 点击培养皿改变第一处波源，移动探针后等待下一次峰值。 | 探针沿直径移动。高度和青色编码同一局部响应，化学波传播时无需整片液体横向移动。 |
| Cd · `#micro/reaction/48` | 选中任一瓶或 480 至 640 nm 的样品键，比较能级与五条发射曲线。 | 比较同一材料 CdSe 的五个示例尺寸。示例波长给出单个发射光子的能量，不足以反推出精确直径。 |
| I · `#micro/reaction/53` | 降低冷盖捕集，比较同一相位的三处数量，再追踪金色的一对原子。 | 每个 I₂ 在气固转换中保持配对。紫色蒸气与深色晶体属于同一物质。 |
| Au · `#micro/reaction/79` | 保留左瓶作参照，点选金粒或拖动聚集程度，在近场和消光图之间切换。 | 共振随距离、介质、形状和排列而变。图中展示一个沿双球连线激发的例子。 |

### 为什么两边的动作能对应

一侧的高光、相位和相机姿态与原剧场共用实验对象工厂。另一侧按同一相位直接求出粒子位置。回拖不需要反向积分。抽样位置只改变观察点。改变磁体、波源、冷盖和聚集程度会改变展项状态。挑选量子点样瓶会突出相应瓶子，未选中的样品继续按各自时序响应。

- [氢与铁的模型和五段录像许可](combustion151.md) · [超导磁悬浮](pinning151.md) · [量子点与金溶胶](nanolight151.md)
- [展项配置与中英解说](../../src/micro/exhibits151.js) · [投影、选取与手势](../../src/micro/probe151.js) · [波与相变模型](../../src/micro/plume151-model.js)

### 钌催化化学波

三联吡啶钌体系中的催化剂可在不同氧化态间转换。图示半反应描述形式上的氧化还原对。配合物轮廓将三组双齿配体的六个给体氮排在钌中心周围，省略氢、反离子和溶剂。中心颜色跟随探针汇总值，不表示同一个离子有连续可调的电荷。[钌催化 BZ 反应中的波与振荡](https://www.sciencedirect.com/science/article/abs/pii/S0009261400009076) · [光激发化学波研究](https://pubmed.ncbi.nlm.nih.gov/21563834/)

宏观着色器和微观取样使用相同的六个次级起点、可移动的首个起点、相位扰动和传播延迟。选最早到达的前沿，用快速上升和缓慢恢复近似局部变化，邻域边界表现相向波前相遇后的消失。横切面把变化画成高低，皿内液面依然平坦。该近似没有拟合反应速率、扩散系数、浓度、颜色或螺旋波动力学。

### 单质碘的气固相变

本展选取升华和凝华两段。固态碘有平衡蒸气压，温度影响蒸气压，适当条件下碘也可以熔化。面板“冷端捕集”是停留时间的示意控制，0% 仍可凝华。[英国皇家化学学会演示](https://edu.rsc.org/exhibition-chemistry/sublimation-of-iodine/2000060.article) · [科罗拉多大学博尔德分校演示](https://www.colorado.edu/lab/lecture-demo-manual/thermochemistry/t560-effects-temperature-sublimation) · [NIST 蒸气压数据与适用温区](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7553562&Type=ANTOINE)

288 个分子编号贯穿三个区域，其中 244 个可在展览时窗内逸出。每个编号保留一组初始位置、目标位置和旋转相位。底部、气相和冷盖每帧合计 288，驱动晶簇缩小、紫色体积雾和上部沉积的可见程度。显示的是缩小后的计数模型。轨迹、排列、蒸气光密度和沉积外形都未经实验标定。金色只代表追踪标记。

### 实拍和教学时钟

五段馆藏剪辑各长 6 秒，24 fps，144 帧，均无音轨。氢与铁仅按可见事件近似关联，铁在节选边界外会保持首末帧。磁悬浮、量子点和碘有独立的逐帧控件，拖动影片不改变模型。量子点录像展示 CdTe 生长，馆内五瓶是 CdSe。钌催化波和金溶胶当前提供文献链接，未放入对应的离线录像。宣传片只截取程序画面。

### English field guide

Select the second row under **Atomic World → Lab link**. The seven new entries join eight existing close-ups. Pick a chapter, scrub the model clock and orbit each pane independently. Take the current view back to the theatre to keep the phase, camera and probe settings.

- Trace four hydrogen nuclei through the net reaction. Compare a glowing spot on steel with its persistent oxide layer.
- Drag the suspended magnet sideways and release it. Switch to the cutaway and watch vortex lines bend around stationary defects.
- Tap the dish to move the first wave source. Sample one location as repeated redox fronts pass. The raised surface represents a response, not liquid height.
- Select a CdSe vial. Compare the emission energy with that of the largest dots. In the gold exhibit, vary the separation of a representative pair and inspect the longitudinal extinction peak.
- Track one intact I₂ molecule between crystals. The three inventories sum to 288 throughout. The capture control changes the model residence time and has no temperature scale.

All timings use a teaching clock. Two of five silent archive clips have approximate event anchors. The magnet, CdTe growth and iodine films have separate controls. The CdTe film supports a colour comparison only. No matched film is included for the chemical waves or colloidal gold.
