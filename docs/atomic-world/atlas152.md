# 15.2 · 从一道光到两个原子能级 / Atomic line atlas

在同一个波长尺上比较钠的黄双线和锂的红双线，再看钙的三条橙红谱线。钠的两个上能级略有不同，终点相同。钙的三条线正好可以反过来看，起点相同，终点各异。两组例子都说明光子能量取决于**两个能级之差**。不同元素的核电荷、电子占据和电子间相互作用不同，因此可用能级和允许的跃迁组合也会不同。

### 读数

- 谱线标尺用标准空气波长，单位 nm。能级以该种中性原子的基态为零，写成除以 hc 后的波数，单位 cm⁻¹。相同数值出现在不同元素时，零点分别定义。
- 令上、下能级的波数为 U、L。自发辐射的光子能量为 **ΔE = hc(U − L)**，频率为 ΔE/h，真空波长为 **10⁷/(U − L) nm**。转为空气波长还要除以空气折射率。表列空气波长与能级差反算的数值会因取整、观测误差和不同版本的能级数据略有出入。[NIST 波长和能级差说明](https://physics.nist.gov/PhysRefData/ASD/Html/lineshelp.html)
- 激发时需要提供能量。原子可以从基态或先前的激发态出发。若采用从基态出发、一次非弹性碰撞到上能级的理想例子，忽略反冲时的能量门槛为 hcU。若 L 大于零，发出所选光子后原子仍有剩余激发能。实际还可能出现多步激发、碰撞退激和级联发光。
- 标签给出电子组态和简写光谱项。最后的下标为总电子角动量量子数 J，° 标出奇宇称。氖的方括号给出耦合中间量子数，撇号区分 ²P°₁/₂ 离子实，未加撇号处为 ²P°₃/₂。氢只标主量子数。[NIST 量子数与能级](https://physics.nist.gov/PhysRefData/ASD/Html/levelshelp.html) · [角动量耦合](https://physics.nist.gov/Pubs/AtSpec/node09.html)

### 核对来源

[数据模块](../../src/micro/atlas152.js) 收录十种中性原子的 62 条代表线。以下计数不含分子带和重复使用同一份氖参考线的混合气体球。逐条核对上、下能级时以波长和光谱项共同识别分量。

| 谱种 | 条数 | 观察与来源 |
| --- | ---: | --- |
| H I | 4 | 巴耳末系 Hδ 至 Hα。沿用 [14.5 的分组](spectra.md) 和 [NIST 强线](https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable2.htm)，用 13.5984346 × (1 − 1/n²) eV 近似能级，省略精细结构。 |
| Ne I | 15 | [NIST 持久线](https://physics.nist.gov/PhysRefData/Handbook/Tables/neontable3.htm) 与 [能级表](https://physics.nist.gov/PhysRefData/Handbook/Tables/neontable5.htm)。选取部分 2p⁵3p → 2p⁵3s 跃迁。 |
| He I | 7 | [NIST ASD 查询](https://physics.nist.gov/PhysRefData/ASD/lines_form.html) 中选 He I、380–750 nm、标准空气波长、能级 cm⁻¹，显示组态、光谱项与 J。每组取一个代表分量的 Ritz 空气波长，保留五位小数。用 [He 强线表](https://physics.nist.gov/PhysRefData/Handbook/Tables/heliumtable2.htm) 检查组别。 |
| Li I | 8 | [NIST Li I](https://physics.nist.gov/PhysRefData/Handbook/Tables/lithiumtable3.htm)。670.7775 和 670.7926 nm 在全谱上很难分开。 |
| Na I | 5 | [NIST Na I](https://physics.nist.gov/PhysRefData/Handbook/Tables/sodiumtable3.htm)。588.9950 与 589.5924 nm 分别来自 3p 的 J = 3/2 与 J = 1/2 能级。 |
| K I | 4 | [NIST K I](https://physics.nist.gov/PhysRefData/Handbook/Tables/potassiumtable3.htm)。比较 5p → 4s 的紫端分量与 4p → 4s 的长波分量。 |
| Rb I | 4 | [NIST Rb I](https://physics.nist.gov/PhysRefData/Handbook/Tables/rubidiumtable3.htm)。选取约 420、422、780 和 795 nm 的线。 |
| Cs I | 4 | [NIST Cs I](https://physics.nist.gov/PhysRefData/Handbook/Tables/cesiumtable3.htm)。天蓝双线和近红外双线可回到相同的 6s 基态。 |
| Ca I | 8 | [NIST Ca I](https://physics.nist.gov/PhysRefData/Handbook/Tables/calciumtable3.htm)。三条橙红线共用 4s5s ³S₁ 上能级。 |
| Cu I | 3 | [NIST Cu I](https://physics.nist.gov/PhysRefData/Handbook/Tables/coppertable3.htm)。510.554 nm 的两端标为 3d¹⁰4p 和 3d⁹4s²，涉及多处占据变化，避免画成单个电子沿路径运动。 |

### 钙的同一上能级能发几种光

选择表中三个到达 4s4p ³P° 的分支。对同一上能级的无偏振粒子群，假设介质光学薄、忽略自吸收和仪器响应，积分光子数正比于 Aki，积分能流正比于 Aki × ΔE。两列分别只对所选三条线归一。每个原子的一次退激只走其中一个分支。[NIST 发射强度与跃迁概率](https://physics.nist.gov/Pubs/AtSpec/node17.html)

| 空气波长 / nm | 末态 J | Aki / s⁻¹ | 光子数占比 | 能流占比 |
| ---: | ---: | ---: | ---: | ---: |
| 610.2722 | 0 | 9.60 × 10⁶ | 13.03% | 13.10% |
| 612.2219 | 1 | 2.87 × 10⁷ | 38.94% | 39.05% |
| 616.2172 | 2 | 3.54 × 10⁷ | 48.03% | 47.85% |

若上能级不同，还需要各自的粒子数分布，不能单凭 Aki 或元素名称推算肉眼亮度。实际焰色受到原子线、分子带、热辐射背景、光学厚度和视觉响应等影响。谱线宽度、亮度与近红外标识均为显示设计。这里没有对馆内火焰进行光谱仪测量。

### Numerical validation

Run `node tests/atlas152.mjs` from the project root. The tests reconstruct energies with SI constants, compare vacuum and standard-air wavelengths using an independent [Ciddor dry-air dispersion check](https://emtoolbox.nist.gov/wavelength/EquationA22.asp), and check repeated levels, eight doublets and three calcium branches. NIST ASD uses the Peck–Reeder conversion. Test tolerances include the source tables’ rounding and the hydrogen group approximation. They are regression limits and do not specify an instrument’s uncertainty. The seven He I features use one Ritz component each, which can differ slightly from a measured unresolved blend.
