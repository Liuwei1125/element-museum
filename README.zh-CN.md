<p align="center"><a href="README.md">English</a> · 简体中文</p>

[![元素博物馆 · 铋的阶梯晶体，点击进入展馆](press/kit/zh.jpg)](https://liuwei1125.github.io/element-museum/zh/)

# 元素博物馆

**一张可以走进去、也可以带走的三维元素周期表。** 转动铋晶，观察一束光怎样掠过晶阶。提起铁片，看铜层留下的水线。把转瞬即逝的水花停在半空。118 种元素、119 项互动演示和一间科学摄影室，都能在浏览器里探索。

[**进入博物馆 ↗**](https://liuwei1125.github.io/element-museum/zh/)　·　[观看 20 秒短片](https://liuwei1125.github.io/element-museum/zh/#film)　·　[下载离线版](https://github.com/Liuwei1125/element-museum/releases/latest)　·　[查阅科学依据](docs/ASSETS.md)

## 第一次来，试试这三个动作

| [浸入铁片](https://liuwei1125.github.io/element-museum/zh/experiment/copper-on-iron/) | [追踪银枝](https://liuwei1125.github.io/element-museum/zh/experiment/silver-tree/) | [定格水花](https://liuwei1125.github.io/element-museum/zh/experiment/potassium-water/) |
|:---|:---|:---|
| [![水线附近析出的铜](site/media/iron.webp)](https://liuwei1125.github.io/element-museum/zh/experiment/copper-on-iron/) | [![银树的细枝](site/media/silver.webp)](https://liuwei1125.github.io/element-museum/zh/experiment/silver-tree/) | [![钾遇水模拟中的飞溅水滴](site/media/splash.webp)](https://liuwei1125.github.io/element-museum/zh/experiment/potassium-water/) |
| 把虚拟铁片浸到一半，停留片刻后提起。换个深度再试，第一条铜色分界还在吗？ | 选中一根枝梢，在它分叉时暂停，转动视角，看看后面还藏着几层晶枝。 | 把回放调到四分之一速。越过闪光，试着在水面找出一颗水滴的倒影。 |

**观看提示**　宣传片和部分演示含短暂强光。短片无声，手动播放。馆内音量可调。所有操作仅供虚拟观察，请勿在现实中尝试。

## 15.7 · 电流反向了，磁力也反向吗？

进入 **微观世界 → 实验联动 → Nd**，盯住铜管上的同一截，从 49% 慢慢拖到 51.3%。磁铁经过时，俯视这圈铜，电流先顺时针，短暂停下，再逆时针。为什么整根管子对磁铁的力始终向上？试着把磁铁向上提，看哪支箭头会掉头。

| Nd · 钕磁铁慢落铜管 | Al · 汤姆孙跳环 |
| --- | --- |
| [![双管落磁实验和铜管里的涡流](press/linked157/zh/brake.jpg)](press/linked157/zh/brake.jpg) | [![铝环跃起，旁边同步显示磁场和环流](press/linked157/zh/jump.jpg)](press/linked157/zh/jump.jpg) |

切到 **Al**，把时间拖回 **9 毫秒**。此刻磁力向下，铝环却还在上升。到 10 毫秒，线圈电流过零，环中却仍有约 +403 A 的电流。给铝环开一道缝，重放同一段脉冲，看看它还能不能跳起来。

共 **36 组宏微联动**。[官网电磁感应展区](https://liuwei1125.github.io/element-museum/zh/#induction) · [28 秒无声导览](press/linked157/zh/tour.mp4) · [双语图版](press/linked157/README.md) · [模型原理](docs/atomic-world/linked157.md) · [实拍帧号](docs/atomic-world/evidence157.md)

用 15.7 源码执行 `npm run dev`，可直达[钕磁铁慢落铜管](http://127.0.0.1:5482/?lang=zh#micro/reaction/60)和[汤姆孙跳环](http://127.0.0.1:5482/?lang=zh#micro/reaction/13)。公开站点和下载页可能仍是较早版本。

## 15.6 · 风轮停了两次，哪次还有电流？

进入 **微观世界 → 实验联动 → Te**，选「稳态」。切换「开路」和「短路」，风轮两次都停了。一次有 5.08 V 的电压，另一次有 2.54 A 的电流。打开「输运分解」，看看电子和空穴的净运动有什么不同。再选「匹配负载」，播放到 70% 以后。风轮转向变了，电阻收到的功率呢？

| Te · 接入 2 Ω 电阻 | Te · 开路 | Re · C 型热电偶 |
| --- | --- | --- |
| [![温差 100 K 时转动的风轮](press/linked156/zh/generator.jpg)](press/linked156/zh/generator.jpg) | [![两条热电腿中方向相反的输运贡献相互抵消](press/linked156/zh/balance.jpg)](press/linked156/zh/balance.jpg) | [![两根钨铼合金丝和毫伏表](press/linked156/zh/thermocouple.jpg)](press/linked156/zh/thermocouple.jpg) |

切到 **Re**，依次选「读数」「锁定对照」「平移温区」。温差仍为 1300 K，指针读数从 23.704 mV 降到 23.520 mV。试着在「沿程电势」里拖动游标，观察电压怎样沿着合金丝逐段累积。

15.6 版共 **34 组宏微联动**。[官网热电展区](https://liuwei1125.github.io/element-museum/zh/#thermal) · [无声导览](press/linked156/zh/tour.mp4) · [双语图版](press/linked156/README.md) · [公式与模型边界](docs/atomic-world/linked156.md)

用 15.6 源码执行 `npm run dev`，可直达[温差发电](http://127.0.0.1:5482/?lang=zh#micro/reaction/52)和[钨铼热电偶](http://127.0.0.1:5482/?lang=zh#micro/reaction/75)。公开站点和下载页可能仍是较早版本。

## 15.5 · 电子向左，电流向哪边？

在 **微观世界 → 实验联动 → Se** 中按「发射光脉冲」。用 ¼ 倍速看光斑扫过，再选「空穴接力」。邻近的价电子向左填补空位，空位却向右移动。锁定电流曲线，改成零偏压，同样的一束光还能产生电子和空穴吗？

| 透明膜里的漂移 | 硒里的光生载流子 | 钽电容放电 |
| --- | --- | --- |
| [![群体位移分布](press/linked155/zh/drift.jpg)](press/linked155/zh/drift.jpg) | [![指针表和两类载流子](press/linked155/zh/selenium.jpg)](press/linked155/zh/selenium.jpg) | [![灯丝亮起，电流换向](press/linked155/zh/discharge.jpg)](press/linked155/zh/discharge.jpg) |

15.5 版共 **32 组宏微联动**。[28 秒导览](press/linked155/zh/tour.mp4) · [双语图版](press/linked155/README.md) · [模型与原理](docs/atomic-world/linked155.md)

用 15.5 源码执行 `npm run dev`，可直达 [In](http://127.0.0.1:5482/?lang=zh#micro/reaction/49)、[Se](http://127.0.0.1:5482/?lang=zh#micro/reaction/34)、[Ta](http://127.0.0.1:5482/?lang=zh#micro/reaction/73)。公开站点和下载页可能仍是较早版本。

## 15.4 · 分子走回了左边，为什么右边还会变浓？

进入 **微观世界 → 实验联动 → Br₂**。选择「追踪」，把时间拖到 20%，再拖到末尾。003 号分子从右侧折回了左侧，右半池却多出了 199 个分子。试试「等浓度」，观察两种颜色继续交换。再切到 Pd，追踪一个氢原子从表面进入金属，观察反射光斑移动。

| 密闭气室 · 单分子与群体 | 钯吸氢 · 六个近邻 |
| --- | --- |
| [![溴分子的折返与净扩散](press/linked154/zh/trace.jpg)](press/linked154/zh/trace.jpg) | [![晶格中的氢与激光光斑](press/linked154/zh/octahedron.jpg)](press/linked154/zh/octahedron.jpg) |

15.4 版共 **29 组宏微联动**。[28 秒导览](press/linked154/zh/tour.mp4) · [双语图版](press/linked154/README.md) · [原理与局限](docs/atomic-world/linked154.md) · [版本归档](docs/ARCHIVING.md)

以 15.4 源码运行 `npm run dev` 后可直接打开[溴蒸气](http://127.0.0.1:5482/?lang=zh#micro/reaction/35)和[钯吸氢](http://127.0.0.1:5482/?lang=zh#micro/reaction/46)。公开站点和下载页可能仍为早期版本。

## 15.3 · 一颗晶种，为什么能让水回温？

打开 **微观世界 → 实验联动 → N → 纯水对照**，选择“无晶种”，再点左侧样品池。观察冰枝从指尖铺开，同时留意下方的两条曲线。凝固释放的潜热让水温短暂回升，随后温度趋于稳定，固相比例还在增加。

| 过冷的水开始结冰 | 硅晶体的四面体近邻 | 镓匙熔化与原子运动 |
|:---|:---|:---|
| [![过冷的水开始结冰](press/linked153/zh/ice.jpg)](press/linked153/zh/ice.jpg) | [![硅晶体的四面体近邻](press/linked153/zh/tetrahedron.jpg)](press/linked153/zh/tetrahedron.jpg) | [![镓匙熔化与原子运动](press/linked153/zh/gallium.jpg)](press/linked153/zh/gallium.jpg) |

15.3 收录 **27 组宏微联动实验**。调节热浴，点选硅或镓原子。用“定温看热运动”观察同一编号在格点附近振动或在液体中更换近邻。纯水模型和液氮玫瑰实拍分开呈现。

[观看 28 秒无声短片](press/linked153/zh/tour.mp4) · [双语图集](press/linked153/README.md) · [热学原理与模型边界](docs/atomic-world/linked153.md)

本地运行 `npm run dev` 后进入 [H₂O](http://127.0.0.1:5482/?lang=zh#micro/reaction/7) · [Si](http://127.0.0.1:5482/?lang=zh#micro/reaction/14) · [Ga](http://127.0.0.1:5482/?lang=zh#micro/reaction/31)。线上与最新公开下载可能是较早版本。

## 15.2 · 不同元素为什么发出不同颜色的光？

[观看 28 秒无声短片](press/linked152/zh/tour.mp4) · [查看谱线依据与模型边界](docs/atomic-world/linked152.md)

打开 **微观世界 → 发射光谱**，选一条氦的黄线，再选蓝线。原子从较高能态跃迁到较低能态，发出光子。两态的能量差越大，光子的频率越高，波长越短。不同元素的能级和允许跃迁各有特点，所以能从谱线的位置认出它们。

| 氦放电 · 587.6 nm 附近 | 锂焰 · 670.8 nm 附近 | 硼焰 · 546.5 nm 附近 |
|:---|:---|:---|
| [![氦光谱和两态之间的发射示意](press/linked152/zh/helium.jpg)](press/linked152/zh/helium.jpg) | [![锂盐的红焰和光波包示意](press/linked152/zh/lithium.jpg)](press/linked152/zh/lithium.jpg) | [![含硼物种的绿焰和二氧化硼分子带示意](press/linked152/zh/boron.jpg)](press/linked152/zh/boron.jpg) |
| 选择 **对照两态**，点 **单次发射**。从碰撞到光子出现，亮起的是哪一个态？ | 选择 **分辨双线**，调小带宽，看看一道红线怎样分成相邻的两条。 | 留下一条原子线作对照。观察 BO₂ 的绿色发射带，看看许多相近的跃迁如何聚成一片。 |

现在有 **24 组宏微联动实验**。发射光谱可比较 **12 种光源**，参考数据包含 10 种中性原子的 62 条谱线和 8 个分子带参考位置。单条谱线的颜色与肉眼看到的整体辉光可能不同。保留两条线，调节它们的功率比，观察两束单色光叠加后的颜色。

官网和最新下载页可能仍是较早版本。用 15.2 源码运行 `npm run dev` 后，可在本机进入[氦放电](http://127.0.0.1:5482/?lang=zh#micro/spectra/he)、[锂焰](http://127.0.0.1:5482/?lang=zh#micro/spectra/li)、[硼焰](http://127.0.0.1:5482/?lang=zh#micro/spectra/b)或[混合气体等离子球](http://127.0.0.1:5482/?lang=zh#micro/spectra/mix)。

## 15.1 · 一条时间轴，两种尺度，15 组实验

[观看 28 秒联动短片](press/linked151/zh/tour.mp4) · [七组展项图集](press/linked151/README.md) · 短片无声，含燃烧亮光。

打开 **微观世界 → 实验联动**。定格一道闪光，再往回拖动时间轴，看旁边的微观模型如何随之变化。这次新增七组，从火焰前沿的扩展，一直看到纳米晶发出的光。

| [H · 氢气球爆燃](docs/atomic-world/combustion151.md) | [Y · 超导磁悬浮](docs/atomic-world/pinning151.md) | [Cd · 量子点彩虹](docs/atomic-world/nanolight151.md) |
|:---|:---|:---|
| [![氢气球破裂与氢氧反应的微观模型](press/linked151/zh/hydrogen.jpg)](press/linked151/zh/hydrogen.jpg) | [![悬浮的磁体与超导陶瓷内部的剖面](press/linked151/zh/pinning.jpg)](press/linked151/zh/pinning.jpg) | [![五瓶硒化镉量子点和对应的发光模型](press/linked151/zh/dots.jpg)](press/linked151/zh/dots.jpg) |
| 选择 **追踪氢到水**。闪光前数出四个氢核，闪光后在两个水分子里找到它们。 | 按住左图的磁体横拖，松手让它回位。磁体摆回来的时候，找找陶瓷里钉住磁通涡旋的缺陷。 | 选择 **比较五种尺寸**。哪瓶发出的光最红？从小到大依次点选样品，看看光子能量怎么变。 |

另外四组可以剖开 **铁丝绒** 表面的氧化层，观察 **钌催化化学波** 扫过探针，追踪 **碘** 从蒸气凝华为晶体，再改变 **金溶胶** 中纳米颗粒的间距。两侧按关键事件同步，微观模型用来解释机制和核对守恒关系。[查看七组模型的科学依据与边界](docs/atomic-world/linked151.md)

也可以直接在本机进入[氢气球爆燃](http://127.0.0.1:5482/?lang=zh#micro/reaction/1)、[超导磁悬浮](http://127.0.0.1:5482/?lang=zh#micro/reaction/39)、[量子点彩虹](http://127.0.0.1:5482/?lang=zh#micro/reaction/48)或[钌催化化学波](http://127.0.0.1:5482/?lang=zh#micro/reaction/44)。

## 15.0 · 首批八组宏微联动实验

白光褪去后，氧留在了哪里？打开 **微观世界 → 实验联动 → Mg**，拖动时间轴，从燃烧的镁带看到白色残灰。切换到 **氧的去向**，找出两个氧原子在氧化镁晶格中对应的位置。

| [镁带燃烧](docs/atomic-world/magnesium.md) | [钾遇水](docs/atomic-world/potassium.md) |
|:---|:---|
| [![并排观察镁带燃烧和镁与氧的反应模型](press/linked/zh/magnesium.jpg)](press/linked/zh/magnesium.jpg) | [![水面上的钾和对应的微观粒子模型](press/linked/zh/potassium.jpg)](press/linked/zh/potassium.jpg) |
| **Mg**　切换到「电子收支」，看看两个镁原子一共交出了几个电子。 | **K**　选择「追踪氢」，回到接触水面的瞬间，看看水中两个被标记的氢核如何组成 H₂。 |

另外六组是 **铁片析铜、银树、锡晶、黄金雨、硫化锑和铋晶出液**。两侧画面按关键事件同步，粒子运动、相对尺寸和时间均为教学示意，电子收支表示净反应。[查看八组模型的依据与边界](docs/atomic-world/linked.md)

运行 `npm run dev` 后，可直接在本机进入[镁带燃烧](http://127.0.0.1:5482/?lang=zh#micro/reaction/12)或[钾遇水](http://127.0.0.1:5482/?lang=zh#micro/reaction/19)。

## 14.5 · 走进微观世界

[<img src="site/media/hydrogen-cloud.jpg" width="420" alt="氢原子 2p 轨道的概率密度投影，两色表示波函数的正负">](docs/atomic-world/cloud.md)

[查看八张微观世界运行截图](press/atomic/README.md)

在 14.5 的网页或离线版里打开 **微观世界**。试着在氢原子 2p 态中测一次电子的位置，再将独立采样数调到十万。切到 XY 中央剖面，看看为什么两瓣之间会暗下来。

- [界面反应](docs/atomic-world/redox.md)　让铁片只浸入一半，比较 A、B 两点。到银树里，再找一次铜，看看谁交出了电子。
- [质子接力](docs/atomic-world/protons.md)　沿虚线拖动 H₁，依次完成三步，比较青色氢核与金色正电荷各走了多远。
- [原子结构](docs/atomic-world/atom.md)　选 ⁶³Cu 和 ⁶⁵Cu，再试 Cu²⁺。点电子图查看亚层，切到 ⁷Li 扫描核子分布。
- [发射光谱](docs/atomic-world/spectra.md)　固定氢的红线，切换到纯氖。拖动波长尺，观察每条谱线对应的能级差。

[长期规划](docs/ROADMAP.md)收录全部 119 项演示的选题。首批三组联动展示金属置换。电子云、核子分布及界面动画均为有明确适用范围的科学可视化。

## 看看光在哪里停留

<a href="https://liuwei1125.github.io/element-museum/zh/element/bismuth/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="press/kit/zh/01-museum.jpg"><img src="press/video/bismuth-loop.webp" width="100%" alt="三维铋晶在光下缓慢转动"></picture></a>

**83 · 铋**　盯住晶阶的一条边，慢慢转动标本。然后进入[摄影台](https://liuwei1125.github.io/element-museum/museum/?from=home&lang=zh#studio/C)，把相似的光打在钻石上。改变焦点，切换背景，拍下你最喜欢的一面。

沿着微距展线继续看[锡晶](https://liuwei1125.github.io/element-museum/zh/experiment/tin-crystals/)、[黄金雨](https://liuwei1125.github.io/element-museum/zh/experiment/golden-rain/)、[硫化锑沉淀](https://liuwei1125.github.io/element-museum/zh/experiment/antimony-sulfide/)、[铋晶出液](https://liuwei1125.github.io/element-museum/zh/experiment/growing-bismuth/)与[镁带燃烧](https://liuwei1125.github.io/element-museum/zh/experiment/burning-magnesium/)。

## 哪些画面来自实拍？

展台和实验由 Three.js 实时渲染。形态、时间、曝光和声音均经过创作处理，部分过程有加速。带有对照入口的展项可进一步查看资料。

- **118 份元素档案**收录物性、化学性质、历史和用途。铁片析铜是额外的双元素演示。无法取得宏观样品时，展项用仪器、化合物或科研记录呈现证据。
- **118 张分类参考图**中有 70 张标为单质实拍。实拍片段、仪器记录、环境录音和合成拟音分开署名，实验混音不代表已取得该场实验的同期录音。
- [逐项来源清单](docs/media-manifest.json) · [物性数据](docs/ASSETS.md) · [探测器展项](docs/detection-experiments.md) · [本版验证范围](docs/VALIDATION.md)

## 在自己的电脑上打开

备课或旅行前，从[版本下载页](https://github.com/Liuwei1125/element-museum/releases/latest)取 **Element-Museum-Offline** 压缩包。解压后双击 `Element-Museum.html`。馆内展项和随附媒体可以断网使用，访问外部文献需要联网。三维交互需要 WebGL 2，不支持的设备可使用静态浏览。

参与开发请准备 Node.js 24.12 或更新版本和 npm。

```sh
git clone https://github.com/Liuwei1125/element-museum.git
cd element-museum
npm ci
npm run dev
```

打开[开发版展馆](http://127.0.0.1:5482/)。若要连同官网一起预览，停止开发服务后执行以下命令。

```sh
npm run build
npm test
npm run preview
```

打开[本地官网](http://127.0.0.1:5398/)。静态网站在 `publish/`，独立单文件在 `offline/`。详见[构建、测试与发布](CONTRIBUTING.md)。

运行 `npm run test:micro` 可检查数值模型、原子与电荷守恒。构建后运行 `node tests/linked-browser.mjs`，使用 Playwright 打开离线版，检查两侧实际渲染的画面和时间轴操作。运行 `npm run test:browser` 可执行包含官网在内的全套浏览器测试。

## 一起完善馆藏

如果某个颜色与参考照片不符，或有哪个动作难以完成，可以[在本机保存参观记录](https://liuwei1125.github.io/element-museum/zh/#feedback)，也可以[提交公开问题](https://github.com/Liuwei1125/element-museum/issues/new/choose)。元素符号、机位、操作步骤或一条可靠的来源链接，都能帮助复现问题。

[后续路线](docs/ROADMAP.md) · [更新记录](CHANGELOG.md) · [宣传素材与投稿准备](docs/LAUNCH.md) · [短片制作](tools/film/README.md)

原创代码按 [MIT](LICENSE) 开放。照片、影片、录音、字形和数据各有使用条件，转用前请查阅[署名与许可](docs/ASSETS.md)。
