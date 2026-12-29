# 一枚金片与一团橙云 · A platelet and a floc

在黄金雨里选「追踪一片」，拖回晶核出现的瞬间，再慢慢向前。转动舞台，比较宽面反光和侧边厚度。换到硫化锑，选「追踪一团」，观察细粒之间还留着多少空隙。两幅图都在解释液体里出现的固体。相似的沉降过程可以对应完全不同的外观。

也可以在微观全景中轻点一枚金色晶片、一团橙色絮体或一颗独立细粒。时间轴会暂停，视野随选中的对象居中并放大。拖动旋转，回拨到它出现之前，再向前查看同一编号的对象。再点一次画面或选择全景即可退出追踪。编号只用于辨认模型里的对象。各自的生成和沉降时刻可以不同，放大后的尺寸不能用于比较真实粒径。下表描述默认示例和整幅场景。

两个展项都读取[同一条展览时间轴](../../src/micro/moments.js)。下表的数是归一化相位，0 代表开头，1 代表结尾。右侧是[独立的三维教学模型](../../src/micro/precipitate.js)。拖动回放可以重访任何时刻。倒放、放大和分层都是观察工具。

## 82 · 碘化铅黄金雨

碘化铅在较热的水中溶解度较高。冷却时溶液可能进入过饱和状态。形成可继续长大的晶核仍要跨越能垒。不同位置的晶片会在不同时刻出现。选中晶片的颜色来自材料的光学性质，转动时的耀斑来自反射。[英国皇家化学会的黄金雨演示](https://edu.rsc.org/exhibition-chemistry/golden-rain/2000048.article)展示了冷却析出的金黄色六角晶片。[馆藏录像条目](https://commons.wikimedia.org/wiki/File:Golden_rain_demonstration.webm)可用于对照翻转和下落。

| 相位 | 可以看见什么 |
| --- | --- |
| 0–0.115 | 观察溶液和背景中先后出现的晶片。此处的示踪光点省略了溶剂化结构。 |
| 0.115–0.170 | 开始追踪一枚能继续长大的晶核。 |
| 0.170–0.313 | 主面铺展，后续片层陆续显现。展开观察局部排列。 |
| 0.313–0.735 | 宽面朝向不断改变，反射亮度也随之改变。 |
| 0.735–1 | 选中晶片落定，周围较迟出现的晶片仍可继续沉降。 |

与[宏观黄金雨](../../src/experiments/golden-rain.js)一致，每层横向生长的平滑区间长 0.143。这里选定的示例从 0.115 开始，七个可视片层的开始时间相隔 0.009，最后一层在 0.312 完成。生长与沉降可以重叠。此处选择一枚有代表性的晶片展示这些阶段，未指认宏观录像中的特定颗粒。

**层间展开**放大顶部一组 I–Pb–I 位点。紫色表示碘，青色表示铅，三面呈错位的三角格网。观察局部体相时，每个铅周围有上下各三个近邻碘位点。下方每张金色薄片概括许多原子层，图中拉开的间距、厚度、颜色和截断边界均为示意。PbI₂ 有多种堆垛方式，单凭六角外形不能确定整枚晶片的堆垛序列。[层状 PbI₂ 结构研究，图 1](https://www.nature.com/articles/s41467-023-37740-1)给出了面内六角网络及局部配位。

**Pb²⁺ + 2 I⁻ → PbI₂(s)** 表示析出时的净计量。实际溶液中可能还有配合物，图中没有指定逐个离子抵达的顺序。青蓝色液流示踪点不参与计量。

## 51 · 橙色硫化锑

橙云中的固体用 Sb₂S₃ 表示。切换「混合区」看两股液流的交汇处。青蓝色与蓝紫色仅用来区分流线，后段保留早期混合区作为对照。切换「全景」比较橙色细粒、较大的多孔团块与晚沉降的余粒。浑浊程度受颗粒浓度、光程、吸收和散射共同影响。

| 相位 | 观察重点 |
| --- | --- |
| 0–0.061 | 两股液流接近。 |
| 0.061–0.197 | 混合区出现分散的橙色微粒。 |
| 0.197–0.360 | 一部分细粒靠拢，形成内部有空隙的团块。 |
| 0.360–0.470 | 团块随局部液流转动并下沉。 |
| 0.470–0.668 | 底部开始积累固体，上层仍有悬浮颗粒。 |
| 0.668–1 | 观察沉积层附近的余粒和颗粒大小差异。 |

这里复用[宏观橙云](../../src/experiments/macro-precipitate.js)的时间修正。令 S(a,b,t) 为平滑阶跃，颗粒时钟为 `t + 0.148 S(0.327,0.574,t) [1 − S(0.597,1,t)]`。0.061 是云团开始显示的阈值。团块的接触几何、疏松程度和沉降先后是可复现的示例，界面没有从实拍反演粒径、碰撞概率、晶型或速率常数。

- [美国能源部 OSTI 收录的锑化学资料，第 21 页](https://www.osti.gov/servlets/purl/4005770#page=21)记载了橙红色硫化锑沉淀。
- [Chemical Geology 的锑硫溶液研究](https://doi.org/10.1016/j.chemgeo.2017.11.020)结合溶解度与 X 射线吸收谱考察不同溶液条件下的物种。展项未限定酸度、配体与总硫浓度，因此省略单一反应路径与游离离子数。
- [Joschko 等的硫化锑颗粒研究](https://doi.org/10.3762/bjnano.12.76)提供了颗粒聚集形态的参考。其热注射体系与展馆水相情景不同，本文只借鉴微粒成团的空间形态。

## How to read the two models

Tap a platelet, floc or free grain in the micro view to pause and follow it. Drag to orbit. Scrub back past its first appearance, then forward to find it under the same number. Tap again or return to the overview to release it. Numbers identify simulated objects. Individual timings vary and each object is magnified separately, so apparent sizes cannot be compared.

**Golden rain.** Follow one hexagonal lead iodide platelet through nucleation, lateral growth, rotation and settling. The expanded view shows one magnified I–Pb–I motif above a stack of much thicker schematic lamellae. Purple marks iodine sites and cyan marks lead sites. The liquid tracers are independent of these sites. A broad face catches the light as its angle changes.

**Antimony sulfide.** Blue and cyan tracers identify the mixing region. Orange marks solid particles. Some gather into porous clusters while others remain suspended. The mixing view retains the earlier flow pattern for comparison. The formula gives the composition of the solid. Dissolved species, particle size, phase and molecular steps cannot be determined from the colour of the plume.

Both scenes use the gallery clock. A fixed seed lets a visitor return to the same arrangement when scrubbing. Timings, motion, lighting and magnification are illustrative.
