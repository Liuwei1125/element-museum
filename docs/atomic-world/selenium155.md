# 硒 · Amorphous selenium under bias

选 **Se → 光电导**，先把时间拉到 47.5%。停住画面，反接偏压。红色表针越过零刻度，电子和空穴各自的漂移方向同时翻转。把偏压归零，亮斑下仍有光生电子和空穴，电流表却停在零。再恢复偏压，拖到 66%。光源已灭，表针为什么还没回到暗态？

Choose **Se** and pause at 47.5%. Reverse the bias. The needle crosses zero and both drift directions flip. At zero bias, light still creates carriers, yet the meter reads zero. Restore the bias and scrub to 66%. The source is off. Why does the meter still read above its dark baseline?

## 读图 · What to watch

| 视图 · View | 观察方法 · Observation |
| --- | --- |
| 群体 · Ensemble | 蓝色 e⁻ 逆电场漂移，琥珀色 h⁺ 顺电场漂移。两者形成同向常规电流。箭头表示平均方向，单条轨迹仍会折返。 / Blue e⁻ drift against the field, amber h⁺ along it. Both drive conventional current in the same direction. Individual paths can double back. |
| 追踪 · Trace | 在约 35% 至 62% 追踪第 1 对，或点选画面中的载流子。亮线标出共同出生位置。上下层区分导带和价带，横向坐标才表示沿薄膜的位置。 / Follow pair 1 from about 35% to 62%, or pick a carrier. The connector marks a common origin. Vertical separation distinguishes conduction and valence states. Horizontal displacement represents motion along the film. |
| 空穴 · Vacancy | 在 12% 至 16% 观察一个电子受激。以慢速播放至 70%，相邻价电子依次补位，空位向相反方向移动。72% 至 76% 演示一次局域复合，补回空位的电子可以来自别处。 / At 12–16%, follow an excitation. Play slowly to 70% and watch each neighbouring electron leave a vacancy in its wake. A local recombination event at 72–76% can involve another electron. |

## 模型 · Model

薄膜的两个电极由仪表内的偏压源驱动。横向正方向向右。假设接触对称、无内建场、低注入，电场均匀。取固定总通量的光斑，移动光斑只改变产生位置。强度调节改变总通量。无偏压时模型忽略局部扩散引起的端电压。该展项演示光电导，不能据此推断太阳能电池的开路电压。

An internal bias drives two lateral contacts. Right is positive. We assume symmetric contacts, no built-in field, low injection and a uniform field. Moving the spot redistributes a fixed photon flux. The intensity control changes that flux. We neglect any terminal photovoltage from local diffusion. A photovoltaic cell would require different boundary conditions.

- 归一化时间为 0 至 1，光强 L 在 9% 至 15% 线性上升，在 60% 至 66% 线性下降。平均过剩载流子密度 D 满足 `τ dD/dt = L − D`，初值为零。关灯后剩余载流子逐渐复合，按指数衰减。时间常数 τ = 0.127 是展项的无量纲选择。 / Normalized illumination ramps up at 9–15% and down at 60–66%. The first-order response starts at zero and decays exponentially after switch-off. The time constant is in exhibit units.
- 电流表按 `I = E [0.025 + 0.975 (0.22 D + 0.78 D)]` 偏转。方括号中依次为暗态、光生电子和光生空穴的贡献，源自 `Δσ = e (μₙ Δn + μₚ Δp)` 且假定 `Δn = Δp`。比例为教学取值。 / Current sums a dark term and two photoconductive contributions. Carrier weights illustrate the higher hole mobility commonly reported for a-Se. No absolute mobilities, amperes or measured device times are inferred.
- 144 个编号供抽样追踪。示例轨迹在偏移的随机游走中散射，抵达接触处或观察窗口结束时消失。追踪终止不代表分开的两个载流子彼此远程复合。曲线由解析模型计算，独立于抽样噪声。空穴特写的一排占据态简化了非晶结构，步频用于教学。 / The 144 IDs sample trajectories. Biased random walks end at a contact or at the end of a sampling window. A trace ending does not imply distant partners recombine with each other. The meter uses the analytic ensemble response. The vacancy row abstracts occupancy in a disordered solid and uses a teaching cadence.

## 依据与边界 · Sources and limits

- [Sensors · Development of an Amorphous Selenium-Based Photodetector Driven by a Diamond Cold Cathode](https://www.mdpi.com/1424-8220/13/10/13744) 提供非晶硒的光电响应实验依据。展台采用独立设计的横向电极与指针表。 / Experimental photodetection in a-Se. This exhibit uses an original lateral geometry and analogue meter.
- [Photon counting performance of amorphous selenium and its dependence on detector structure](https://pmc.ncbi.nlm.nih.gov/articles/PMC6206442/) 用于核对两类载流子迁移率的相对大小。该文研究 X 射线探测器，展项未移用其绝对数值。 / Used for the mobility ordering only. The detector studied there operates with X-rays.
- [MIT 6.730 · Motion of Valence Electrons (and Holes), p. 5](https://ocw.mit.edu/courses/6-730-physics-for-solid-state-applications-spring-2003/02253b73e484d0eefb0b2d8171506600_lecture_23.pdf#page=5) 说明空位与价电子的反向移动。 / Illustrates vacancy motion opposite to that of valence electrons.
- [Modeling Dark Current Conduction Mechanisms and Mitigation Techniques in Vertically Stacked Amorphous Selenium-Based Photodetectors](https://pmc.ncbi.nlm.nih.gov/articles/PMC9119575/) 讨论注入、陷阱和界面对真实器件的影响。展项省略多时间尺度俘获、空间电荷与强场雪崩。 / Real interfaces and traps complicate the response. The exhibit omits dispersive trapping, space charge and avalanche gain.

验证 · Verification — `node tests/selenium155.mjs`
