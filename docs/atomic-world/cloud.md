# 14.2 · Hydrogen in three dimensions / 氢原子电子云

[实现](../../src/micro/cloud.js) · [概率模型](../../src/micro/cloud-math.js) · [GPU 密度场](../../src/micro/cloud-field.js) · [数值校验](../../tests/cloud.mjs)

## 观察路线

1. 在 **2p** 中打开波函数符号。蓝色与橙色代表所选实波函数的正负。整体变号对概率密度无影响，符号不代表电荷。转到 XY 切片，零偏移时恰好落在节面。沿 z 方向移动切片可再次看到非零密度。
2. 切到 **2s** 的中央剖面。半径为 2 a₀ 处出现球形节点对应的暗环。点击截面可读取该点的三维密度，并在曲线范围内同步选中它到核的距离。拖动径向图能查询以核为球心的球内总概率。单位体积概率密度与径向概率密度分别以 a₀⁻³ 和 a₀⁻¹ 度量。
3. 在 **采样** 中从一次位置测量开始，累积至十万次。每个点代表在同一态独立制备氢原子后的一个模拟样本。相干叠加态采样时固定相位。预生成序列便于比较同一批样本，单次测量按钮会生成新序列。
4. 观察 **相干叠加** 的上下半空间概率。拖动相位可冻结时间，两个定态单独观察时密度均静止。前往氢气光谱管可查看另一组能级之间的 Hα 线。选态、相干演化和发光是三种不同的操作。

## Assumptions and calculations

A single isolated hydrogen atom, nonrelativistic Coulomb Hamiltonian with a fixed nucleus. Spin, fine structure, recoil, external fields and coupling to the radiation field are omitted. Lengths use the Bohr radius a₀. In the renderer the physical Cartesian coordinates x, y, z map to Three.js x, −z, y respectively.

- The normalized real amplitudes are exp(−r)/√π for 1s, (2−r) exp(−r/2)/√(32π) for 2s, and z exp(−r/2)/√(32π) for 2p_z. See the University of Sheffield’s [1s](https://winter.group.shef.ac.uk/orbitron/atomic_orbitals/1s/index.html), [2s](https://winter.group.shef.ac.uk/orbitron/atomic_orbitals/2s/2s_equations.html) and [2p](https://winter.group.shef.ac.uk/orbitron/atomic_orbitals/2p/2p_equations.html) guides.
- Write a and b for the 1s and 2p_z amplitudes. For (a + exp(−iφ)b)/√2 the density is (a²+b²)/2 + ab cos φ. Integrating over z > 0 gives 1/2 + 6 cos φ / [√32 (3/2)⁴]. The cross term cancels after integration over all angles. The fixed-nucleus energy gap is 3/8 hartree. A cycle lasts 2π/(3/8) atomic time units ≈ 405.29 attoseconds. Playback stretches the cycle to eight simulated seconds. [Atomic unit of time, NIST](https://physics.nist.gov/cgi-bin/cuu/Value?aut) · [Two stationary states, University of Arizona](https://wp.optics.arizona.edu/opti511r/wp-content/uploads/sites/23/2018/01/HW2_2018.pdf#page=2)
- The measured 2p → 1s line is near 121.6 nm in the ultraviolet. Hα near 656.3 nm belongs to n=3 → 2. The cross-link opens the latter. [NIST H I lines with levels](https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable3.htm)
- The orthographic volume rendering integrates density numerically through a finite viewing region, with illustrative glow, weighted dots and per-state exposure. In signed projections, opposite signs may overlap along a ray. Isosurfaces use numerical threshold crossing and gradient shading. The model has infinite tails. Outer points can leave the viewport, and very thin surfaces can be missed at grazing angles. Use the analytic section probe and cumulative probabilities for quantitative comparison. Light intensity and point size are display encodings.
- The sample generator includes the spherical volume element. For 1s it uses a gamma radius with shape 3 and rate 2. For 2p_z it uses shape 5 and rate 1 with a cube-root law for cos θ. For 2s it proposes radii from a weighted mixture of shapes 3 and 5 at rate 1 and accepts with probability (r−2)²/(r²+4). For the coherent state it proposes from an equal mixture of the 1s and 2p_z densities and accepts with probability 1/2 + ab cos φ/(a²+b²).
- Run `node tests/cloud.mjs` to check normalization, nodes, the beat period, spatial moments over 480,000 deterministic trials, and the derivative of the cumulative distribution.
