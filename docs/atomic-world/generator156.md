# Te · 有电压，为什么风轮停了？ / Voltage but no rotation?

打开微观馆 `#micro/reaction/52`，把进度停在 **46%**。保持 A 比 B 高 100 °C，只切换负载。先看风轮，再读底座上的两个数字。左边是红线相对蓝线的端电压，右边是**外部电阻收到的功率**。在开路和短路两种情况下，风轮都会停。切到[微观剖面](legs156.md)看看，哪一种还有净电流？

Pause **Te** at **46%** in `#micro/reaction/52`. Keep A 100 K above B and change only the load. The left readout gives the red terminal voltage relative to blue. The right gives power delivered to the external resistor. The rotor stops both with an open circuit and with a short. Which still carries net current? Check the [carrier view](legs156.md).

| 进度与负载 · Time and load | A / B (°C) | V (V) | I (A) | P (W) | 正面观察 · Front view |
| --- | --- | ---: | ---: | ---: | --- |
| 46% 开路 · Open | 130 / 30 | +5.08 | 0 | 0 | 停止 · Still |
| 46% 短路 · Short | 130 / 30 | 0 | +2.54 | 0 | 停止 · Still |
| 46% 匹配 · Matched | 130 / 30 | +2.54 | +1.27 | 3.23 | ↺ 逆时针 · Counterclockwise |
| 70% 匹配 · Matched | 80 / 80 | 0 | 0 | 0 | 停止 · Still |
| 91% 匹配 · Matched | 30 / 130 | −2.54 | −1.27 | 3.23 | ↻ 顺时针 · Clockwise |

默认参数下，模块内阻为 2 Ω，开路电压为每开尔文温差 50.8 mV。令负载电阻也为 2 Ω，端电压降到开路电压的一半，负载功率达到峰值。把进度拖过 **70%**，正面的白点会跟着叶轮减速、停下、反转。交换冷热端使电压和电流同时变号，所以乘积 P = VI 仍为正。电流正方向沿负载从右侧 p 端到左侧 n 端。红、蓝线固定标识端子，极性随温差改变。

At the default 2 Ω matched load, the terminal voltage is half the open-circuit value and power reaches its maximum for the imposed temperature difference. Follow the white dot through **70%**. As the hot and cold faces exchange places, voltage and current reverse together. Their product stays nonnegative. Positive current runs through the load from the right p terminal to the left n terminal. Wire colors identify terminals and stay fixed through reversal.

## 哪些来自实拍？ / What the footage shows

[Zhang 等，Movie S1](https://pmc.ncbi.nlm.nih.gov/articles/PMC12884802/) 展示通过光热建立温差带动黄色三叶风轮。馆内[实拍片段](../../src/evidence/52.mp4)开头风轮已在转动。叶片外形和运动模糊参考了这段画面。冷热互换、读数、启动和反转均由教学模型生成。片中环境声包含实验室底噪。

[Zhang et al., Movie S1](https://pmc.ncbi.nlm.nih.gov/articles/PMC12884802/) shows photothermal power driving a yellow three-bladed rotor. The [excerpt](../../src/evidence/52.mp4) begins with the rotor spinning. It informed the blade shape and blur. The model supplies the readings, startup and reversal. The original recording includes laboratory ambience.

- **装置**　为方便近看，陶瓷片之间放大展示 20 对串联热电腿。参数代表 127 对的等效模块。橙、蓝灯提示相对冷热，金属在这些温度下没有可见的热辐射辉光。
- **风轮**　转速大小正比于负载功率的平方根，转向表示电流方向。角度按教学时间积分，未引入电机的摩擦、启动阈值、反电动势或机械惯性。仪表读数按显示精度取整，极小功率可能显示为 0.00 W。
- **Bench**　The enlarged stack exposes 20 series-connected pairs. Electrical parameters represent a 127-pair module. Amber and blue lighting indicates relative temperatures. The metal is far below visible incandescence.
- **Rotor**　Speed indicates the square root of load power. Direction encodes current sign. The angle is integrated in teaching time. Motor friction, starting threshold, back EMF and inertia are omitted. Rounding can display tiny powers as 0.00 W.

运行 `node tests/generator156.mjs` 检查 40 条热电腿与 39 片铜桥的连通性、风轮间隙、转向、停转、温度灯和回放。 / Tests trace all 40 legs and 39 bridges and check rotor clearance, direction, stop conditions, temperature lighting and seek reproducibility.
