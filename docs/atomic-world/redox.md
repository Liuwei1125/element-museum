# 看一次金属置换 · Interfacial redox

用微观世界的「界面反应」选择铁片、银树、锡枝。局部图选出一个守恒单元。辉光表示电荷传递方向。小图中水分子的位置、金属表面的排列和间距、溶剂化光晕均为示意。省略大多数溶剂及旁观离子。金属中的带状光不提供单个电子的路径。半反应是一份电子收支，不能读成基元反应。

| 展项 | 氧化 | 还原 | 依据 |
| --- | --- | --- | --- |
| 铁片上的铜 | Fe → Fe²⁺ + 2e⁻ | Cu²⁺ + 2e⁻ → Cu | [界面沉积研究](https://www.sciencedirect.com/science/article/abs/pii/S0304386X04001835) |
| 银树 | Cu → Cu²⁺ + 2e⁻ | 2Ag⁺ + 2e⁻ → 2Ag | [华盛顿大学实验](https://chem.washington.edu/lecture-demos/replacement-reaction-silver-copper) |
| 锡枝 | Zn → Zn²⁺ + 2e⁻ | Sn²⁺ + 2e⁻ → Sn | [馆藏参考记录](../study-refs.json) |

A/B 对应铁片局部坐标 x = 0 处的高度。自由浸镀读取着色器所用的 1024 段高度历史。每段在浸没时积累进度，在出液后保留，表面残液单独衰减。进度条对应纹理的模拟值，无法测量膜厚或反推出电子数。普通剧场的铁片采用同一帧的场景液面、最高浸没线和统一的沉积时间。银树与锡枝分别在宏观枝晶开始显示的归一化时刻 0.169 和 0.019 引入有代表性的界面过程。微观示意按进展分段，与宏观帧共享暂停、拖动和重放，时间已经拉伸。

The left camera renders the museum's original models. The right scene illustrates a single balanced exchange. Silver requires two acceptor ions, copper and tin require one. The glow encodes the direction of charge transport in the conductor. Ion radii, lattice spacing and water positions are schematic. Scrubbing rewinds the recording. The local progress index represents an input to the surface shader, not a measured thickness or a particle count.

## 从操作记录进入

在自由浸镀中打开微观世界，当前记录作为副本进入。轻点铁片会把当前 A 或 B 探头移到所选高度，拖动铁片改变深度。录制中暂停可继续，主动拖动时间轴后从该帧改深度会留下原轨迹供恢复。只保留一份可恢复快照。点击「采用这条轨迹并返回」才把当前记录交还给自由浸镀。直接关闭不会改写操作。展馆的普通剧场保留进入时的进度。

点 Fe²⁺ 或 Cu²⁺ 查看相应孤立离子的电子排布。切到银树，同一个铜元素成了电子的供给方。每次跨到原子结构都会选择一个具体的示例核素，不能据此推断实验中金属的同位素组成。
