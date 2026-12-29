# 15.7 · 两台实验仪器 / Reading the two instruments

[微观联动与计算示例 / Linked examples](linked157.md) · [实拍与测量边界 / Footage and evidence](evidence157.md)

## Nd · 双管同步落磁 / Twin drop tubes

在 `#lab/Nd` 点右侧磁体。两副夹钳同时松开，左侧绝缘管中的磁体先落到接盘。前面板的蓝、橙读数分别对应左、右**磁体中心**的高度。两个管口分别在 0 和 300 mm，夹持时读 323 mm，落到接盘时读 −23 mm。红色标记为北极，蓝色为南极。

Tap the right magnet in `#lab/Nd`. Both gates release together. The magnet in the insulating tube on the left reaches its catcher first. Cyan and amber track the **centres** of the left and right magnets. The mouths are at 0 and 300 mm. The release and catch positions are 323 and −23 mm. Red marks north and blue marks south.

在 `#micro/reaction/60` 移动探测截面，管外金色虚线会跟随移动。闭合铜管的宽琥珀色观察窗是透视效果。切换开缝时，沿管轴出现一条贯穿管壁的窄缝。模型在此时只考虑整圈通路被切断，忽略实际缝边的局部涡流。尝试向上提拉再悬停，两条吊线表示外部约束，两侧磁体按照相同的位置指令运动。

Move the probe in `#micro/reaction/60` and watch the dashed gold index follow. A broad amber window reveals the inside of the intact copper pipe. Switching to the slit pipe exposes a narrow through-cut along its length. The model omits local currents near the cut edges. In lift and hold modes the tethers indicate an external constraint. Both magnets follow the same prescribed motion.

## Al · 汤姆孙跳环 / Thomson’s jumping ring

在 `#lab/Al` 按下右下方的开关。蓝色读数为环相对静止位置的升高量，橙色读数为**初级线圈瞬时电流**，精确显示到 0.1 A。开关灯亮表示驱动脉冲正在进行，期间电流会多次过零。正向电流从红端进入，沿绕组向下到蓝端，从上方观察为逆时针方向。

Press the lower-right switch in `#lab/Al`. Cyan shows the ring’s rise from its seat. Amber shows **instantaneous primary current**, rounded to 0.1 A. The switch stays lit throughout the pulse, including zero crossings. Positive conventional current enters at the red terminal and winds down towards blue, counterclockwise when viewed from above.

在 `#micro/reaction/13` 对比闭合环与开口环。默认驱动为 50 Hz 的两个周期，共 40 ms，在回放进度 5% 至 53% 之间慢放。闭合环在断电后还能靠惯性上升。开口环的两端留有可旋转查看的间隙，即使初级线圈有电流，开口环也留在底座上。模型只计算轴向运动，假定铝环同轴落回座面。

Compare closed and cut rings in `#micro/reaction/13`. Two 50 Hz cycles occupy 40 ms of physical time, stretched across 5% to 53% of playback. The closed ring can still rise after the drive stops. Orbit to inspect the cut ends of the open ring. The primary still carries current while the open ring stays seated. The model constrains motion to the axis and assumes a coaxial return.

## 尺度与复验 / Scale and verification

两台仪器均为教学重建。为便于观察，径向尺寸、零件厚度和时间经过缩放。可见线圈匝数仅用于表现绕向。长度刻度与屏幕读数直接取自同一计算模型，显示值经过舍入。馆藏实拍可供比对动作顺序。

Both instruments are teaching reconstructions. Radial dimensions, thicknesses and time are scaled for visibility. The visible turns illustrate winding direction. The scale and the rounded panel readings share the same numerical model. Use the films to compare the sequence of events.

`node tests/bench157.mjs` 检查两种开口、绕线方向、夹具与吊线、指示器、参数回传和倒序拖动。
Run `node tests/bench157.mjs` to check the two through-cuts, winding direction, gates and tethers, indicators, settings transfer and reverse seeking.
