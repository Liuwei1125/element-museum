# 元素档案的范围与来源

档案共 118 条，保存在 [elements-records.ts](../src/data/elements-records.ts)。查询入口和字段说明见 [elements.ts](../src/data/elements.ts)。

## 周期表和质量

- 主表沿用 [IUPAC 2022 年 5 月 4 日版周期表](https://iupac.org/wp-content/uploads/2022/07/IUPAC_Periodic_Table-04May22_CRA.pdf) 的 18 族排法。第六、七周期第三列留给两组序号范围，镧系 La–Lu 和锕系 Ac–Lr 各 15 种，数据中的族号均为 `null`。每行的缩进只用于排版。
- 84 个元素的标准原子量采用 [CIAAW 2024 简化标准原子量表](https://ciaaw.org/abridged-atomic-weights.htm) 的推荐数值。保留原表末尾的零，隐藏不确定度。天然样品的同位素组成可以不同，实际测量可能偏离表值。比如锆采用更新后的 91.222。
- 另 34 个元素没有标准原子量，方括号内为上述 IUPAC 2022 版选定的同位素质量数。例如锝的 [97] 表示锝-97 的质子和中子合计 97 个。只有明确了同位素，才能用质量数减去原子序数求中子数。应用没有从原子量估算中子数。
- 英文名按 CIAAW 拼写，搜索另支持 aluminum、cesium、sulphur 和 wolfram。中文采用简体。超重元素用字参考 [全国科学技术名词审定委员会的发布说明](https://cnctst.cn/news/mtsm/202308/t20230823_760189.html) 和 [Unicode 工作组文件 N4987 第 6 页](https://www.unicode.org/wg2/docs/n4987-Proposal-China-Horizontal-Extension.pdf#page=6)。

## 电子结构和分类

- 电子排布基于 [美国国家医学图书馆 PubChem 元素表 CSV](https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV)。每个中性原子按主量子数汇总占据电子数，再将电子层总数与原子序数核对。方括号中的稀有气体符号代表已经填入的内层电子。标本馆展示宏观形态。微观世界的[原子结构](atomic-world/atom.md)另有分层计数和亚层占据图。
- 铹采用 [NIST 的铹基态条目](https://physics.nist.gov/cgi-bin/Elements/elInfo.pl?element=103) 所列 7p¹，与英国皇家化学学会（RSC）一致。103–118 号元素的排布保守标记为预测。逐项对照 RSC 后，110、111 号采用 PubChem 给出的 6d⁸ 7s²、6d⁹ 7s²；RSC 对应的预测为 [6d⁹ 7s¹](https://periodic-table.rsc.org/element/110/darmstadtium) 和 [6d¹⁰ 7s¹](https://periodic-table.rsc.org/element/111/roentgenium)。
- 分类按 PubChem 的 GroupBlock 转成十个中文教学类别。碱金属不含氢，锌、镉、汞归到宽泛的过渡金属分区，钋归入类金属。有些书采用不同的边界。超重元素的类别主要表示表中所处的区域，不能据此推断已知物性。

## 物态、氧化态和用途

逐项读取 [RSC 元素表](https://periodic-table.rsc.org/) 的 118 个单项页面，核对英文名、20 °C 参考物态和电子排布。详情链接由 `elementSource` 根据序数和英文名生成，例如 [氧](https://periodic-table.rsc.org/element/8/oxygen) 和 [钠](https://periodic-table.rsc.org/element/11/sodium)。用途、特征和命名故事是适合入门的中文短注，参考各页的 Uses、Biological role、Origin of the name 等栏目。114、116 号的命名可另查 [IUPAC 的说明](https://media.iupac.org/publications/ci/2012/3404/iw1_periodic_table.html)。

物态假设常压。砹、钫和 100–111 号元素的宏观物态标为预测，112–118 号保留未知，避免将理论推断当成室温实测结果。常见氧化态是 RSC 和 PubChem 两表的教学选例，未穷举。稀有气体中的 0 对应单质。104 号的 +4 见 [PubChem](https://pubchem.ncbi.nlm.nih.gov/element/104)。105–118 号的“未知”表示资料不足以列出常见氧化态，不能据此否定个别实验或理论报道。

## 物性表和馆藏说明

公开版[物性表](../src/data/thermal.json)的上游版本、温标换算、气体密度条件、碳的晶型与例外值见[来源清单](ASSETS.md)。

- [碳](https://periodic-table.rsc.org/element/6/carbon)与[砷](https://periodic-table.rsc.org/element/33/arsenic)按常压升华列示。[氦](https://periodic-table.rsc.org/element/2/helium)常压下没有常规熔点，需加压才能固化。
- 碳的密度采用金刚石数据。[磷](https://periodic-table.rsc.org/element/15/phosphorus)的参考物性属于白磷，展品为红磷，字段中逐一注明。
- 砹、钫、99–118 号元素不展示缺少可靠宏观依据的温度及密度数值。锕系的若干物性是有限样品数据或估算。档案对理论预测和实验观察作了区分。
- 中文化学、历史和用途说明按「序号 | 历史 | 化学 | 用途」组织在 [第一组](../src/data/labels.txt)、[第二组](../src/data/labels2.txt)、[第三组](../src/data/labels3.txt)、[第四组](../src/data/labels4.txt)。初次发现、分离单质和得到高纯样品有时发生在不同年份。没有日常用途的元素列出具体科研问题。每条档案提供 RSC、PubChem 和元素影像链接。

## 字体与验证

为避免部分设备显示方框，[字体样式](../src/data/elements-font.css) 仅为 104–118 号元素加载本地 15 字子集，来源为 [Noto Sans CJK SC Regular 2.004](https://github.com/notofonts/noto-cjk/tree/main/Sans/OTF/SimplifiedChinese)。子集已改名为 Element Glyphs，保留 [SIL Open Font License 1.1 和版权声明](../public/elements-font-OFL.txt)。

`npm test` 校验数据条数和展项索引。浏览器覆盖范围及未测部分见[验收说明](VALIDATION.md)。
