# Te · 两条腿里的电荷往哪走？ / Which way do the carriers go?

打开 `#micro/reaction/52`，把进度停在 42%。上方是相连的 A 端，下方是分成两片的 B 端。正向观察时左腿是 n 型，主角为蓝色电子 e⁻。右腿是 p 型，金色空穴 h⁺ 表示电子缺位。它们构成一对热电腿。全模块的电压来自多对串联，图中只剖开一对示意。

Open `#micro/reaction/52` at 42%. The upper contact joins the two legs at A. The two terminals at B connect through a load. The model exposes one representative pair in a module with many pairs electrically in series. Blue electrons dominate the left n-type leg. Gold holes represent electronic vacancies in the right p-type leg.

## 先猜方向，再看箭头 / Predict the arrows

| 条件 | 看载流子 | 看电路 |
| --- | --- | --- |
| 上热下冷，接有限正电阻 | 两种多数载流子分别在各自的腿中净向下。 | n 腿常规电流向上，p 腿向下。下方右端电势较高，常规电流经负载从右向左。 |
| 保持温差，改成开路 | 两种输运贡献相互抵消，随机散射仍在继续。 | 端电压达到开路值。常规电流和负载功率都为零。 |
| 保持温差，改成理想短路 | 反向贡献在此对称模型中为零，净输运最强。 | 端电压与外部负载功率为零。电流最大，内部仍会产生焦耳热。 |
| 反接冷热端，保持同一有限正电阻 | 两腿的净运动都换向，单条轨迹仍可短暂折返。 | 电压和电流反号。理想模型里同样大小的温差给出相同的电阻功率。 |

With A hotter and a finite positive load, electrons and holes both move downwards on average in their separate legs. The n-leg conventional current points up and the p-leg current points down. The right terminal is positive relative to the left, so load current flows right to left. Reverse the gradient and both voltage and current reverse while resistive power stays positive. At open circuit the current vanishes. With a perfect short the terminal voltage vanishes. Both deliver zero external electrical power.

## 箭头如何计算 / What drives the arrows?

青绿色表示常规电流，金属桥上移动的亮点是方向标记。蓝色与金色外箭头分别表示两类载流子的净输运。在分解视图中，每条腿里的橙色箭头表示温差引起的输运趋势，紫色箭头表示电势建立后对它的抵消。它们分解的是群体通量，不能把单个电子拆成沿不同箭头运动的两部分。紫色表示对载流子运动的贡献，电子带负电，电子的电漂移与电场反向。

Green denotes conventional current. Moving lights along the metal links are current markers. Blue and gold outer arrows show the net motion of the two carrier populations. Orange and violet resolve the contributions of thermal diffusion and opposing electrical drift. Violet gives the drift contribution to **particle motion**. For electrons this points against the electric field.

约定由 A 到 B 为正方向，ΔT = Tₐ − Tᵦ，V 为右端相对于左端的电压，α 为模块的总塞贝克系数，Rᵢ 为内阻。对称等效模型把 ΔT / 140 K 和 −V / (α × 140 K) 分别画成两种贡献。相加得 I Rᵢ / (α × 140 K)。开路时 V = αΔT，它们正好抵消。短路时 V = 0。以上分解假设两腿参数对称、材料系数恒定并忽略接触电阻，真实器件中各处电化学势梯度需要单独求解。

Take A to B as positive and define V as the right terminal potential relative to the left. In the symmetric model the normalized contributions are ΔT / 140 K and −V / (α × 140 K). Their sum is I Rᵢ / (α × 140 K), with total module Seebeck coefficient α and internal resistance Rᵢ. This decomposition assumes constant coefficients, symmetric legs and ideal contacts. Local electrochemical potential gradients can differ in real materials.

## 运动与证据 / Motion and evidence

- 每条腿中 80 个示踪点，采用带散射的随机飞行。成对的纵向涨落互相抵消，让平均位移严格跟随净通量的时间积分。左右支路的迁移率差异和实际速度尺度均省略。散射随机数在改变负载时保持一致，便于对照。
- 纵向采用周期取样。代表性轨迹越出视野后会从另一边补入，轨迹线在边界断开。金属接点处没有画出电子与空穴的产生和复合。晶格线、振动、端面温度色与负载辉光均为放大示意。
- `node tests/legs156.mjs` 检查 6,015 帧、962,400 个位置，逐腿验证位移、瞬时方向、回放与开路抵消。
- Each leg has 80 tracers. Paired fluctuations cancel so the mean unwrapped displacement follows the time integral of net transport. Scattering samples stay fixed during load comparisons. Longitudinal periodic sampling replenishes tracers at the boundary and breaks the trail. Contact processes, absolute speeds and mobility differences are omitted. The grid, vibration and glow are illustrative.

[Stanford · Thermoelectrics, slide 10](https://poplab.stanford.edu/files/pisa/L9_TEs.pdf#page=10) 展示 n、p 两腿的多数载流子与温差。
[Northwestern · Thermoelectric materials](https://thermoelectrics.matsci.northwestern.edu/thermoelectrics/) 解释冷端积累电荷与反向作用。
[Northwestern · Engineering](https://thermoelectrics.matsci.northwestern.edu/thermoelectrics/engineering.html) 解释负载电压、内阻与输出功率。
