# 15.7 · 读懂环流剖面 / Reading the induction cutaway

[联动模型、公式与资料 / Model and sources](linked157.md)

## 同一个观察方向 / One viewing convention

向上为正，俯视时金色逆时针箭头表示正电流，蓝色负号是电子。紫色曲线勾勒外加磁场，薄荷绿 **F** 是运动物体所受磁力，白色 **v** 是速度。转动视角后，文字仍以从上向下看为准。**⊙** 向上，**⊗** 向下。暂停保留当前帧的速度、感应电流与受力读数。

Up is positive. Looking down, positive conventional current runs counterclockwise in gold. Blue minus signs represent electrons. Purple curves show the applied field. Mint **F** is the magnetic force on the moving body, white **v** its velocity. Labels keep the top-view convention as you orbit. **⊙** points up and **⊗** down. Pausing holds the instantaneous readings.

1. **钕磁铁 · Nd**　镜头跟随磁体，铜管沿轴分成 50 个等效截面。上、下各突出一圈电流较强的环流。点击管壁可改变探测截面，点电子可在该截面追踪。俯视中的 **Fᵢ** 只计这一圈对磁铁的力。磁心对准探测截面时，那里可有很大的磁通而瞬时电流为零，邻圈仍可制动。

   The camera follows the magnet through 50 equivalent sections. The strongest visible current on either side is highlighted. Select the wall to move the probe or an electron to track it in that slice. **Fᵢ** is only that slice’s contribution to the force on the magnet. At alignment the selected loop can have a large flux and zero instantaneous current while its neighbours still brake the fall.
2. **铝环 · Al**　**I₁** 是励磁电流，**I₂** 是环流。俯视中的紫色径向箭头显示 **Bᵣ** 的方向。比较 15% 与 22.5% 两帧，环向上运动时，磁力也有短暂向下的区间。关断后仍可见衰减的环流，此时原线圈的磁场已撤去。

   **I₁** is the driven coil current and **I₂** is the induced ring current. The top view shows **Bᵣ** with purple radial arrows. Compare 15% and 22.5%. A rising ring can briefly experience a downward magnetic force. Residual ring current decays after the exciting field is switched off.

## 力作用在哪个物体上？ / Which body feels the force?

在轴对称模型中取径向向外为正，圆环的轴向力为 **−2πr I Bᵣ**。铝环镜头跟随环，铜管镜头跟随磁铁。铜管中的每一圈给磁铁的反作用力为 **+2πr I Bᵣ**。这解释了两台仪器在相同环流和径向场方向下显示的磁力符号差异。曲线上的合磁力不含重力、支承力或提拉力。

With outward positive, the axial magnetic force on an axisymmetric loop is **−2πr I Bᵣ**. The aluminium exhibit follows the ring. The copper exhibit follows the magnet, so each section contributes the reaction **+2πr I Bᵣ**. The plotted total magnetic force excludes gravity, contact forces and any externally applied lift.

## 模型边界 / What is scaled

- 俯视与追踪中，每圈有 80 个示踪点。随机角位移成对抵消。解开角度的周期后，平均转数等于环流时间积分的负值乘演示比例。拖动时间轴可重放同一条示踪轨迹。开缝处保留随机运动，示踪点不会越过缺口。
- 总览仅显示部分示踪点。电子的速度、扰动、发光、场线疏密和箭头长度均为示意。磁场线描绘外加场拓扑，方向由磁极或励磁电流决定。力和读数由联动模型独立计算。局部镜头压缩铝环的飞行距离，真实模型高度请读毫米标尺。

Each close-up uses 80 tracers. Paired random angular excursions cancel in the mean. The unwrapped mean rotation follows the negative integral of conventional current at an illustrative scale. At a slit the tracers keep moving but cannot cross the gap. The wide view subsamples them. Particle speeds, random excursions, glow, line density and arrow lengths are schematic. Field lines illustrate the applied field, with orientation set by the magnet or coil current. The force and readouts come from the coupled model. The close-up compresses vertical ring travel. Consult the millimetre scale for the model height.

Run `node tests/field157.mjs` to check drift signs, both force conventions, opposite eddies, slit confinement and repeatable seeks.
