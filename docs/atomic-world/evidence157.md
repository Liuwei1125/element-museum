# 15.7 · 实拍能告诉我们什么？ / What can the films tell us?

两段馆藏视频均为每秒 24 帧的无声节选。以下帧号从 0 开始，时间从节选开头算起，按帧起点四舍五入。对照时先找动作，再读模型。实拍没有同步电学测量，教学时间也会放慢。

Both excerpts are silent at 24 fps. Count from frame 0. Times below refer to the start of each frame within the excerpt. Compare events by eye. The clips have no synchronized electrical measurements, and the simulation can stretch time.

## Nd · 铜管慢落 / Falling magnet

[馆藏片段 / Excerpt](../../src/witness/60.mp4) · [原片与署名 / Source](https://commons.wikimedia.org/wiki/File%3AWhat_can_you_do_with_a_Neodymium_magnet_and_a_copper_pipe-.webm) · [爱荷华大学管材对照 / University of Iowa](https://instructional-resources.physics.uiowa.edu/5k2025-lenzs-law-tubes-and-magnets)

- **54 → 62 → 72 → 90**（2.25 → 2.58 → 3.00 → 3.75 s）。沿管轴看银色磁体。它从指间滑进管口，亮面逐渐下沉，后被靠镜头一侧的管壁遮挡。单管俯拍没有提供双管同时释放的计时基准。
- **Look down the bore.** The fingers release a silver magnet. Its bright face recedes and the near wall obscures part of it. The film shows one tube, so the two-lane race has no timing calibration from this shot.

选定管壁上一截。磁体靠近和远离时，这一截的磁通变化率会反号。以低速、忽略自感的闭合环为例，电流随之反转，前方排斥与后方吸引都阻碍下落。接近终速时向上磁力近似平衡重力，机械能仍在转化为热。轴向开缝会打断整圈通路，真实管壁仍可沿缝边形成局部回路。参见 [Levin 等的制动模型](https://users.manchester.edu/facstaff/gwclark/PHYS301/AJP%20Articles/AJP%20EM%20Braking%20Simple%20Quantitative%20Model.pdf#page=2) 与 [Cherkassky 等的开缝管测量](https://inspirehep.net/files/ae0ee07ceea2b0a3db8f1f79594aa659#page=20)。

At a fixed slice of the wall, the flux derivative changes sign as the magnet passes. In the low-speed, resistive-loop approximation, current reverses there. Repulsion ahead and attraction behind both oppose the fall. Near terminal speed, drag balances weight while mechanical energy still becomes heat. An axial slit interrupts the full circular path. Currents can still close along the edges of the slit.

## Al · 汤姆孙跳环 / Thomson’s jumping ring

[馆藏片段 / Excerpt](../../src/witness/13.mp4) · [原片与署名 / Source](https://commons.wikimedia.org/wiki/File%3APH_EM_IN_DEMO_70016A_V0526_Thompson_Jumping_Ring_AC_Part_1.webm) · [西蒙菲莎大学闭环与开环演示 / Simon Fraser University](https://www.sfu.ca/physics/demos/demos-experiments/jumping-rings-surrey.html)

- **69 → 74 → 79 → 84 → 87**（2.88 → 3.08 → 3.29 → 3.50 → 3.63 s）。环还在底座上，随后跃过铁芯，在顶点附近倾转，落向手心，被演示者接住。离座时有运动模糊。片中没有环落回底座的镜头。
- **Watch the ring clear the core.** From the seat it rises, tilts near the apex and descends into the demonstrator’s hand. Motion blur limits launch timing. The catch ends this flight before the ring could return to the base.

穿环磁通的变化产生感应电动势。闭合环的自感使环流滞后于电动势。环流与铁芯附近的径向磁场共同产生轴向力。瞬时力可以反向，向上的平均力能使环获得向上动量。开缝后不再有贯通整环的持续环流。每秒 24 帧的画面不能分辨工频周期内的电流换向。相位与力的依据见 [Tjossem 与 Cornejo 的测量，式 5–6](https://www.grinnell.edu/sites/default/files/documents/measurements_and_mechanisms_of_thomsoms_jumping_ring_0.pdf#page=2)。

Changing flux induces an emf. Self-inductance delays the closed ring’s current relative to that emf. The current interacts with the radial field near the core to produce axial force. Its instantaneous direction can reverse while the cycle average provides lift. A gap prevents sustained current around the circumference. The 24 fps footage cannot resolve current reversals within a mains cycle.

## 署名与声音 / Credits and sound

- **Nd** · Avichal Sharma，原页另致谢 HedgehogTH / additional credit on source page to HedgehogTH. 19.60–25.00 s. [独立碰撞声 / Separate impact audio](../../src/witness/mic60.mp3) 来自同片 23.38–23.96 s，混音后转为单声道 MP3。The 0.58 s mono mix captures contact. The sound gives no direct measurement of eddy currents.
- **Al** · UniServeScienceVIDEO. 202–208 s. 原片含课堂讲解，馆藏节选未附独立起跳原声。The original includes classroom speech. No isolated launch recording accompanies the excerpt.
- [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · 两片均经节选、调整画幅、静音和 MP4 转码。Both clips were trimmed, resized or cropped, muted and encoded as MP4. [逐项清单 / Asset manifest](../media-manifest.json)
