# Re 75 · 用温差测温 / Reading a Type C thermocouple

左边的 A 是两条钨铼合金丝的焊点。右边的 B 有两个绝缘、等温的参考接点，接到同种引线上。仪表读上支 W–5%Re 相对下支 W–26%Re 的电压，百分数为铼的质量分数。A 较热时指针向右。互换两端温度，指针向左，仪表引线的接法保持不变。

A is the welded junction. B comprises two electrically isolated contacts at one reference temperature with identical leads to the meter. The reading is the upper arm (W–5% Re) relative to the lower (W–26% Re), by mass. A hotter weld gives a positive reading. Swapping the temperatures reverses polarity without rewiring the meter.

## 四个观察点 / Four comparisons

| A / °C | B / °C | V / mV | 观察 / Observation |
| ---: | ---: | ---: | --- |
| 1400 | 100 | +23.704 | 25.155 − 1.451 |
| 100 | 1400 | −23.704 | 互换冷热端 / Reversed gradient |
| 1000 | 0 | +18.260 | 温差 1000 K / 1000 K span |
| 1400 | 400 | +18.423 | 同温差，高温区 / Same span at higher temperatures |

- **同温或同材质**。两端等温时，即使炉腔都在发光，指针也归零。将下支换成与上支相同的均质合金，两条路径的贡献相消，保留温差也读零。该对照下，E(A) 和 E(B) 都表示同材质配对相对 0 °C 的差分值。
- **沿程电势**。拖动两条导线之间的游标。也可用 Tab 聚焦读数，方向键移动 1%，Home / End 到达两端。两道环代表一对虚拟测点。游标显示假如在这里同时截取两条导线、接入等温参考端会读到的电压。它不会把导线短接，也不会改变宏观仪表的接线。
- **追踪**。点选一颗亮点，观察随机折返。理想开路下，热驱动的电流贡献与电化学势梯度产生的反向贡献互相抵消。每臂的平均净漂移为零，稳态电流和输出电功率均为零，仍可存在热流。
- **Equal or identical.** Either an isothermal pair or identical homogeneous wires read zero. Two glowing furnaces can give a zero reading.
- **Profile.** Drag between the wires or focus the readout and press the arrow keys, Home or End. Each ring is a virtual tap at a common position. The reading answers what the pair would measure if terminated there. The meter itself remains connected at B.
- **Track.** Select a bright point to follow a fluctuating trajectory. At ideal open circuit the thermal and opposing electrochemical contributions cancel. Mean charge flow and delivered electrical power vanish even when heat is flowing.

## 计算与依据 / Model and evidence

1. 温度梯度沿两根导线分布，热电压由两种材料的不同响应累积而成。[NIST 热电偶工作原理](https://www.nist.gov/pml/sensor-science/thermodynamic-metrology/mercury-thermometer-alternatives/mercury-thermometer-5)
2. 取 [OMEGA C 型分度表第 1–2 页](https://assets.omega.com/resources/thermocouple-ref-tables-c-c.pdf) 中 0–1600 °C 的 17 个 100 °C 整点，以分段三次 Hermite 插值求 0 °C 参考下的毫伏数 F(T)。斜率在内部用五点中心差分，端部用相邻四点三次式的导数。原表每 10 °C 的 161 个节点对照中，F 最大绝对偏差约 1.031 µV，节点两两相减最大偏差约 1.954 µV。此值仅描述插值与已舍入表值的差异，不代表真实仪表精度。
3. 表读数 V = F(Tₐ) − F(Tᵦ)。已知 B 的温度时，V 加上 F(Tᵦ) 可还原 F(Tₐ)，再反查温度。[NI 的参考端补偿说明](https://www.ni.com/en/shop/hardware-portfolio/daq-sensor-io/temperature/temperature-sensors-thermocouples-thermal-testing.html)
4. 游标位置 x 从 0 到 1，示意温度取 T(x) = Tₐ + x(Tᵦ − Tₐ)。两支路间累积读数为 F(Tₐ) − F(T(x))。该分度表只提供合金对的响应，不能单独推断某一支路的绝对塞贝克系数或电子净迁移方向。
5. 每支路的 72 个示踪点以成对反向涨落抵消平均位移，回放、拖动与倒放使用同一条随机轨迹。反射边界仅界定取样段。晶格点的抖动随温度增强。微观色标、振动、时间和轨迹为示意，未拟合晶体相、电子速度分布和散射率。炉腔亮度不作辐射测温使用。
6. C 型裸丝适合真空或惰性环境，高温下应避免氧化气氛。极高参考温度采用理想耐高温等温引出模型，常温接线端和普通补偿导线并非可工作到 1600 °C。此展项仅用于教学。

The [OMEGA Type C table](https://assets.omega.com/resources/thermocouple-ref-tables-c-c.pdf) supplies 17 numerical knots for F(T) at a 0 °C reference, limited here to 0–1600 °C. A cubic Hermite interpolant gives V = F(Tₐ) − F(Tᵦ) in mV. Across 161 tabulated points every 10 °C the largest absolute discrepancy was about 1.031 µV for F and 1.954 µV for pairwise differences. These figures describe interpolation against rounded table values only.

The profile assumes a linear temperature gradient. The tap reads F(Tₐ) − F(T(x)). Each arm has 72 tracers with paired fluctuations and reflecting sampling boundaries. Site vibrations, scattering, glow and timing are illustrative. Bare Type C wire requires a suitable environment such as vacuum or inert gas. Very hot reference contacts are idealized. The simulation is for education only.

## 验证 / Checks

`node tests/couple156.mjs` 检查分度表抽样、单调性、极性、同温和同材质归零、游标压差、群体零漂移、乱序回放、指针与配置恢复。
