# Ta · 电荷穿过了介质吗？ · Across the insulator?

在微观馆打开 **Ta → 介质电场**。停在 **47%**，点击左引线里的一个电子，缓慢拖至 54%。引线里电子仍在运动，群体平均位置却不再偏移。切回介质电场，拖过 **55%**。紫色位移电流指向左，琥珀色电场仍指向右。比较不同负载电阻，找出哪一种让初始放电电流更大，哪一种让余晖持续更久。

Open **Ta → Field** and pause at **47%**. Pick an electron in the left lead and scrub to 54%. Individual electrons still move while the group mean stays fixed. Switch back to Field and cross **55%**. The violet displacement current points left while the amber electric field still points right. Compare two load resistances. Which gives the larger initial current? Which sustains the glow longer?

## 同一开关，两种尺度 · One switch at two scales

| 教学进度 · Time | 宏观 · Bench | 微观 · Cutaway |
| --- | --- | --- |
| 0–8% | 开路，供电支路待接通。 / Open selector. | 无净电荷失衡。 / No excess charge. |
| 8–40% | 接直流源和串联电阻 R₀。 / DC supply through R₀. | 左端失去电子，右端得到电子，氧化层中的电场增强。 / The left side loses electrons, the right gains them and the field grows. |
| 40–55% | 切断供电，负载尚未接通。 / Both branches open. | 场能保留，两侧引线电流和位移电流均为零。 / Stored energy persists, with zero lead and displacement currents. |
| 55–100% | 改接负载 R，灯丝先亮后暗。 / Switch to load R. The filament warms then fades. | 引线电流和位移电流都反向，场强逐渐减小。 / Both currents reverse as the field decays. |

黑色条纹标明正端。真实器件有多孔钽阳极、氧化钽介质和阴极层。画面将一小片界面展开成平行板，放大氧化层和两侧引线，省略孔隙、阴极层细节与边缘场。参见 [KEMET 钽电容剖面，第 9 页](https://content.kemet.com/datasheets/KEM_T2055_T510_AUTO.pdf#page=9)。

The dark stripe marks the positive termination. The planar patch stands for a small region of the porous Ta anode, the Ta₂O₅ dielectric and the cathode. Oxide thickness and leads are exaggerated. Pores, cathode sublayers and fringe fields are omitted. See the [manufacturer's cross-section, p. 9](https://content.kemet.com/datasheets/KEM_T2055_T510_AUTO.pdf#page=9).

中央琥珀色箭头代表介质电场 E。在线性介质中，电位移 D = εE，通量对应极板上的自由电荷 Q。其变化率为位移电流 Iᴅ = dQ/dt。理想绝缘层内的传导电流始终为零。引线外的琥珀色箭头表示约定电流，青色箭头表示电子平均漂移方向。符号亮度提示极性和电荷变化，精确数值请读曲线。[MIT 介质与电位移，式 5.5.24](https://web.mit.edu/viz/EM/visualizations/notes/modules/capacitors.pdf#page=24) · [MIT 位移电流，第 12 页](https://ocw.mit.edu/courses/8-02-physics-ii-electricity-and-magnetism-spring-2007/efe23bc1e3763d8f54705a003601a6f9_presentati_w15d2.pdf#page=12)

Amber arrows between the plates indicate E. In the linear dielectric, D = εE. Its flux gives the free plate charge Q and its rate of change gives the displacement current Iᴅ = dQ/dt. Conduction through the ideal oxide stays zero. Outside each lead, amber shows conventional current and cyan shows electron drift. Sign brightness is qualitative. Read values on the graph.

## 计算与边界 · Model and limits

以左端为正端，初始视角向右的约定电流为正。设 b 为电源电压相对值，r = R/R₀，t 为教学时间。b 限于 0–1，r 限于 0.5–2。滑块改变整条曲线，支持相同进度比较。充电时间常数取 0.09。指数充放电采用 [MIT 8.022 第 9 讲](https://ocw.mit.edu/courses/8-022-physics-ii-electricity-and-magnetism-fall-2004/46de97e4978fc003565f683871741451_lecture9.pdf#page=4) 的理想 RC 电路解。

Positive current enters the left terminal and flows right in the initial view. The supply ratio b stays in [0, 1], and r = R/R₀ in [0.5, 2]. Each control recomputes the whole curve for comparison. The charge time constant is 0.09 in teaching time t. The discharge time constant is 0.09r.

| 量与单位 · Quantity and scale | 充电 · Charge | 保持 · Hold | 放电 · Discharge |
| --- | --- | --- | --- |
| v = V / Vₘₐₓ = Q / (CVₘₐₓ) | b[1 − exp(−(t − 0.08)/0.09)] | vₕ = v(0.40) | vₕ exp(−(t − 0.55)/(0.09r)) |
| I / (2Vₘₐₓ/R₀) | (b − v)/2 | 0 | −v/(2r) |
| U / (CVₘₐₓ²/2) | v² | vₕ² | v² |
| Pᵣ / (2Vₘₐₓ²/R₀) | 0 | 0 | v²/(2r) |

青色光点是每根引线中 72 个示踪电子。每一对随机扰动互相抵消，平均位移为 −0.92v 个绘图单位。电荷变化另用极板表面符号表示。示踪点的数量、散射频率和速度均不对应实测值。真实导体还需考虑费米统计。理想电容没有漏电和寄生电阻。终点允许有剩余电荷。灯丝按恒阻负载的功率和一阶热滞后绘制，热响应时间常数取 0.012。场景省略了灯丝电阻的温度依赖，亮度、时间与热量均未作器件标定。

The 72 tracers per lead use paired random fluctuations with mean displacement −0.92v in drawing units. Signs on the plates encode the accumulated charge separately. Tracer counts, scattering and speed are illustrative. Real conductors also involve Fermi statistics. The ideal capacitor omits leakage and parasitic resistance. Residual charge can remain at the endpoint. The filament visualizes constant-resistance load power through a first-order thermal lag of 0.012. Temperature-dependent resistance is omitted. Brightness, duration and heat are uncalibrated.

运行 `node tests/capacitor155.mjs` 验证两侧引线平均漂移、粒子边界、电量和能量积分、开关连续性、零偏压与逆向回放。 / Tests check drift in both leads, particle confinement, charge and energy integrals, voltage continuity, zero bias and reverse seeking.
