# 15.0 · 从宏观到微观 / Eight linked experiments

从实验剧场打开「微观世界」，可以在原来的时间点看同一个实验。直接从官网进来，画面会停在有代表性的时刻。八个按钮切换展项。两个视窗可以分别旋转、缩放，底部的时间轴一起走。再次点击已选中的观察按钮不会重置时间。

| 入口 | 可以亲手验证的问题 | 模型及证据 |
| --- | --- | --- |
| Mg · `#micro/reaction/12` | 选「慢看电子转移」观察镁和氧的形式收支，切到「氧的去向」，沿时间轴拖到余灰。 | [燃烧与岩盐型晶格](magnesium.md) |
| K · `#micro/reaction/19` | 在剧场投掷后暂停，切入双屏。先看两个水分子，再追踪 A、B 两个氢核。把爆闪与早期界面过程分开看。 | [金属与水](potassium.md) |
| Pb · `#micro/reaction/82` | 暂停一枚正在翻转的晶片，追溯到晶核。展开各层，比较 Pb 和 I 的数目。 | [冷却析晶](precipitate.md) |
| Sb · `#micro/reaction/51` | 在橙云里追踪一团颗粒。把较大团块的沉积与余粒的悬浮进行比较。 | [聚集和输运](precipitate.md) |
| Bi · `#micro/reaction/83` | 固定出液进度，改变膜厚和光线角度，观察晶面的反射色。 | [晶阶、干涉与晶格](bismuth.md) |
| Fe · `#micro/reaction/119` | 把两处探头放在不同深度，比较局部浸入史和铜沉积。 | [铁片析铜](redox.md) |
| Ag · `#micro/reaction/47` | 比较一份铜与两份银的得失电子数。 | [银树](redox.md) |
| Sn · `#micro/reaction/50` | 对比锌溶解和锡析出的数量关系。 | [锡晶](redox.md) |

The eight stops keep a common time coordinate within each experiment. The macro simulation, recorded evidence and microscopic diagrams are distinct views. A balanced equation constrains endpoints, while a diagram between endpoints is one possible visual correspondence. No trajectory, elementary pathway or reaction rate can be recovered from the video here.

## 两只时钟

**模型时间**。新五项的 0–10 秒是展览进度。模型按同一个归一化相位求值。底部曲线是模型中的发光、闪光、晶片生长、聚集或出液包络。左右两侧空间比例不同。切到「孤立物种」时看到的是孤立原子或离子档案，与凝聚态材料的局部电子结构有区别。Mg、K 默认减光，仍有明暗变化。涉及强光、突然响声和危险反应的内容仅用于虚拟观察。

**录像时间**。打开「实拍对照」，点击原速播放后，媒体时钟驱动微观图解。暂停后可按 −1 / +1 查看相邻帧。拖动模型会静音并选择最接近的录像帧，越出片段时会标注边界帧。慢放只改变教学时钟。播放器允许快速跳转时合并尚未解码的请求，最终停稳后以最后一次操作为准。录像中的杂音可能来自周围环境或器具。

| 馆内片段 | 对照范围 |
| --- | --- |
| [镁带正面](https://chemiedidaktik.uni-wuppertal.de/de/digitale-medien/videos-zu-klassischen-schulversuchen/allgemeine-chemie-i-anorganische-chemie/erdalkalimetallversuche-calcium-und-magnesium/) | 145 帧，现场音轨。亮区面积峰在第 71 帧，采样幅度峰在第 114 帧。燃烧器同样发光、发声。 |
| [钾遇水侧面](https://chemiedidaktik.uni-wuppertal.de/de/digitale-medien/videos-zu-klassischen-schulversuchen/allgemeine-chemie-i-anorganische-chemie/reaktion-mit-wasser-lithium-natrium-und-kalium/) | 220 帧，现场音轨。第 16 帧附近入水，第 22 帧初闪最亮，第 178 帧出现声音采样峰。模型的晚段爆闪以声音事件附近为参照，亮度与水花是模型表现。 |
| [黄金雨](https://commons.wikimedia.org/wiki/File:Golden_rain_demonstration.webm) | 258 帧，无声，片段开始时已有晶体。可核对转动、反光和沉降。 |
| Sb / Bi | 一张沉淀照片与三张独立的铋照片。各图拍摄条件不同。没有将照片补帧成视频，也没有添加现场声音。 |

上方录像图表以原片段的帧序绘制。金线为每帧灰度高于 236 的像素数，纵轴按该片段的最大值归一。青线为这一帧内的单声道采样峰值，纵轴下限 −60 dBFS。两者无法标定温度、能量或实际声压。钾片段的两个峰按帧起点相差 156/25 = 6.24 秒。这里显示的帧号从 1 开始，代码索引从 0 开始。可用 Python 3 和 FFmpeg 运行以下命令复核，传入 `--write` 会重新生成图表数据。

```sh
python3 tools/film/linked-peaks.py
```

[录像及许可目录](../../src/takes131/catalog.js) · [对照时钟](../../src/micro/reference.js) · [画面与音频测量脚本](../../tools/film/linked-peaks.py) · [验收记录](../VALIDATION.md)

## 往返与复现

- 从剧场进入，主画面暂停。点 × 保留进入前的位置。「回实验剧场看这一刻」把所选实验、进度和镜头交回剧场。示意光场、减光与薄膜试算留在微观展项内。
- 钾的落点和触水相位按实际手势重建。侧拍片段的早期对照随触水点移动，后期声峰仍在固定书签。对齐只用于比较事件。
- 直接链接定位到展项。抛掷、视角和播放位置保存在这次观察中，刷新页面会重新开始。要复现不同抛掷，请运行 [浏览器手势测试](../../tests/linked-gesture.mjs)。
