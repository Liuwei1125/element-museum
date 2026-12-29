# 15.3 · 籽晶给出方向 / Growing a silicon crystal

进入 **微观世界 → 实验联动 → Si**，先观察晶棒与液面的接缝。慢放到晶肩展开，再选“四面体”。转动右侧晶体，从几个角度确认一个内部硅原子的四个最近邻。点一个仍在液体中的原子，沿时间轴跟着它进入有序区。

## 宏观和微观怎样对应

直拉法把一根取向已知的籽晶接到熔硅表面，控制传热、旋转和提拉，使硅在固液界面延续籽晶的取向。界面处凝固需要向外传出潜热。这里已有晶种，省去了在液体中央凭空出现一颗新晶粒的步骤。[SUMCO 单晶提拉流程](https://www.sumcosi.com/english/products/process/)

- **看晶肩**　窄颈下逐渐展开晶肩，随后进入近似等径的部分。形状按从籽晶向下的距离构造，已经形成的晶段随提拉上升。晶棒与熔池之间生成一圈弯曲的自由液面。反射亮环会受观测方向和弯月面形状影响，亮环位置不能直接当作固液分界的精确测量。[弯月面反射与直径控制](https://www.sciencedirect.com/science/article/abs/pii/0022024875901803)
- **看界面**　微观画面相对已有的晶格取向固定。上部固相从籽晶方向向下长入熔体。随宏观提拉上升的晶体和相对晶格向下推进的界面使用不同参考系。加热模式通过缩短晶段演示界面回退。该演示没有模拟工业拉晶机的控制过程。
- **看比例**　程序把局部固相比例映射到拉晶进度。初始籽晶位于取样区域之外。显示 100% 时，有序化的是微观窗口。坩埚仍能看到熔体。实际晶体、界面和熔池存在空间温度梯度。温度曲线描述一个小样的等压热量收支，无法给出整炉的温度场、界面速度或实际晶棒尺寸。[NIST 硅的热化学数据](https://webbook.nist.gov/cgi/cbook.cgi?ID=C7440213&Mask=2)

## 用三个视角核对同一批粒子

**界面。** 蓝色和琥珀色标记有序程度，发亮的前沿突出正在归位的近邻。191 个位置取自金刚石型立方晶格的小切片，靠近上侧籽晶方向的位置先变得有序。调高温度时，固相里原子围绕晶格位置振动。液相里近邻关系可以重排，仍存在短程结构。高温 X 射线衍射研究测到熔融硅的近邻峰。这里不拟合实验的径向分布或配位数。[熔融硅的原位衍射](https://iopscience.iop.org/article/10.1143/JJAP.34.4124) · [过冷液硅衍射](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.95.085501)

**四面体。** 切换后，已经有序的原子显示在理想晶格位置。用浅色四面体标出四个近邻。中心向四个顶点的方向给出四个最近邻键，顶点之间的六条细线只勾勒四面体外形。边界位置的部分近邻在取样框外。晶格视图仅在局部已有四个完整近邻时标出键角。

硅的金刚石型结构可写为两套相差 (¼, ¼, ¼) 个常规晶胞的面心立方点阵。每个内部位置的四个最近邻方向等价于 (1,1,1)、(1,−1,−1)、(−1,1,−1)、(−1,−1,1)，另一子晶格取反向。任意两方向的单位向量内积为 −1/3，夹角约 **109.47°**。取 NIST SRM 640g 在 22.5 °C 下的参考晶格常数 a = 0.5431109 nm，最近邻距 a√3/4 约为 **0.2352 nm**。该数值仅供室温几何核对。高温晶格存在热膨胀和振动。[NIST SP 260-245](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.260-245.pdf#page=4) · [UC Berkeley 硅晶体结构](https://www.chu.berkeley.edu/wp-content/uploads/2020/01/Chenming-Hu_ch1-3.pdf#page=3)

**追踪。** 点选一个位置可以跟随同一个模型原子。轨迹取当前时钟最近 16% 范围内的 31 个时刻。固定样品状态观察振动时，沿用同一温度与同一固相比例，只推进运动时钟。整段轨迹都处于固相后，圆窗以该理想位置为原点，沿当前视线把横向振动位移放大 8 倍。大幅放大视图或窗口太窄时，圆窗会自动隐藏。固态振动用多个振荡分量近似，振幅取绝对温度平方根的相对比例。液体采用有界的确定性扰动和短程排斥校正，展示局部交换。该方案保留粒子编号和回拖的一致性，不求解多体势或声子谱。图示轨迹、颜色、时间和位移没有绝对测量刻度。

## Follow the growth front

The seed sets the orientation of the silicon boule. In a frame fixed to the lattice, the ordered front moves down through the illustrated slab while the puller raises the growing crystal in the laboratory frame. Condensed material releases latent heat at the interface. The lengthened shoulder, cylindrical section and bright reflection at the curved meniscus are visual landmarks. Growth progress follows the solid fraction of a small model volume. It gives no measurement of the remaining melt in the crucible.

Select **Tetrahedra** to highlight four nearest neighbours at the ideal tetrahedral angle. The six thin outline edges delineate the tetrahedron. Select an atom in the liquid to see its changing surroundings. After a complete segment of its history has settled into a site, an inset magnifies projected displacements about that site by 8×. Holding a sample fixes its temperature and ordered fraction while advancing only the motion clock. The positions illustrate ordering and thermal motion on a reversible teaching clock. The room-temperature lattice spacing serves as a reference only. A real crystal puller has thermal gradients, convective flow and a moving three-phase boundary.

## 复核 / Reproduction

`node tests/silicon153.mjs` checks the 191 sites, 288 nearest-neighbour pairs, 101 complete tetrahedra, 2,002 heating and cooling frames, sampled minimum spacing, amplitude scaling, switching to a fixed thermal state at the same instant, reversible Three.js buffers and the two moving lathed surfaces.

[晶格生成](../../src/micro/silicon153-model.js) · [微观场景](../../src/micro/silicon153.js) · [提拉装置](../../src/experiments/early.js) · [核对脚本](../../tests/silicon153.mjs)
