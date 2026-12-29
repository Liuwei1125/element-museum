# 83 · 铋的虹彩阶梯 / Bismuth terraces

先停在「转面」，在「晶阶」里转动结构，找出边缘和凹陷中心。再切换「薄膜光路」。固定示例膜厚，只调角度。最后固定角度，拖动膜厚直到颜色再次接近起点。点「跟随出液」恢复原来的宏观着色和默认角度。

## 一块晶体的三个尺度

- **晶阶**。铋晶从熔体提出前已经具有阶梯。边缘相对中心长得更快可以形成凹阶。右侧单独放大几组凹阶，随提起动作移动。外观示意保留了多台阶和不连续的棱边。没有根据照片反演生长速度。
- **薄膜**。空气中的角度 θ 从法线起算。示例把空气折射率取为 1，膜折射率取为 2.1。折射角满足 sin θₜ = sin θ / 2.1。比较上、下两个反射贡献的传播光程差 Δ = 2nd cos θₜ。颜色在 644、530、445 nm 三个波长上取样。宏观表面在手动模式下也采用这一光程，并保留局部台阶差异。自动模式的示例膜厚随露面程度从 0 到 136 nm 变化。手动模式允许试算 0–220 nm。膜厚为零时隐藏第二光路。
- **晶格**。A7 型铋采用菱方原胞，两组基元为 ±(u,u,u)。图例选用低温参数 a = 4.7236 Å、α = 57.30°、u ≈ 0.234。内部原子有三个约 3.06 Å 的近邻和三个约 3.51 Å 的次近邻。图中只连接第一组。有限切块的表面会截断配位。

这里假定表层为氧化铋，用简化的两路反射解释颜色随膜厚变化。实际膜的成分、吸收、色散及金属界面的相位变化都会影响颜色。示例折射率、颜色与膜厚均未经展品实测。晶格是低温参考结构，不能替代热表面结构测量。

The optical section and the atomic lattice answer different questions. Moving the optical controls changes the propagation term and the reflected colour on the same stepped object. The lattice view is a low-temperature A7 reference. It does not infer the hot surface structure, film thickness or growth kinetics of the specimen in the photograph.

[MIT 的铋晶体资料](https://ocw.mit.edu/courses/8-231-physics-of-solids-i-fall-2006/resources/8-231f06/) · [A7 原型与坐标](https://aflow.org/p/A_hR2_166_c-001/) · [坎特伯雷大学论文第 1.1 节](https://ir.canterbury.ac.nz/bitstream/10092/8042/1/thesis_fulltext.pdf#page=11) · [铋薄膜氧化的椭偏研究](https://www.sciencedirect.com/science/article/pii/0040609085900835)

[交互光路与晶格](../../src/micro/bismuth.js) · [宏观晶面着色](../../src/experiments/hopper-growth.js) · [结构和光程验证](../../tests/linked.mjs)
