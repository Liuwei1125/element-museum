# 15.7.0 · 电磁感应与涡流 / Induction and eddy currents

[实验读数与公式 / Model values](atomic-world/linked157.md) · [实拍帧号 / Film frames](atomic-world/evidence157.md) · [图版和导览 / Plates and tours](../press/linked157/README.md) · [归档要求 / Preservation](ARCHIVING.md)

以下为验收方法。生产构建后运行 `npm test`、`npm run test:browser`、`python3 tests/archive.py`。用 `MW_URL` 分别指定 Web 版的 museum/ 地址和解压后的单文件 URL，运行 `node tests/induction-browser.mjs`。 / These are acceptance checks. Repeat the induction browser suite against the served museum and the extracted offline file.

| 范围 / Scope | 核对项 / Checks |
| --- | --- |
| `node tests/induction157.mjs` · Nd | 磁体正对探测截面时局部电流归零，其他截面仍有制动作用。核对翻转磁极、固定、上提、开缝、发热和落地能量。 / Check local zero crossing, total drag, pole reversal, hold, lift, slit and energy accounting. |
| `node tests/induction157.mjs` · Al | 用默认参数核对 9 ms 时向下的磁力和向上的速度。40 ms 后外场撤去，环流衰减。比较开缝、反相、不同电阻、顶点和落点。 / Check signed force and velocity, residual current, gap, reversed drive, resistance, apex and landing. |
| `node tests/field157.mjs` · 微观 / Micro | 俯视时逆时针为正电流。比较电子净漂移与环流，核对截面、跟踪和倒拖复现。 / Use the top view to compare electron drift with current. Check the selected slice, tracking and backward seeks. |
| `node tests/bench157.mjs` · 宏观 / Macro | 核对同步释放、磁体位置、跳环高度与开缝外观。确认两台装置均服从同一模型时钟。 / Compare release, magnet position, ring height and gaps with the shared simulation clock. |
| 浏览器 / Browser | 从 Nd 51.3% 与 Al 22.5% 进入，核对点选、回放、参数变更和剧场往返。切换语言、明暗主题和 320、390、812 像素视口。 / Check both routes, picks, playback, settings, return to the lab, languages, themes and emulated layouts. |
| 证据 / Evidence | 在支持 AVC 的环境下断网核对两段实拍。Nd 单管俯拍，Al 在空中被接住。开缝管的局部涡流和工频环流换向均不能由这两段影片直接读出。 / Record any decoder skips. Separate the films from the model’s predictions. |
| 交付 / Delivery | 每种语言 14 幅图版、1 条 28 秒无声导览，7 段各 4 秒。核对文件、解压启动和独立回下载。 / Check each language’s 14 stills and 28 s silent tour, launch the extracted edition and verify all five downloaded files. |

请分别记录浏览器模拟视口、真机、装置实测和云盘核验结果。 / Record viewport emulation, physical devices, bench measurements and archive verification separately.

# 15.6.0 · 热电效应与能量转换 / Thermoelectrics

[操作、参考值和模型边界](atomic-world/linked156.md) · [图版与短片](../press/linked156/README.md) · [归档要求](ARCHIVING.md)

以下为验收方法。生产构建后运行 `npm test`、`npm run test:browser` 和 `python3 tests/archive.py`。可用 `MW_URL` 指定 Web 版的 museum/ 地址或解压后单文件的 file URL，单独运行 `node tests/thermal-browser.mjs`。

| 范围 / Scope | 核对项 / Checks |
| --- | --- |
| `node tests/energy156.mjs` | 54,054 帧。检查极性、开路和短路边界、匹配功率、热平衡、卡诺上限、转角积分和双曲线范围。 / Check polarity, energy balance, peak power and the Carnot bound. |
| `node tests/legs156.mjs` | 6,015 帧、962,400 个示踪位置。逐腿核对净位移、开路抵消、边界与倒拖复现。 / Compare mean displacements and replay in both legs. |
| `node tests/generator156.mjs` | 40 条展示腿、39 片铜桥。检查连接、叶片间隙、冷热灯、正反转与停转。 / Check stack geometry, terminal colours and rotor motion. |
| `node tests/couple156.mjs` | C 型分度抽样、单调性、换向、同材与等温归零、虚拟测点、两支路平均零漂移、回放和指针。 / Check Type C interpolation, tap values and open-circuit behaviour. |
| 浏览器 / Browser | Te 46% 和 Re 71% 默认入口，锁定、切换、追踪、回剧场后再进入。验证中英、深浅主题、320、390、812 像素视口。Te 独立片段在支持 AVC 的环境下核对播放，跳过解码需单独记录。 / Check both routes, comparisons, picks, return to lab, language, theme and emulated viewports. |
| 交付 / Delivery | 核对两种语言各 14 幅图版和各 28 秒无声导览。独立解压、断网启动，再逐件回下载验证。 / Inspect the plates and tours, launch offline and verify each downloaded file. |

数值检查针对教学模型。浏览器模拟视口、真机测试和同装置实测需分别记录。归档完成以独立回下载的校验结果为准。

These are acceptance checks. Record emulated layouts, physical devices, measurements and archive verification separately.

# 15.5.0 · 电荷输运与半导体 / Charge transport

[模型与资料](atomic-world/linked155.md) · [图版与短片](../press/linked155/README.md) · [归档要求](ARCHIVING.md)

运行 `npm run build`、`npm test`、`npm run test:browser` 和 `python3 tests/archive.py`。单项验收 `node tests/charge-browser.mjs` 支持通过 MW_URL 指定本地 Web 版或解压出的文件地址。

| 范围 | 验收方法 |
| --- | --- |
| In | 252 个示踪电子，双向穿越、漂移反号、零偏压、热平衡和反接时光学状态不变。 |
| Se | 脉冲响应与一阶动力学，电流相加、光斑、空位与邻近电子的位移、轨迹回放及指针。 |
| Ta | 80,000 个电路采样和 34,560 个引线电子位置。核对开关前后储荷、场能、电流以及绝缘边界。 |
| 共用交互 | 三组各三种视图，双画面倒拖复现，点选、恢复、锁定对照、语言与主题切换、回剧场再进入。320、390、812 像素 Chrome 视口。 |
| 交付 | 中英文各 14 幅图版、各 28 秒无声导览。核对解压版与回下载件。回执单独存放。 |

验收以桌面 Chromium 与模拟视口为限。真机、独立浏览器内核、器件绝对值标定和同装置实拍对照仍待验证。

# 15.4.0 · 扩散与吸附 / Transport

[模型与资料](atomic-world/linked154.md) · [图版与短片](../press/linked154/README.md) · [归档要求](ARCHIVING.md)

使用 Node 26、Chrome 159 与 Playwright。运行 `npm run build`、`npm test`、`npm run test:browser` 和 `python3 tests/archive.py`。单独测试可执行 `node tests/transport-browser.mjs`。MW_URL 可指向 Web 版的 museum/ 或解压后的单文件。

| 范围 | 验收方法 |
| --- | --- |
| Br₂ | 2,420 帧守恒，480 步直接核对跨面计数，14,411 次内部位移。比较 60 批样本和反射边界解析解。 |
| Pd | 231 个钯原子、22 个表面空心位、90 个体内八面体位，938 次近邻跳迁及 8,008 帧氢守恒。 |
| 装置 | 105 组光学柱、1,001 个反射角和 243 个悬臂状态，检查逆向拖动和参数恢复。 |
| 浏览器 | 两台装置各三种视角，双画面像素回放、随机样本与连续颜色场、反转梯度、等浓度、供氢和释氢、选中粒子回剧场、实拍片播放。中英文、深浅主题、320 / 390 / 812 像素布局。 |
| 媒体 | 中英文各 14 张 1920 × 1128 图版和一部 28 秒无声导览。1920 × 1080，24 fps，各解码 672 帧。 |
| 归档 | 隔离测试覆盖五件白名单、重复运行、清单字节变化、文件缺失、内容损坏、路径越界、原件冒充下载和冲突保护。正式回下载凭据仅保存在本地。 |

统计误差只衡量教学模型与解析解的一致性。屏幕尺寸模拟未覆盖真机或 Safari。新展项沿用馆藏溴扩散静音实拍。钯的粒子运动和光路均为示意。

---

# 15.3.0 · 晶体生长与相变 / Crystal growth and phase change

[方法和来源](atomic-world/linked153.md) · [双语短片与图版](../press/linked153/README.md)

Chrome 159、Playwright 与 Node 26.7.0。在项目根目录运行 `npm run build`、`npm test` 和 `npm run test:browser`。单独执行 `node tests/crystal-browser.mjs` 可复核离线版。使用 `MW_URL` 指定网站的 `museum/` 或解压后的离线文件 URL。

| 范围 | 核对内容 |
| --- | --- |
| 热力学 | 270,270 个状态的焓变化、相变方向、零驱动、无晶种对照，2,264 个快速回温点，6,006 次剧场进度往返。四张生长场的可复现性、起点与面积分位，以及临界功。 |
| 冰与水 | 168 个 H₂O、31 个起伏六元环、270 个晶体氢键位置，检查体内四配位、两个供体和两个受体、液相近距离约束、644 个相变快照及四组定温样本。 |
| 硅 | 191 个格点、288 对最近邻、101 个完整四面体，2,002 个相位，表面几何、约 109.47° 键角、可逆位置和切换定温记录。 |
| 镓 | 216 个原子、90 K 参考壳层、近邻对和六个次近邻，3,367 个热学帧，轨迹回拖、近邻交换及最小间距。 |
| 浏览器 | 九种视角逐帧抽取两个画布，比较往返与定温回放的 83 × 83 加权像素校验值。允许 0.005% 光栅取整差异。点选粒子、升降温、热浴零驱动、晶种落点和数量、剧场往返、录影片段播放。 |
| 展示 | 首页中英文三个新入口、明暗主题，320、390、812 像素视口，28 张 1920 × 1128 图版和两部 1920 × 1080 的无声短片。每部 24 fps，解码 672 帧。 |
| 回归 | 118 项元素档案、119 项演示、252 个分享入口、旧联动与光谱，以及构建素材完整性。 |

浏览器尺寸模拟没有覆盖实体手机和 Safari。热学测试覆盖模型内部一致性和操作，无法证实一段真实的分子轨迹。影片为应用画面。新增展项仅复用玫瑰的馆藏无声实拍，未新增实验录像或同期录音。

---

# 15.2.0 · 光源与跃迁 / Light sources and transitions

[导览与科学边界](atomic-world/linked152.md) · [图版与短片](../press/linked152/README.md)

Node 26.7.0，Chrome 159，Playwright。运行 `npm run build`、`npm test` 和 `npm run test:browser`。浏览器测试默认使用单文件版。用 `MW_URL` 指向网站的 `museum/` 目录或解压后单文件的 file URL 可复核两个入口。

| 检查 | 证据与范围 |
| --- | --- |
| 参考数据 | [原子线](../tests/atlas152.mjs)核对 10 种中性原子、62 条空气波长、能级、SI 常数换算和双线。[分子带和火焰](../tests/bands152.mjs)核查 8 个标记、4 组载样与火焰外形及 964 次回拖。 |
| 发射过程 | [取样](../tests/radiance152.mjs)检查氢径向均值、角向矩、1,001 个相位及四种环境的三个视图。[时间和色度](../tests/physics152.mjs)检查 12,012 个时钟往返、门槛与动能、钙的分支、仪器响应和 CIE 混色。 |
| 能量门槛 | [Hα 与 Hβ](../tests/impact-browser.mjs)用同一初态和 2.20 eV 选两条线。检查余能、能级、光波与波包标签，确认单次碰撞没有改变灯管的集体辉光。再切换语言、调节动能和关灯。 |
| 宏微往返 | [12 种光源](../tests/emission-browser.mjs)在同一帧读取真实渲染的两个画布。核对模式、回拖、点选、近红外、调节带宽和色样。九个剧场新增入口逐项返回，检查相位、谱线和视角。 |
| 入口与布局 | 中英文首页卡片打开氦放电，核对明暗和语言切换。320 px 英文与 390 px 中文模拟设备检查控件边界、滚动和双线放大。保留原 15 项联动、118 种元素、119 项演示、电子云与质子接力回归。 |
| 媒体 | 28 张 1920 × 1128 图版，两个 H.264 文件分别解码 672 帧，1920 × 1080，24 fps，28 秒，无声。 |

手机尺寸由浏览器模拟，未在实体手机和 Safari 上验证。数值测试核查所选模型与数据的自洽性。时间、辉光和相对峰高均为教学示意，未做真实光源的光谱测量或绝对亮度标定。

---

# 15.1.0 · 七组新增宏微联动 / Seven additional exhibits

[科学说明](atomic-world/linked151.md) · [中英图版与短片](../press/linked151/README.md)

使用 Node 26.7.0、Chrome 159 和 Playwright。运行 `npm run build`、`npm test`、`npm run test:browser`。新增的浏览器脚本默认打开单文件版，可用 `MW_URL` 指向构建后的网站展馆。

| 验收 | 检查内容 |
| --- | --- |
| 选题与交互 | 保留 8 组，新增 7 组、35 个章节和 21 个视图。对宏微两个实际画布采样，检查初末帧、回拖复现、切换视图、探针、导览和返回剧场。 |
| 手势 | 横拖磁体并释放，核对位移符号和回位时钟。在培养皿另选波源，带回剧场重新进入时保留响应曲线。五瓶量子点可点选。 |
| 守恒与结构 | 氢氧数量、H–O–H 角、α-Fe (110) 表面、288 对碘原子和 5,005 组分区计数、换波源、重复峰和往返位置。 |
| 超导与光学 | 1,001 个磁体相位、404 个宏观变换和固定钉扎点。5 档 CdSe、4,096 个球阱径向分位点、5,005 组金溶胶相位及偶极对称性。 |
| 影像 | 5 段馆藏剪辑，测试逐帧、播放和独立时钟。照片和影音许可沿用原始来源声明。新图版与短片均来自双屏模拟。 |
| 回归 | 首页中英入口、窄屏 320 / 390 像素、语言和明暗主题、118 元素、119 个剧场演示、252 个分享页、原子、电子云、质子接力和发射光谱。 |

屏幕尺寸通过浏览器模拟。没有在实体手机或 Safari 上验收。数值检查覆盖教学模型的自洽性，不能证明粒子沿所示轨迹运动，也无法替代独立科学审稿。

---

# 15.0.0 · 八件微距实验 / Eight linked exhibits

本地 Chrome 159，Playwright 驱动真实页面。新版以[五个新增实验](atomic-world/linked.md)为重点，保留 14.5 回归。运行 `npm run build`、`npm test`、`npm run test:browser`。独立检查可以运行 `node tests/linked.mjs`、`node tests/linked-browser.mjs` 和 `node tests/linked-gesture.mjs`。浏览器测试默认访问单文件版，将非本地网络请求视为失败。使用 `MW_URL` 可改为网页入口。

| 检查 | 方法与判据 |
| --- | --- |
| Mg / K | 10,001 个镁带相位，钾的三种入水相位各 1,001 次。核对光强包络、界面位置变化、原子对应、氧化还原式与电荷。MgO 晶格核对实例数据。 |
| 动手操作 | 两次指针投掷，逐次二分定位触水相位。开发环境两次分别落在 0.0274 与 0.1117，同一位置 0.0961 对应触水后与触水前。带回剧场后重新判定。镁从 0.0610 步进至 0.0611，再往返确认起燃状态。 |
| 五组双屏 | 同一动画帧读取两张画布的颜色和像素校验值。比对前、中、后与回拖帧，核对视角切换、慢放和暂停。独立检查钾的气泡、水冠及回落，点击晶片和絮团后追踪其编号，检查铋薄膜调节与复位时宏观反射色改变及恢复。 |
| 图像证据 | 逐帧控制和跳转，3 个视频解码及播放状态，4 张照片的尺寸、内容切换与来源。音频用 FFmpeg 直接解码馆内片段，浏览器验证静音与原速状态，自动化时浏览器输出静音。 |
| 图形与几何 | PbI₂ 层间结构与 Sb₂S₃ 颗粒的渲染前实例，A7 近邻和光程差。检查中英文、明暗切换、小屏入口和 320、390 像素宽度的主要控件。 |
| 回归 | 保留 118 种元素、119 组演示、252 个分享页面、置换、原子、质子、电子云、光谱、混音及素材一致性测试。 |

[双语实机渲染截图](../press/linked/README.md) · [帧级统计方法](../tools/film/linked-peaks.py)

测量只适用于包内的剪辑。模型相位、像素及公式测试可以发现漂移、空白帧和配平错误，无法证实反应的基元路径或保证照片级相似度。移动视口和触摸为浏览器模拟。未做真机、Safari、独立科研审稿或课堂测评。

---

# 14.5.0 · 微观世界 / Atomic world

本地 Chrome 159.0.8154.113，通过 Playwright 验证网页和单文件版。网页从官网的中英文入口进入。离线版使用本地文件，启动时不需要服务器或登录。下列结果来自自动化和本机画面检查，未做独立科研审稿、真人课堂测评、真机触控或 Safari 兼容性验收。

| 检查项 | 已核对内容 |
| --- | --- |
| 原子档案 | 118 元素的中性电子图在浏览器中逐项核数。数值检查覆盖 379 个核素选例、1,426 组核素与电荷组合和 7 种轻核分布。 |
| 氢电子云 | 归一化、节点、上下半空间积分、径向累积量和 480,000 个位置样本。浏览器验证了剖面、相干叠加、暂停与采样。 |
| 质子接力 | 601 个时点核对组成、关联、身份与连续性。指针拖动 H₁ 走完第一步，共享构型和第三步检查氢核与正电荷读数。 |
| 置换 | A/B 的局部进度、出液保留、分支、续录、恢复、显式写回。银树与锡枝分别验证两种离子计量、前后标签和电子配平。剧场进度为零时可往返。 |
| 放电 | 核对 NIST 表中 4 条氢和 15 条氖参考线。检查能量差与波长、亮暗像素、光丝对触点的响应、谱线固定、键盘选线和暂停保帧。 |
| 界面 | 中英文、深浅主题。五个展项在 320、390、768、820、914 和 1100 CSS 像素宽度下检查主要容器边界，含一组横屏。详见[中英文画面](../press/atomic/README.md)。 |
| 既有功能 | 官网、252 个展项分享链接、正常 WebGL、静态降级、加载中断、离线和 119 组混音回归。单文件 61,378,503 字节。原 13.3.5 归档独立保存。 |

复核流程为 `npm ci`、`npm run build`、`npm test`、`npm run test:browser`。单独的数值回归可用 `npm run test:micro`。浏览器测试使用本机 Chrome 或 Playwright Chromium。微观展项的三个脚本默认打开单文件，开发时支持设置 `MW_URL` 为主馆地址。

The checks cover data invariants, visibility, sample statistics and interaction state. Results apply to the tested local Chrome environment. Browser viewports approximate screen sizes. Simulation clocks, camera moves, glow and particle positions in the teaching scenes are illustrative. These tests do not establish physical time scales or measured trajectories.

---

# 13.3.5 验收记录 / Validation report

**本地自动化验收通过。尚无外部访客试用数据。** 官网反馈表中的 Au 成功记录由测试脚本生成，仅用于验证 JSON 下载。

**Local browser checks passed. No external visitor data has been collected.** The test generated an Au success record solely to check the feedback form’s JSON download.

## 首次打开 / First visit

| 页面 / Page | 视口 / Viewport | 内容字节 / Encoded bytes | 横向溢出 / Horizontal overflow |
| --- | --- | ---: | ---: |
| 官网英文 / English homepage | 1440 × 960 | 1,359,161 | 0 px |
| 官网中文 / Chinese homepage | 390 × 844 | 1,354,858 | 0 px |
| 官网中文 / Chinese homepage | 320 × 844 | 1,354,858 | 0 px |
| 主馆铋晶 / Bismuth gallery | 1440 × 920 | 2,419,910 | 未测 / Unmeasured |

数据取本地预览中 HTML 与已加载资源的 `encodedBodySize` 之和。官网在主图解码后采样，未预载视频或主馆资源。主馆首次打开未请求音视频、逐帧档案或素材清单。

Figures sum the document and resource `encodedBodySize` values in local preview. At hero image decode, the homepage had requested no video or museum assets. The gallery deferred audio, video, frame studies and the media manifest.

## 已验证 / What passed

- 官网搜索覆盖 118 项，输入 `118` 找到 Og。1440 和 390 像素视口还验证了搜索“金”、进入 Au、切换浅色主题、返回官网和宣传片的 7 条字幕。铁片析铜、镁带燃烧、钾遇水三个直达链接均能以半速启动模拟。
- 主馆五组测试通过。在线和断网单文件都能启动钾实验混音、读取 448 × 252 的对照片段并进入逐帧复核。离线 HTML 为 61,217,848 字节，未发出网络请求。119 组混音的峰值均有效且非静音。
- 禁用 WebGL 后仍可浏览静态展图。Ar、Ru、Tb、Ir 可看测量曲线，不提供馆内实拍。模拟断网时核对了页面重载、声音重试按钮及影片不可用提示。

- Search listed 118 elements and matched `118` to Og. At widths of 1440 and 390 px, the test also opened Au from “金”, switched to light mode, returned home and loaded seven caption cues. Direct links to copper on iron, burning magnesium and potassium in water started the simulations at half speed.
- All five museum scenarios passed. Both web and offline editions started the potassium mix, decoded the 448 × 252 comparison clip and opened frame study. The 61,217,848-byte standalone file made zero network requests. All 119 mixes had finite, non-silent peaks.
- With WebGL disabled, still images remained available. Ar, Ru, Tb and Ir showed measurements without embedded footage. Simulated request failures exercised reload, audio retry controls and the missing-video notice.

## 待现场试用 / Field tasks still open

请首次访客用自己的手机独立完成以下任务。记录设备、浏览器、是否需要提示和首次卡住的位置。现有触屏测试采用浏览器模拟，输出静音。真机手势、弱网等待时间、扬声器听感及访客能否辨别模拟与实拍仍需现场确认。

Ask first-time visitors to try these tasks unaided on their own phones. Record the device, browser, prompts needed and first point of confusion. The tests used emulated touch and muted output. Real gestures, slow connections, speaker quality and recognition of simulation versus footage remain open.

1. 找到铋晶，转动后调整光照，说出同一条棱的颜色变化。 / Find bismuth, rotate it and adjust the light. Describe the color change along one edge.
2. 在模拟中把铁片浸到一半再提起，指出原先的液面。 / Dip the virtual iron strip halfway, lift it and point to the previous waterline.
3. 打开实拍对照，指出哪一侧是模拟，找到原片来源。 / Open a footage comparison, identify the simulation and locate the original source.

## 复现 / Reproduce

本次主馆记录的浏览器版本为 159.0.8154.113。两个脚本均通过 Playwright 运行。 / The museum run recorded browser version 159.0.8154.113. Both scripts use Playwright.

```sh
npm ci
npm run build
npm run test:browser
node scripts/test-museum.mjs
```

- [官网脚本 / Homepage test](../tests/browser.mjs) → `.work/home-test.json`
- [主馆脚本 / Museum test](../scripts/test-museum.mjs) → `.work/museum-test.json`
