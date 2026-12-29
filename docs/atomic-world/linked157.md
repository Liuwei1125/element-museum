# 15.7 · 谁在阻止下落，谁在推动跳环？ / Braking a magnet, launching a ring

先选定观察方向。**向上为 +z，从上往下看，逆时针为正电流**。用右手四指沿正方向弯曲，拇指指向正磁通方向。金属中的电子带负电，平均漂移与常规电流相反。旋转相机不会改变仪表符号。追踪一颗电子时，它可以短暂逆着群体漂移运动。点迹、轨迹长度、剖面间距和时间都为便于观察而缩放。

**Up is +z. Viewed from above, counterclockwise conventional current is positive.** Curl the fingers of your right hand in that direction. Your thumb points along positive flux. Electron drift runs the other way on average. A single tracer can double back. Orbiting the camera leaves the sign convention unchanged. Paths, spacing and timing are scaled for visibility.

## Nd · 同一截铜管，电流为什么反向？ / One slice, two current directions

打开 `#micro/reaction/60`，保持默认极性和离管底 147 mm 的探测截面。磁体落下时，这一圈先在磁体前方，再落到它后方。对照表中的电流是**这一圈**的电流，磁力是**全管对磁体**的合力。

In `#micro/reaction/60`, keep the default polarity and the probe 147 mm above the lower mouth. The falling magnet approaches the slice, crosses it and recedes. Read current for **one slice** and magnetic force on the magnet from **the whole pipe**.

| 进度 / Progress | 磁通 / Flux (µWb) | 感应电动势 / EMF (mV) | 环流 / Current (A) | 磁力 / Force (N) |
| --- | ---: | ---: | ---: | ---: |
| 49% · 接近 / Approaching | +92.53 | −0.991 | −4.59 | +0.119 |
| ≈50.23% · 正对 / Aligned | +110.00 | 0 | 0 | +0.116 |
| **51.3%** · 远离 / Receding | +96.12 | +0.918 | +4.25 | +0.118 |

正对时磁通达到峰值，变化率经过零。**只有探测圈的电流在此时归零**。下方各圈排斥正在接近的磁体，上方各圈吸引正在远离的磁体，两边都向上阻碍下落。中段磁阻力约等于重力 0.118 N，磁体以约 0.137 m/s 的速度继续下落。默认对照物约 0.266 s 到底，铜管中的磁体约需 2.249 s。两者从同一高度静止释放。

At alignment, flux peaks and its derivative vanishes. **Only the selected loop crosses zero here.** Slices below repel the approaching magnet and slices above attract it as it leaves. Both contributions point up. Midway, drag nearly balances the 0.118 N weight. The magnet keeps falling at about 0.137 m/s. From rest at equal heights, the control reaches the catcher in about 0.266 s and the magnet in copper in 2.249 s.

1. **翻转磁极 / Flip the magnet**　同一位置、速度下，磁通、电动势、环流都变号，磁力不变。 / With the same position and velocity, flux, emf and current all reverse. Drag is unchanged.
2. **静止 / Hold**　把磁体固定在 147 mm，默认探测圈磁通最大，电流却为零。暂停播放只冻结原来的运动状态。 / Hold the magnet at 147 mm. The default loop has maximum flux and zero current. Pausing playback simply freezes a moving state.
3. **上提 / Lift**　用外力把磁体在 2.2 s 内从下端送回上端。与同一位置的下落比较，磁力改为向下，外力还要为铜管发热提供能量。 / A prescribed 2.2 s lift takes the magnet back up. Compare at the same position. Drag points down, and the external agent supplies the dissipated energy.

### 铜管里的能量 / Energy in the pipe

以 50 个等效电阻环表示管壁。z 是磁体中心高度，zⱼ 是截面高度，v 为轴向速度，s 为磁极符号。每圈采用偶对称的近似磁通。模型按 0.5 ms 步长积分自由下落。 / The wall is represented by 50 resistive loops. Here z is magnet height, zⱼ the slice height, v axial velocity and s the polarity sign. The symmetric flux profile is approximate. The free drop is integrated in 0.5 ms steps.

- Φⱼ = s Φ₀ [1 + ((zⱼ − z)/a)²]<sup>−3/2</sup>
- εⱼ = −v ∂Φⱼ/∂z, Iⱼ = εⱼ/R
- F<sub>z</sub> = Σ Iⱼ ∂Φⱼ/∂z = −v Σ (∂Φⱼ/∂z)²/R
- P<sub>heat</sub> = Σ R Iⱼ² = −F<sub>z</sub> v ≥ 0

默认下落释放约 40.73 mJ 重力势能，铜管发热 38.66 mJ，托盘吸收剩余 2.07 mJ 动能。反向上提时，按 1 ms 间隔积分发热功率，铜管发热约 52.53 mJ。两端都静止，外力做功约 93.26 mJ，其中 40.73 mJ 恢复了重力势能。忽略管壁各圈的自感、互感与停住后的衰减暂态，适用于低速演示。参见 [Levin 等的环带模型](https://users.manchester.edu/facstaff/gwclark/PHYS301/AJP%20Articles/AJP%20EM%20Braking%20Simple%20Quantitative%20Model.pdf#page=2)。

In the default fall, the 40.73 mJ of potential energy released splits into 38.66 mJ of Joule heating and 2.07 mJ of kinetic energy absorbed at impact. Integrating heating power every 1 ms during the lift gives 52.53 mJ. The external agent does 93.26 mJ of work, including 40.73 mJ to restore the initial height. This low-speed model neglects self-inductance and mutual coupling between slices, including transient decay after a stop.

## Al · 环还在上升，磁力可以向下吗？ / Can a rising ring feel a downward force?

打开 `#micro/reaction/13`，比较 15.8%、17% 和默认 **22.5%**。先看环的位置和速度，再看原线圈与环内电流的乘积。表中 F 是磁力，环离座后还受重力。 / In `#micro/reaction/13`, compare the ring’s upward velocity with the product of the two currents. F is magnetic force. Gravity also acts during flight.

| 进度 / Progress | 时间 / Time (ms) | 原线圈 / Primary (A) | 环流 / Ring (A) | F (N) | v (m/s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 15.8% | 9.00 | +9.27 | +209.9 | −0.478 | +0.652 |
| 17% | 10.00 | 0 | +402.9 | 0 | +0.628 |
| **22.5%** | 14.58 | −29.74 | +650.7 | +4.469 | +1.158 |
| 53% · 刚断电 / Just switched off | 40.00 | 0 | −173.3 | 0 | +2.207 |

第一个瞬间磁力向下，环仍靠惯性向上，速度正在减小。第二个瞬间原线圈电流过零，外磁通为零，感应电动势却很大。环流因自感滞后于电动势。第三个瞬间两股电流方向相反，环流与线圈在环处的径向磁场作用，产生向上的力。翻转激励会同时翻转两股电流，环的运动保持不变。

At 9 ms a downward magnetic force slows a rising ring. At 10 ms the primary current and applied flux cross zero while the induced emf is large. Self-inductance makes the ring current lag the emf. At 14.58 ms the currents have opposite signs. The ring current interacts with the radial component of the applied field to produce lift. Reversing the drive flips both currents and preserves the trajectory.

### 从交流到机械运动 / From AC to motion

用指定电流驱动原线圈。z 从环的初始位置算起，M 表示随高度下降的互感，Φ 是原线圈给环的外磁通。环的总磁链 λ 还要加上自感项。 / The primary current is prescribed. Height z starts at the seat. Mutual inductance M decreases with height. Applied flux Φ excludes the ring’s own flux, which enters total linkage λ.

- Iₚ = s A sin(ωt), M(z) = M₀ exp(−z/h), Φ = M(z) Iₚ
- ε = −dΦ/dt = −M dIₚ/dt + v Φ/h
- λ = L i + Φ, dλ/dt = −R i, L di/dt + R i = ε
- F<sub>z</sub> = i Iₚ dM/dz = −i Φ/h, P<sub>heat</sub> = R i²

在固定高度的正弦稳态下，环流相对电动势的滞后角 δ = arctan(ωL/R)。默认约 61.7°。相移使环流在一个周期内与原线圈电流反向的作用占优，出现向上的平均力。实际演示按 20 µs 步长计算两周期的运动、感应和反馈，包括高度变化引起的电动势。显示的 40 ms 平均磁力约 1.49 N，环重约 0.226 N。这里的 δ 是稳态参照。参见 [Tjossem 与 Cornejo，式 5–6](https://www.grinnell.edu/sites/default/files/documents/measurements_and_mechanisms_of_thomsoms_jumping_ring_0.pdf#page=2)。

For a sinusoidal steady state at fixed height, the current lags the emf by δ = arctan(ωL/R), about 61.7° by default. The lag weights the repulsive part of the cycle more heavily. The simulation integrates two cycles in 20 µs steps including motion and the resulting change in flux. The default pulse averages about 1.49 N of magnetic force against a weight of 0.226 N. The phase angle is a steady-state reference.

断电后，外场消失，环靠惯性继续上升，剩余环流以时间常数 L/R ≈ 5.91 ms 衰减，储存的磁能 ½ L i² 转为热。默认约 265 ms 到达 302 mm 高点。保持峰值电流 30 A，将电阻从 110 改为 220 µΩ，顶点降至约 132 mm。模型忽略空气阻力、铁芯饱和、磁滞和温升引起的参数变化。

After switch-off, the applied field vanishes. The ring coasts upward as the residual current decays with time constant L/R ≈ 5.91 ms. Magnetic energy ½ L i² becomes heat. The default apex is about 302 mm at 265 ms. Keep the peak drive at 30 A and double resistance to 220 µΩ. The apex drops to about 132 mm. Air drag, core saturation, hysteresis and temperature-dependent parameters are omitted.

## 参数与边界 / Parameters and limits

| 量 / Quantity | Nd | Al |
| --- | --- | --- |
| 质量 / Moving mass | 12 g | 23 g |
| 位置 / Geometry | a = 12 mm, 50 × 6 mm, z = +323 → −23 mm | h = 70 mm |
| 环电阻 / Loop resistance | 216 µΩ / 环 · per slice | 110–800 µΩ |
| 磁参数 / Magnetic terms | Φ₀ = 110 µWb | L = 0.65 µH, M₀ = 18 µH |
| 驱动 / Drive | g = 9.81 m/s² | 50 Hz, 0–32 A peak, 40 ms |
| 教学进度 / Teaching clock | 5–100% → 0–2.375 s | 5–53% → 0–40 ms, 53–100% → 40–600 ms |

开缝时，模型把跨越整圈的电流设为零。变化的外磁通仍可产生感应电动势。实物铜管在狭缝两边仍可形成局部回路，开缝管里依然可能有阻力。所有数值均由教学参数计算。两段馆藏实拍可以核对动作，不能据此标定场强、电流、落时和跳高。

A gap sets the full circumferential current to zero in this model. Changing applied flux can still induce an emf. A real slotted tube can support local eddies and residual drag. All numerical values come from illustrative parameters. The two recordings show the actions without calibrating field, current, fall time or jump height.

[模型源码 / Model](../../src/micro/induction157-model.js) · [实拍帧号、署名与文献 / Film frames, credits and studies](evidence157.md)
