# 39 · 磁体为什么会回位 / Pinning in YBCO

在磁体已经浮起时，把侧推调到右侧。先看磁体和场线，再观察陶瓷内部。松手后回放「回位」，比较磁体和金色标记的位置。将侧推调到正中，再沿同一段时间轴回看。两个方向的扰动对称，金色标记始终留在材料里。

## 三个尺度

- **磁场**。下方是钇钡铜氧陶瓷 YBa₂Cu₃O₇₋δ，上方是永磁体。冷却时磁屏蔽改变外部场分布。图中以靠近陶瓷表面的磁力线绕行表现屏蔽，同时保留穿过材料的分支。线条的配色区分上下区域。线条数量和亮度均无磁场标度。上升的高度涉及磁力与重力平衡，横向稳定性还取决于磁场分布和冷却史。宏观白雾来自空气中水分凝结的小液滴。金色箭头只提示横向回复力的方向，长度不代表力的大小，也不表示磁体的速度。
- **涡旋**。观察第二类超导体处于混合态时的一个小区域。本例选取同号的单量子涡旋。一个涡旋对应磁通量子 Φ₀ = h/(2e)，e 是元电荷。亮线表示磁通集中的区域，环形箭头表示围绕涡旋的超电流方向。箭头是电流的标识。它既不追踪单个电子，也不代表电荷轨道。这里只示意局部近似三角排列，实际分布受材料、场强和缺陷影响。
- **钉扎**。进一步放大穿过缺陷的涡旋。金色团块是对一处材料不均匀区域的标记，周围蓝线勾勒同一涡旋。外磁体轻微移动时，钉扎点附近的涡旋可以弯曲。示例把涡旋在该处的位置固定，展示小扰动下的恢复趋势。真实样品可能发生脱钉、蠕变和不可逆磁滞。图中的金色颗粒没有化学计量意义。

## 相位与可验证范围

| 展览相位 | 可观察内容 |
| --- | --- |
| 0–0.143 | 对比冷却前后的场分布。 |
| 0.143–0.48 | 磁体浮起，0.287 起加入衰减的高度与角度变化。 |
| 0.48–0.556 | 平滑施加侧向位移，微观场图随磁体位置变化。 |
| 0.556–0.62 | 保持侧推。检查钉扎点附近和远处的偏移差别。 |
| 0.62–1 | 从静止释放。磁体以阻尼振动接近平衡位置。 |

两个画面共用[姿态模型](../../src/micro/pinning151-model.js)。横向位移以一次小扰动的阻尼函数绘制，释放处位移与速度连续。高低与角度沿用[主剧场的动作](../../src/experiments/mist.js)。这些数值只决定动画时序。视图没有求解麦克斯韦方程或材料微观方程，不能从中反推临界温度、实际作用力、临界电流或涡旋密度。

[联动测试](../../tests/pinning151.mjs)核对 1,001 个相位、主剧场 404 个姿态样本、三种视图回拖和缺陷位置保持。浏览器还可以旋转、缩放并轻点不同横向位置改变侧推。

## Reading the model

Compare the magnet with the gold markers during a small sideways displacement. One lens shows field redistribution around the levitating magnet. Another magnifies a mixed-state region with single-quantum vortices and circulating supercurrents. The third shows how a vortex can bend near a fixed pinning site. A gold cluster marks an inhomogeneity, with no atomic interpretation. The field curves, damping, time and distances are schematic. In particular the vertical lift and the tendency to return sideways depend on different aspects of the magnetic response. Cooling history and geometry matter.

## 研究依据

- [YBCO 块体的冷却史与悬浮力](https://iopscience.iop.org/article/10.1088/0953-2048/15/10/308)测量了不同场冷间距下的刚度和悬浮力。本文不移用论文的数值。
- [高温超导悬浮系统的横向磁刚度](https://cpb.cpsjournals.org/EN/abstract/abstract123699.shtml)讨论横向位移和磁力变化的关系。
- [Gordeev 等，Nature 385，324–326](https://www.nature.com/articles/385324a0)讨论第二类超导体的涡旋与缺陷。本展项仅借鉴混合态和钉扎概念。
- [超导涡旋与磁通量子](https://www.nature.com/articles/ncomms7633)提供磁通量子的表达式。该研究涉及 BiPd，本文未把它的材料参数用于 YBCO。
