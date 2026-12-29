# Element Museum 15.1 · 双屏展项 / Linked exhibits

[中文短片](zh/tour.mp4) · [English tour](en/tour.mp4) · [科学说明 / Guide](../../docs/atomic-world/linked151.md) · [15.0](../linked/README.md)

两部无声短片由单文件展馆逐帧截取。1920 × 1080，24 fps，每种语言 672 帧，28 秒。含氢气球燃烧亮光。请保留“宏观模拟”和“微观示意”的标识，避免自动播放。

The two silent tours show the running application. Keep the macro and model labels visible. The balloon scene contains a flash. Offer manual playback. All 28 stills show program output with the reference player closed. Neither tour uses external footage.

| Seconds | 中文 | English |
| --- | --- | --- |
| 0–4 | [磁场](zh/pinning.jpg) · [磁通钉扎](zh/vortices.jpg) | [Magnetic field](en/pinning.jpg) · [Pinning](en/vortices.jpg) |
| 4–8 | [氢气球](zh/hydrogen.jpg) · [追踪氢](zh/water.jpg) | [Hydrogen](en/hydrogen.jpg) · [Follow H](en/water.jpg) |
| 8–12 | [铁丝绒](zh/steel.jpg) · [氧与铁表面](zh/iron-surface.jpg) | [Steel wool](en/steel.jpg) · [Surface](en/iron-surface.jpg) |
| 12–16 | [化学波](zh/waves.jpg) · [钌配合物](zh/ruthenium.jpg) | [Chemical waves](en/waves.jpg) · [Ru complex](en/ruthenium.jpg) |
| 16–20 | [碘升华](zh/iodine.jpg) · [追踪分子](zh/pair.jpg) | [Iodine](en/iodine.jpg) · [Track I₂](en/pair.jpg) |
| 20–24 | [金溶胶](zh/gold.jpg) · [偶极响应](zh/dipoles.jpg) | [Colloidal gold](en/gold.jpg) · [Dipoles](en/dipoles.jpg) |
| 24–28 | [量子点](zh/dots.jpg) · [发射峰对比](zh/spectra.jpg) | [Quantum dots](en/dots.jpg) · [Emission](en/spectra.jpg) |

## Reproduce / 复现

With Chrome, Node and FFmpeg with libx264 installed, run `npm ci` and `npm run build`. Run `npm run press:linked151` to capture the stills. Run `npm run press:tour151` to capture the videos. Rebuild the landing pages with `npm run build:site` after replacing the stills. All originals are rendered locally. No extra network request is needed during capture.

图版按情节选取相位，并非从影片裁出的帧。设备的显卡、字体和抗锯齿会影响细节。素材署名与再利用见[授权说明](../../docs/ASSETS.md)。
