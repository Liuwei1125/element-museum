// The first gesture in each exhibition. Position is measured in the
// unrotated display coordinate system. The final column is the acoustic scene.
const operations = `
1 fire 把火焰拖到气球边缘 .57 -.20 .29 flash
2 switch 接通光谱管电源 helium
3 fire 拖动载盐丝环移入蓝焰 0 -.70 .26 gas
4 dial 向右转动调焦轮 align
5 fire 把火源拖向灯口 0 -.62 .3 gas
6 switch 打开白光光源 prism
7 down 下拉玫瑰浸入冷雾 0 .77 .6 freeze
8 down 下移带火星的木条 0 .77 .46 wood
9 switch 打开紫外灯 fluor
10 touch 触摸球面引导电弧 0 .15 .95 plasma
11 throw 拖起钠块，在水面上方松手 sodium
12 fire 拖动火焰点燃镁带 .28 -.72 .26 magnesium
13 switch 接通感应线圈 jump
14 up 向上提拉晶棒 0 .034 .42 pull
15 dial 向左调暗展灯 quiet
16 fire 拖动火焰触碰硫粒 0 -.40 .37 sulfur
17 down 把试纸向下移入气体 0 .55 .46 paper
18 switch 接通激光器 laser
19 throw 拖起钾块，在水面上方松手 potassium
20 fire 把载盐扁匙移入蓝焰 0 -.69 .26 gas
21 switch 点亮金卤灯 arc
22 fire 拖动火源引燃火瀑 0 -.94 .28 fountain
23 pipette 拖移滴管至瓶口 0 1.02 .36 liquid
24 pipette 把液滴移到瓶口 0 1.075 .41 liquid
25 pipette 拖移滴管至瓶口 0 1.068 .44 swirl
26 fire 拖动火焰点燃铁丝绒 -.37 -.08 .31 wool
27 sweep 从左向右喷洒水雾 -.65 0 .5 spray
28 hold 按住摆锤下方的热源 -.22 -.4 .48 pendulum
29 fire 将螺旋铜线移入蓝焰 0 -.44 .28 gas
30 switch 接通电极电源 plate
31 dial 向右调高水浴温度 gallium
32 switch 启用红外探测器 lens
33 sweep 拖动光斑扫过晶簇 -.62 0 .4 optics
34 sweep 拖动光斑扫过硒片 -.67 .04 .47 photo
35 right 右推滑块，开启隔板 0 0 .54 diffuse
36 dial 向右微调干涉光路 align
37 switch 点亮分光仪 spectrum
38 sky 点按夜空，指定绽放位置 0 .19 1.32 fireworks
39 dial 向左降低基座温度 levitate
40 sweep 向右移动入射光 -.63 .31 .36 prism
41 dial 向右调高电压 plate
42 pipette 拖移滴管至杯口 0 .82 .38 liquid
43 hold 按住探头采集光子 0 .05 .58 scan
44 touch 点按液面启动反应波 0 0 .82 swirl
45 dial 向右调节电镀电流 plate
46 switch 开启样品气路 beam
47 down 把铜丝缓缓向下浸入 0 .68 .48 silver
48 sweep 横向移动激发光 -.84 .09 .38 fluor
49 switch 接通除雾电极 heat
50 touch 触碰锌粒，观察析晶 0 0 .44 needles
51 pipette 托住滴管移到瓶口 0 .79 .4 liquid
52 dial 向右调大温差 fan
53 hold 按住容器底部加热 0 -.89 .57 iodine
54 switch 点亮氙弧灯 arc
55 switch 开启狭缝光源 spectrum
56 sky 轻点夜空，放出绿星花环 0 .12 1.34 fireworks
57 down 下移透镜对准光束 0 .45 .56 lens
58 down 向下拨动打火轮 -.11 .45 .44 flint
59 up 将滤片推入上方光路 0 -.39 .46 lens
60 touch 点按磁体，同步释放 .58 1 .42 magnets
61 switch 启动薄带传送 drive
62 right 向右拨动转子 -.35 .3 .65 rotor
63 sweep 用紫外光扫过卡面 -.79 0 .41 scan
64 hold 按住热源加热摆锤 -.38 -.49 .46 pendulum
65 switch 点亮烧杯上方的灯 fluor
66 dial 向右调节振动频率 vibration
67 switch 切换观察光源 bulb
68 switch 接通光纤泵浦 laser
69 switch 开启激发光源 fluor
70 dial 向右调节光束交点 trap
71 hold 按住探测环采集闪光 0 0 .82 pair
72 right 向右拖动切割头 -.62 .12 .44 cutter
73 switch 闭合充电开关 capacitor
74 dial 向右调亮钨丝灯 bulb
75 hold 按住热端提升温度 -.65 .19 .51 heat
76 sweep 横向扫过金属晶面 -.61 0 .42 optics
77 switch 点亮显示屏 pixels
78 hold 按住线圈启动预热 0 0 .57 heat
79 pipette 拖到右侧瓶口滴入液滴 .58 .85 .33 gold
80 switch 接通灯管电源 starter
81 dial 向右旋转分光棱镜 spectrum
82 dial 向左调低溶液温度 rain
83 up 向上提起阶梯晶体 0 -.56 .67 crystal
84 dial 向左降低云室底温 mist
85 hold 按住探测窗开始记录 0 .11 .67 counter
86 right 向右滑动观察薄片 -.41 .05 .43 scope
87 switch 接通捕集激光 trap
88 dial 向左调暗表盘照明 quiet
89 hold 按住样品台追踪信号 -.42 .1 .52 pulse
90 dial 向右调高纱罩亮度 mantle
91 down 向下拉动岩芯取样 .28 .51 .55 sediment
92 switch 切换到紫外照明 fluor
93 sweep 横向移动比色光源 -.85 0 .39 optics
94 switch 接通测量回路 power
95 right 把烟雾向右送入探头 -.64 -.05 .48 alarm
96 hold 按住岩石采集光谱 -.61 0 .5 scan
97 dial 向右调亮样品侧光 lens
98 switch 启动中子计数器 counter
99 sweep 向右扫描样品吸收边 -.76 .21 .46 scan
100 sweep 拖动探头扫过滤片 -.76 0 .47 counter
101 touch 点触金箔开始采集 0 .09 .8 counter
102 dial 向右微调扫描频率 trap
103 hold 按住离子源加热 -.23 .06 .6 ion
104 down 沿柱向下移动示踪窗 0 .77 .47 column
105 down 向下移动双柱读出窗 0 .74 .52 column
106 switch 开启螺旋管输运 pump
107 dial 向右调节柱温 column
108 sweep 沿阵列滑动读出窗 -.76 -.26 .46 scan
109 hold 按住硅条记录事件 0 .11 .61 pulse
110 dial 向右调整选速场 beam
111 right 向右拨动靶轮 -.31 .26 .7 target
112 sweep 横向扫描镀金表面 -.69 .12 .5 scan
113 switch 打开偏转磁场 beam
114 sweep 从左向右扫描双排探测器 -.71 .05 .5 pair
115 dial 向右调节分析磁场 ion
116 right 向右拨动旋转靶 -.32 .21 .58 target
117 right 向右转动扇区轮 -.28 .25 .52 target
119 down 下拉铁片，浸入蓝色溶液 -.2 .82 .46 copper
118 hold 按住网格记录衰变信号 0 .14 .66 pulse
`
export const operationsByZ = Object.fromEntries(
  operations
    .trim()
    .split('\n')
    .map((line) => {
      const [index, method, guide, ...rest] = line.split(' ')
      const acoustic = rest.pop()
      const [x = 0, y = 0, r = 0.39] = rest.map(Number)
      return [index, { method, guide, acoustic, x, y, r }]
    }),
)
