# 15.6 · 有电压，风轮为什么不转？ / Voltage, but no rotation?

两台仪器都利用塞贝克效应。温度梯度驱动载流子重新分布，电荷分离又产生反向作用。不同材料对同一温度梯度的响应不同，两条路径之间就可能测出电压。**Te** 给外电阻供电，**Re** 让电路保持开路，测出热电势。参见 [Stanford EE 323 第 4 页](https://poplab.stanford.edu/files/pisa/L9_TEs.pdf#page=4)。

Both exhibits use the Seebeck effect. A temperature gradient redistributes charge. The resulting electrical response opposes that motion. Dissimilar materials can develop different voltages across the same temperature interval. **Te** delivers power to a resistor. **Re** measures the difference with an ideal open circuit.

## Te · 让风轮停两次 / Stop the rotor twice

在 `#micro/reaction/52` 选择「稳态」到 **46%**。保持 A 在上、130 °C，B 在下、30 °C。只改负载，先比较两次停转。切到「输运分解」，观察哪次仍有净输运。下表为模型预期，正电压指右侧 p 端相对于左侧 n 端为正。

At **46%** in `#micro/reaction/52`, choose **Steady** and **Balance**. Keep the top face A at 130 °C and the bottom face B at 30 °C. Change only the load. Compare the two stops and find which one still carries current. These model values use the right p terminal relative to the left n terminal.

| 条件 / Setting | V | I | 负载功率 / Load power | 剖面 / Cutaway |
| --- | ---: | ---: | ---: | --- |
| 开路 / Open | +5.08 V | 0 A | 0 W | 热驱动与电响应抵消，仍有热传导。 / Electrical drift balances thermal diffusion. Heat still conducts. |
| 短路 / Short | 0 V | +2.54 A | 0 W | 净输运最大，内阻仍发热。 / Largest net transport. Internal Joule heating persists. |
| 匹配 / Match · 2 Ω | +2.54 V | +1.27 A | 3.23 W | 两腿多数载流子净向下，负载电流向左。 / Both populations move down on average. Load current flows left. |
| 保持匹配，选择「反转」 / Match, then Reverse | −2.54 V | −1.27 A | 3.23 W | 两腿净运动向上，负载电流向右。 / Both populations move up on average. Load current flows right. |

回到匹配负载，点选一颗电子，再按「换侧」追踪空穴。以 ¼ 倍速播放，冷热端在 **55%** 开始互换，**70%** 等温，**85%** 完成反转。单个粒子可以折返。正温差时 n 腿电子净向下，常规电流向上。p 腿空穴净向下，常规电流也向下。两腿在上端串接，热流并行。详见[载流子剖面](legs156.md)和[风轮与仪表](generator156.md)。

Return to **Match**, pick an electron and use **Other side** to track a hole. Play at ¼ speed. The faces start swapping at **55%**, meet at **70%** and finish exchanging temperatures at **85%**. A single tracer can double back. With A hotter, negative electrons in the n leg and positive holes in the p leg both move down on average. Conventional current runs up the n leg and down the p leg. The legs are electrically in series and thermally in parallel.

### 电功率来自哪里？ / Where does the power come from?

模块采用恒定参数，127 对碲化铋基热电腿串联，α = 50.8 mV/K，内阻 Rᵢ = 2 Ω，热导 K = 0.8 W/K。ΔT = Tₐ − Tᵦ。固定非零温差，沿小曲线拖动电阻 Rₗ。最大电功率出现在 Rₗ = Rᵢ，此条件只优化功率。参见 [Stanford EE 323 第 34 页](https://poplab.stanford.edu/files/pisa/L9_TEs.pdf#page=34)。

The model uses constant properties for 127 pairs of legs based on bismuth telluride in series. At fixed nonzero ΔT, drag the load along the small curve. Matching the load to the internal resistance maximises power. The efficiency has its own optimum.

- V<sub>oc</sub> = α ΔT, I = V<sub>oc</sub> / (Rᵢ + Rₗ), V = V<sub>oc</sub> − I Rᵢ, P = VI = I² Rₗ.
- Q̇<sub>h</sub> = K |ΔT| + α T<sub>h</sub> |I| − I² Rᵢ / 2
- Q̇<sub>c</sub> = K |ΔT| + α T<sub>c</sub> |I| + I² Rᵢ / 2
- P = Q̇<sub>h</sub> − Q̇<sub>c</sub>, η = P / Q̇<sub>h</sub> for Q̇<sub>h</sub> > 0, η ≤ 1 − T<sub>c</sub> / T<sub>h</sub>.

T<sub>h</sub>、T<sub>c</sub> 取当下热端和冷端的绝对温度，单位 K。两端热功率由热传导、载流子携热和均分的内部焦耳热组成。默认稳态从热端取约 104.40 W，向冷端排约 101.17 W，外电阻得到约 3.23 W。能量条的绿色部分约占 3.09%，金线是卡诺上限约 24.8%。等温时没有输入热流，界面用零填充。每一刻都按给定端温求稳态，忽略器件热容和接触损耗。

Use kelvins for the instantaneous hot and cold temperatures. Heat rates include conduction, Peltier transport and half of the internal Joule heat at each end. At the default plateau, roughly 104.40 W enters and 101.17 W leaves as heat. The resistor receives 3.23 W. Green marks the electrical share of 3.09% and gold the Carnot bound of 24.8%. With no heat input the bar is empty. Each frame assumes steady operation at prescribed end temperatures, neglecting thermal inertia and contact losses.

## Re · 保持温差，平移温区 / Same span, different readings

在 `#micro/reaction/75` 选择「读数」到 **71%**。上支为 W–5%Re，下支为 W–26%Re。以 0 °C 为参考，查两种合金配对的分度函数 E(T)。仪表读上支相对下支的电压 V = E(A) − E(B)。A 为焊点，B 是两个等温参考接点。[OMEGA C 型分度表](https://assets.omega.com/resources/thermocouple-ref-tables-c-c.pdf)在此只插值使用 0–1600 °C 范围。

At **71%** in `#micro/reaction/75`, choose **Read**. The upper wire is W–5% Re and the lower W–26% Re. A is the weld and B the pair of isothermal reference contacts. The voltmeter reads upper minus lower. Subtract two values from the Type C response E(T) referenced to 0 °C. The simulator interpolates over 0–1600 °C.

1. **锁定对照 / Pin curve**　1400 °C 与 100 °C 得 25.155 − 1.451 = **23.704 mV**。 / At 1400 °C and 100 °C the reference subtracts 1.451 mV.
2. **平移温区 / Shift both**　1300 °C 与 0 °C 仍相差 1300 K，读数变为 **23.520 mV**。分度曲线斜率随温区变化。 / At 1300 °C and 0 °C the same span yields **0.184 mV less** because the slope varies with temperature.
3. **恢复后互换 / Restore, then swap**　读数为 **−23.704 mV**。再选「相同合金」，读数归零。 / Exchanging temperatures reverses the voltage. Choose **Same alloy** to cancel both paths.
4. **沿程电势 / Profile**　回到异种合金，拖动游标，从焊点的零读到末端的表值。两处虚拟测点不改变接线。 / Return to **Type C** and drag the probe from the weld to the reference. The virtual tap leaves the circuit open.

两条合金丝各有 72 个电子示踪点。即使指针偏转，理想开路下的净电流仍为零。沿程图假定温度线性变化，分度表仅给出合金对的响应。读数用于教学，不能用来校准仪表。参见[分度插值与游标定义](couple156.md)。

Each arm has 72 electron tracers. The ideal meter draws no current even with a deflected needle. The profile assumes a linear temperature gradient. The reference data describe the alloy pair. The readings are for education only.

## 对照与证据 / Comparing runs and evidence

时间轴实线表示有符号的电压，虚线为 Te 负载功率或 Re 的 E(A)。Te 的功率使用独立刻度。「锁定对照」保留原电压曲线，同一进度下显示当前值减原值。改变参数会重算整个过程。示踪轨迹、亮度和时间按教学需要缩放。

The solid trace is signed voltage. The dashed trace is load power on a separate scale for Te, or E(A) for Re. **Pin curve** preserves the original voltage trace. Differences compare the new settings with the original ones at the same teaching time. Each edit recomputes the run. Paths, brightness and time are illustrative.

[Te 实拍来源与许可](../ASSETS.md) · [图版与导览 / Plates and tours](../../press/linked156/README.md) · [验证方法 / Verification](../VALIDATION.md)

Te 的独立实拍片段开始时风轮已经旋转。启动、反转、功率和 Re 热电偶均为模拟。 / The rotor is already spinning at the start of the separate Te excerpt. Startup, reversal, load readings and the Re thermocouple are simulated.
