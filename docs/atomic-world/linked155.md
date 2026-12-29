# 15.5 · 电子向左，电流向哪边？ / Which way does the current flow?

同一块屏幕并排呈现仪器和材料内部，每次只改变一个条件。正方向固定在初始视角的材料右端。旋转模型后，以右栏标记的材料坐标为准。电子带负电，电流的正方向按正电荷移动方向定义。实际运动可以折返，箭头表示群体净方向。参见 [MIT 6.012 的漂移电流讲义](https://ocw.mit.edu/courses/6-012-microelectronic-devices-and-circuits-fall-2009/a37c73e7fcff4bcb5c5f1177e12d0891_MIT6_012F09_lec01.pdf#page=24)。

The bench and cutaway share one teaching clock. Positive x points right in the original material frame. Conventional current follows positive charge. The direction panel shows net drift independently of camera rotation. An individual carrier can double back.

## 三次验证 / Three checks

| 入口 | 动手操作 | 预期与边界 |
| --- | --- | --- |
| [In · 透明电热膜](conduction155.md) · `#micro/reaction/49` | 暂停在 40%，选「群体漂移」，锁定对照，按「反接」并观察温升。再选「零偏压」慢放。 | 反接时电流反号，温升和雾滴状态相同。撤去偏压后电子继续散射。成对取样使无场平均位移恰为零。薄膜是掺锡氧化铟。 |
| [Se · 光电导](selenium155.md) · `#micro/reaction/34` | 在 35% 到 62% 间追踪第一对载流子，再切到「空穴接力」。锁定电流并调至零偏压，保持照明。 | 上下表示能量。电子和空穴反向漂移，对电流贡献同号。无偏压时仍有光生载流子。对称接触、无内建场的模型只计算漂移电流。 |
| [Ta · 钽电容](capacitor155.md) · `#micro/reaction/73` | 选「介质电场」，从 47% 拖过 55%，锁定曲线，将负载电阻加倍。 | 断路有电场，放电时电场减弱。引线的传导电流和介质中的位移电流都换向。理想氧化层没有电子穿越。充电电流不受放电负载影响。 |

- **In** · Pin at 40% and reverse the bias. The current flips while heating is unchanged. With zero bias, follow a moving electron and read the mean displacement.
- **Se** · Track pair 1 between 35% and 62%. Switch to Vacancy. A filling electron leaves another hole behind. Set zero bias under illumination. Excess pairs persist without a drift current. The film has symmetric contacts and no built-in field in this model.
- **Ta** · In Field, cross 55% slowly. The load connects. Lead current and displacement current reverse. The dielectric field decays without reversing. Double the load resistance and compare the discharge tails. See the [RC circuit discussion in OpenStax](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits).

## 对照与读数 / Reading the curves

实线是常规电流。琥珀色虚线分别为温升、入射光、储荷。两者使用独立归一化的单位，中线是零。紫色虚线保留 A 组电流随时间的变化。「锁定对照」记住激励与材料设置，「恢复」用 A 替换当前参数。ΔI = I 当前 − I 原曲线。设置变化会从起点重算整段实验。横轴为教学进度。图上 ε 表示非零且小于显示精度的一半。

Solid teal shows signed current. Gold dashes show temperature rise, illumination or stored charge. Each quantity has its own normalisation. The centre line is zero. Pin a run to keep its current in violet, then change one variable and compare both at any time. ΔI is the current reading minus the pinned reading. Restore reinstates the pinned parameters. Changing a slider recalculates the run from its initial condition.

## 数据与回放 / Evidence and replay

仪表值由连续模型计算，示踪粒子用于展示一种可能的运动。位移、教学时间、粒子尺度与发光效果经过放大或压缩。三件装置及微观画面均由 Three.js 生成。没有新增同装置实拍或同期声。具体方程、资料与不确定性见每项独立说明。[图版和双语短片](../../press/linked155/README.md) · [验收方法](../VALIDATION.md)。

Continuous response functions drive the readings. Tracers illustrate sampled paths. Teaching time, speeds, sizes and brightness are deliberately rescaled. All three instruments and cutaways are generated. This release adds no measured footage or synchronous sound. Each exhibit note lists assumptions and primary references.
