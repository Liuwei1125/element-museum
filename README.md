<p align="center">English · <a href="README.zh-CN.md">简体中文</a></p>

[![Element Museum. A stepped bismuth crystal seen in the light. Open the interactive collection.](press/kit/github.jpg)](https://liuwei1125.github.io/element-museum/?lang=en)

# Element Museum

**An interactive 3D periodic table you can take offline.** Turn a crystal, dip an iron strip and pause a splash in midair. Explore all 118 elements in English and Simplified Chinese, with a photography studio and 119 interactive demonstrations.

[**Visit the museum ↗**](https://liuwei1125.github.io/element-museum/?lang=en)　·　[20-second film](https://liuwei1125.github.io/element-museum/?lang=en#film)　·　[Offline edition](https://github.com/Liuwei1125/element-museum/releases/latest)　·　[Science & sources](docs/ASSETS.md)

## Three things to try

| [Copper on iron](https://liuwei1125.github.io/element-museum/experiment/copper-on-iron/) | [Silver tree](https://liuwei1125.github.io/element-museum/experiment/silver-tree/) | [Potassium on water](https://liuwei1125.github.io/element-museum/experiment/potassium-water/) |
|:---|:---|:---|
| [![Copper deposited at the waterline](site/media/iron.webp)](https://liuwei1125.github.io/element-museum/experiment/copper-on-iron/) | [![Branching silver crystals](site/media/silver.webp)](https://liuwei1125.github.io/element-museum/experiment/silver-tree/) | [![A spray of droplets above the water](site/media/splash.webp)](https://liuwei1125.github.io/element-museum/experiment/potassium-water/) |
| Dip the virtual strip halfway. Lift it, look for a copper edge, then try another depth. | Follow a single branch. Pause as it forks and turn the camera to see behind it. | Slow the replay to ¼ speed. Scrub past the flash and look for the reflection of a droplet. |

**Light and sound** · The film and some demonstrations contain bright flashes. The film is silent and starts on request. The museum has sound controls. These are educational simulations for virtual observation only. Do not attempt the reactions.

## 15.0 · Eight experiments at two scales

When the glare fades, where has the oxygen gone? Open **Atomic world → Lab link → Mg**. Drag the timeline from the burning ribbon to the white residue. Switch to **Oxygen** and follow two oxygen atoms into the magnesium oxide lattice.

| [Burning magnesium](docs/atomic-world/magnesium.md) | [Potassium on water](docs/atomic-world/potassium.md) |
|:---|:---|
| [![Magnesium ribbon and the model of its reaction with oxygen](press/linked/en/magnesium.jpg)](press/linked/en/magnesium.jpg) | [![Potassium at the water surface alongside the particle model](press/linked/en/potassium.jpg)](press/linked/en/potassium.jpg) |
| **Mg** · Check the electron balance. How many electrons do two magnesium atoms give up in total? | **K** · Select **Hydrogen**, rewind to first contact and follow the two marked hydrogen nuclei from water to H₂. |

The other six linked views cover **copper on iron, the silver tree, tin crystals, golden rain, antimony sulfide and bismuth terraces**. The views share events on the timeline. Particle motion, relative scale and timing are illustrative. The electron counts describe the net reaction. [Read the model notes](docs/atomic-world/linked.md)

These views are in the 15.0 source and its offline build. The public site and latest download may show an earlier release. After `npm run dev`, open [magnesium](http://127.0.0.1:5482/?lang=en#micro/reaction/12) or [potassium](http://127.0.0.1:5482/?lang=en#micro/reaction/19) locally.

## 14.5 · Atomic world

[<img src="site/media/hydrogen-cloud.jpg" width="420" alt="Two lobes of a hydrogen 2p orbital. Colour encodes wavefunction sign.">](docs/atomic-world/cloud.md)

[Eight views of the exhibit](press/atomic/README.md)

Open **Atomic world** in the 14.5 web or offline build. Take one simulated position measurement of an electron in a hydrogen 2p state. Repeat with 100,000 identically prepared atoms. Try a central XY slice to find the nodal plane.

- [Redox](docs/atomic-world/redox.md) · Dip the strip halfway and compare A and B. Then grow a silver tree and see how copper changes roles.
- [Proton relay](docs/atomic-world/protons.md) · Drag H₁ along a hydrogen bond. After three transfers, compare the marked nucleus with the positive charge.
- [Atomic atlas](docs/atomic-world/atom.md) · Switch between ⁶³Cu and ⁶⁵Cu, then inspect Cu²⁺. Select a shell to see occupancy or scan a slice of ⁷Li.
- [Emission spectra](docs/atomic-world/spectra.md) · Pin the hydrogen lines and switch to neon. Drag the wavelength ruler to inspect each energy gap.

The [roadmap](docs/ROADMAP.md) covers all 119 demonstrations. The first three linked experiments explore metal displacement. The model notes explain the scope of each view.

## Follow the light

<a href="https://liuwei1125.github.io/element-museum/element/bismuth/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="press/kit/01-museum.jpg"><img src="press/video/bismuth-loop.webp" width="100%" alt="A simulated hopper crystal turning through the light"></picture></a>

**83 · Bismuth**　Trace one edge of the stepped crystal as it turns. Then open the [photography studio](https://liuwei1125.github.io/element-museum/museum/?from=home&lang=en#studio/C) and try the same lighting on a cut diamond. Adjust focus, choose a background and save a picture.

Continue with [tin crystals](https://liuwei1125.github.io/element-museum/experiment/tin-crystals/), [golden rain](https://liuwei1125.github.io/element-museum/experiment/golden-rain/), [antimony sulfide](https://liuwei1125.github.io/element-museum/experiment/antimony-sulfide/), [bismuth growth](https://liuwei1125.github.io/element-museum/experiment/growing-bismuth/) or [magnesium](https://liuwei1125.github.io/element-museum/experiment/burning-magnesium/).

## What is real here?

The camera moves through scenes drawn by Three.js. Shape, timing, exposure and sound are artistic interpretations. Some processes are sped up. You can compare selected scenes with published evidence.

- **118 element records** include properties, chemistry, history and uses. The extra demonstration pairs iron and copper. Some entries use instruments, samples of compounds or research records where no visible elemental specimen exists.
- **118 reference pictures** include 70 catalogued as elemental samples. Comparison videos, instrument footage, field recordings and synthesized effects have separate credits. A sound in the mix does not establish that the experiment was recorded with it.
- [Source inventory](docs/media-manifest.json) · [Physical data](docs/ASSETS.md) · [Detector exhibits](docs/detection-experiments.md) · [Current test coverage](docs/VALIDATION.md)

## Run it

For a classroom or a train journey, download **Element-Museum-Offline** from [Releases](https://github.com/Liuwei1125/element-museum/releases/latest), extract it and open `Element-Museum.html`. The exhibits and included media work without a connection. External citations still need internet access. Use a WebGL 2 browser for interactive 3D. A static view is available on unsupported devices.

For development, use Node.js 24.12 or newer and npm.

```sh
git clone https://github.com/Liuwei1125/element-museum.git
cd element-museum
npm ci
npm run dev
```

[Open the development museum](http://127.0.0.1:5482/). To preview the complete website, stop the dev server and run the following.

```sh
npm run build
npm test
npm run preview
```

Visit [the local homepage](http://127.0.0.1:5398/). Serve `publish/` as a static site. The self-contained file lands in `offline/`. [Build, test and release guide](CONTRIBUTING.md)

Run `npm run test:micro` for the numerical checks, including atom and charge balance. After building, `node tests/linked-browser.mjs` checks the paired views in the offline file with Playwright. It inspects both rendered canvases and exercises the timeline.

## Help curate the next exhibit

Found an inaccurate color or a hard-to-use control? [Save a visit note locally](https://liuwei1125.github.io/element-museum/?lang=en#feedback) or [open an issue](https://github.com/Liuwei1125/element-museum/issues/new/choose). An element symbol, camera angle and source link can make a correction reproducible.

[Roadmap](docs/ROADMAP.md) · [Changes](CHANGELOG.md) · [Press kit](docs/LAUNCH.md) · [Film production](tools/film/README.md)

Original code is available under [MIT](LICENSE). Media, fonts and data have separate terms. Check the [credits and reuse conditions](docs/ASSETS.md) before redistributing them.
