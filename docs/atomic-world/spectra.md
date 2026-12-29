# 14.5 · 一束光的来历 / Reading an emission line

这里保留 14.5 的氢、氖模型记录。新界面的用法、十二种光源及碰撞门槛见 [15.2 光谱实验 / Current exhibit](linked152.md)。

## 三次观察

1. 从电子云点「去氢气光谱管找红线」。拖动下方的波长尺，或用方向键选择 Hα 到 Hδ。每条线给出一组初态与终态、选定的空气波长、跃迁光子能量和频率。Hα 属于 n = 3 → 2，和电子云里的 1s 与 2p 相干叠加分开观察。
2. 留存氢的对照谱，切到纯氖。两排使用同一个 380–740 nm 标尺。选 640.22 nm，观察跃迁末态仍是激发态。关掉电源可见管体变暗。点单次发射或循环，再拖动播放条定格跃迁前后。
3. 切换混合气体，拖动球面，观察光丝向接触区聚集。这里是许多碰撞与激发事件共同产生的放电区域。旁边只列中性氖的部分可见谱线，不能据此确定混合物的成分或浓度。

## Data and approximations

- The [NIST Handbook H I strong lines](https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable2.htm) give the four air wavelengths used here. For multiplets we select one component. The level labels follow [H I persistent lines](https://physics.nist.gov/PhysRefData/Handbook/Tables/hydrogentable3.htm). We approximate the energy in eV by 13.5984346 × (¼ − 1/n²) and omit fine structure from the energy calculation.
- The [NIST Handbook Ne I persistent lines](https://physics.nist.gov/PhysRefData/Handbook/Tables/neontable3.htm) give 15 selected air wavelengths, term values and J. The electronic labels abbreviate the configurations. The upper and lower term values identify the individual transition when the short labels repeat. Subtract the two wavenumbers in cm⁻¹ and multiply by hc ≈ 1.239841984332 × 10⁻⁴ eV cm. Frequency follows from ΔE/h. Air wavelength differs slightly from hc/ΔE, the vacuum wavelength.
- [Data and palette](../../src/micro/lines.js) · [Exhibit](../../src/micro/spectra.js) · [Cross-checks](../../tests/lines.mjs) · [Browser tests](../../tests/spectra-browser.mjs). The wavelength axis is linear. The vertical spacing, glow, wave symbol, excitation timing, tube colours and relative intensities are illustrative. Selecting a line inspects one transition while the whole tube retains its combined glow. Power controls the scene, the playhead controls the diagram. The globe uses the museum's mixture model and a ray intersection with the glass to indicate the touch region.

画面没有读取光谱仪或相机的实时数据。波纹表示一份辐射能量，不能读作光子或电子的空间轨迹。单次发射示意放慢至 3.8 秒，240 等分便于暂停和对照。
