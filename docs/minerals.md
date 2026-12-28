# 晶体、稀土与材料应用

展台使用 Three.js 程序几何、物理材质及局部着色器。以下照片、视频和论文用于核对晶形、物态、发光颜色与用途，均未作为贴图或视频打包。形态取自同一类标本的共同特征，模型尺寸随观察窗口变化。光谱、变化快慢、磁力、照射强度和温度均未作定量标定。

## 标本与相变

| 展品 | 可复核资料 | 模型取舍 |
| --- | --- | --- |
| 硼、磷 | [晶态硼和非晶硼照片](https://images-of-elements.com/boron.php)、[磷的同素异形体](https://images-of-elements.com/phosphorus.php) | 晶态硼与非晶硼分别建模。红磷粉末在玻璃表面皿中铺展。粉末颗粒经放大。 |
| 硅、锗 | [硅晶圆工序与实物](https://blog.nisshinbo-microdevices.co.jp/en/process11_siwafer_howmake)、[锗红外窗口波段](https://www.edmundoptics.com/f/germanium-ge-windows/13137/) | 硅片保留定位平边，衍射色为视角近似。锗片后的红外热源用伪彩显示。 |
| 硫 | [瓦伦西亚大学自然史博物馆的西西里硫晶簇](https://www.uv.es/uvweb/natural-history-museum/en/news/sulphur-crystals-march-1285943428347/Novetat.html?id=1286127620158)、[mim 博物馆双锥晶体](https://www.mim.museum/themes/wits-basic/templates/mineral-info.php?id=68)、[硫与文石共生照片](https://www.mindat.org/photo-1758249.html) | 以截顶斜方双锥为主晶，衬底模拟浅色伴生矿物。片元着色器用八个近似背面估算折射光程与反射，包裹体和明暗随视角变化。 |
| 镓 | [特伦托大学的熔化视频资料](https://mattheory.physics.unitn.it/Materials/Gallium.html)、[阿巴拉契亚州立大学相变演示](https://physics.appstate.edu/catalog/4-thermodynamics/4c-change-state/gallium-melts-your-hand) | 在同一张高密度表面上连续改变铸锭棱角与曲率，叠加液面波。未求解流体力学或氧化膜。 |
| 砷、硒 | [自然砷旋转照片](https://periodictable.com/Items/033.2/index.html)、[硒的标本照片及旋转视频入口](https://periodictable.com/Items/034.13/index.html)、[RSC 硒](https://periodic-table.rsc.org/element/34/selenium) | 灰砷模拟断面失光。灰硒与红硒的切换表示更换标本。 |
| 铟、锡 | [RSC 铟](https://periodic-table.rsc.org/element/49/indium)、[RSC 锡](https://periodic-table.rsc.org/element/50/tin) | 铟带沿中性轴弯曲。白锡低温粉化过程显著加速，实际转变受成核和纯度影响。 |
| 锑、碲 | [凝固锑星纹靶材照片](https://periodictable.com/Items/051.x2/index.html)、[碲晶体实物与旋转视图](https://periodictable.com/Items/052.8/index.html) | 用枝晶起伏表现锑锭表面，碲以银白细长晶束表现。 |
| 碘 | [加州大学洛杉矶分校的升华照片](https://www.chem.ucla.edu/~harding/IGOC/S/sublimation.html)、[密歇根大学的碘升华说明](https://prod.lsa.umich.edu/content/dam/chem-assets/chem-docs/teaching%20lab%20docs/Sublimation%20of%20Iodine.pdf) | 灰紫色薄片上出现紫色蒸气。以渐隐烟团示意扩散。 |

## 稀土与放射性元素

| 展品 | 资料与展示界限 |
| --- | --- |
| 镧、铈 | [镧的氧化](https://periodic-table.rsc.org/element/57/lanthanum)、[打火石与铈](https://periodic-table.rsc.org/element/58/cerium/)分别对应金属切屑和铈铁合金。 |
| 镨、钕 | [中国稀土集团的镨钕分离史](https://www.regcc.cn/zgxtjt/cxdt/202209/a90b7867f04f404e8b81c3c65a9b91f5.shtml)、[RSC 钕铁硼磁体](https://periodic-table.rsc.org/element/60/neodymium/)和[稀土玻璃着色](https://brin-mrc.umd.edu/images/links/Extractive_Metallurgy_of_Rare_Earths_Gupta.pdf#page=59)。黄绿色玻璃和镀层磁环均为含稀土材料。 |
| 钷、钐 | [橡树岭国家实验室钷配合物研究](https://www.ornl.gov/news/quantum-chemistry-and-simulation-help-characterize-coordination-complex-elusive-element-61)、[钷 147 应用](https://events.ornl.gov/sst2025/wp-content/uploads/sites/43/2025/10/SSTProgram2025.pdf#page=36)、[高纯钐标本](https://images-of-elements.com/samarium.php)。钷溶液的用量和粉红色均为示意。 |
| 铕、铽 | [RSC 铕发光用途](https://periodic-table.rsc.org/element/63/europium)、[三价铽化合物荧光对照照片](https://images-of-elements.com/terbium.php)。红光、绿光来自化合物或掺杂材料。 |
| 钆、镝、钬 | [奥伯林学院的钆居里点演示](https://www2.oberlin.edu/physics/catalog/demonstrations/em/gadolinium.html)、[纯镝树枝晶照片](https://images-of-elements.com/dysprosium.php)、[氧化钬在两种光源下的照片](https://commons.wikimedia.org/wiki/File:Holmium(III)_oxide.jpg)。 |
| 铒、铥 | [RSC 掺铒光纤](https://periodic-table.rsc.org/podcast/68/Erbium)、[铥镱共掺钨酸钇钾的蓝色上转换发光论文](https://researchconnect.suny.edu/en/publications/blue-up-conversion-emission-in-yb-and-tm-codoped-potassium-yttriu/)。掺铒光纤信号是近红外伪彩，上转换蓝光可见。 |
| 镱、镥 | [金属镱表面氧化](https://images-of-elements.com/ytterbium.php)、[斯坦福大学 PET 闪烁晶体阵列](https://med.stanford.edu/miil/research/scintillationlightdetection)。LYSO 晶体中的闪光大幅放慢并增强。 |
| 钋、镭 | [RSC 的钋薄膜说明](https://periodic-table.rsc.org/element/84/polonium)、[云室中的短粗径迹](https://physicsbook.gatech.edu/Cloud_chamber)、[RSC 镭夜光表盘](https://periodic-table.rsc.org/element/88/radium)、[ORAU 辐射博物馆的硫化锌夜光材料](https://www.orau.org/health-physics-museum/collection/radioluminescent/chain-pulls.html)。画面中的线条是凝结径迹，夜光来自受激荧光粉。 |
