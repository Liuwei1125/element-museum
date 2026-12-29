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

## 15.7 · The current reverses. Does the force?

Open **Atomic world → Lab link → Nd**. Follow one slice of copper from 49% to 51.3% as a magnet falls through it. The current runs clockwise, stops, then runs counterclockwise. Watch the force arrow. Why does it keep pointing up? Try lifting the magnet back through the tube.

| Nd · A magnet falls through copper | Al · Thomson’s jumping ring |
| --- | --- |
| [![A magnet in the tube beside a view of the induced currents](press/linked157/en/brake.jpg)](press/linked157/en/brake.jpg) | [![An aluminium ring above a coil beside the field and current view](press/linked157/en/jump.jpg)](press/linked157/en/jump.jpg) |

In **Al**, rewind to **9 ms**. The ring is rising even as the magnetic force pulls it down. At 10 ms the coil current passes through zero while the ring still carries about +403 A. Then open a gap in the ring and replay the pulse.

**36 linked exhibits** · [Induction gallery](https://liuwei1125.github.io/element-museum/?lang=en#induction) · [28 s silent tour](press/linked157/en/tour.mp4) · [Plates](press/linked157/README.md) · [Model](docs/atomic-world/linked157.md) · [Film frames](docs/atomic-world/evidence157.md)

Run `npm run dev` on 15.7 to open the [falling magnet](http://127.0.0.1:5482/?lang=en#micro/reaction/60) or [jumping ring](http://127.0.0.1:5482/?lang=en#micro/reaction/13). The public site and downloads may still show earlier builds.

## 15.6 · Why does the rotor stop twice?

Open **Atomic world → Lab link → Te**. Choose **Steady**, then switch between **Open** and **Short**. The rotor stops in both cases. One gives 5.08 V and the other carries 2.54 A. Watch the electrons and holes in **Balance** to see which is which. Choose **Match** and play past 70%. The rotor reverses. How much power reaches the load?

| Te · 2 Ω load | Te · Open circuit | Re · Type C thermocouple |
| --- | --- | --- |
| [![Rotor turning under a 100 K temperature difference](press/linked156/en/generator.jpg)](press/linked156/en/generator.jpg) | [![Opposing contributions cancel in both thermoelectric legs](press/linked156/en/balance.jpg)](press/linked156/en/balance.jpg) | [![Two tungsten–rhenium wires and a millivolt meter](press/linked156/en/thermocouple.jpg)](press/linked156/en/thermocouple.jpg) |

In **Re**, choose **Read → Pin curve → Shift both**. The temperature difference stays at 1300 K. The reading falls from 23.704 to 23.520 mV. Drag the probe in **Profile** to explore how the voltage builds up along the wires.

**34 linked exhibits in 15.6** · [Thermoelectrics](https://liuwei1125.github.io/element-museum/?lang=en#thermal) · [Silent tour](press/linked156/en/tour.mp4) · [Plates](press/linked156/README.md) · [Equations and limits](docs/atomic-world/linked156.md)

Run `npm run dev` on 15.6 to open the [generator](http://127.0.0.1:5482/?lang=en#micro/reaction/52) or the [thermocouple](http://127.0.0.1:5482/?lang=en#micro/reaction/75). The public site and downloads may still show earlier builds.

## 15.5 · Which way does the current flow?

Open **Atomic world → Lab link → Se**. Pulse the light at ¼ speed and switch to **Vacancy**. As one electron fills a vacancy to its left, the hole steps right. Pin the curve and set the bias to zero. Does light still create pairs?

| Drift in a clear film | Photoconductivity | Discharge |
| --- | --- | --- |
| [![The distribution of electron displacements](press/linked155/en/drift.jpg)](press/linked155/en/drift.jpg) | [![Selenium and its two kinds of mobile charge](press/linked155/en/selenium.jpg)](press/linked155/en/selenium.jpg) | [![A lamp glows as current reverses](press/linked155/en/discharge.jpg)](press/linked155/en/discharge.jpg) |

**32 linked exhibits in 15.5** · [28 s tour](press/linked155/en/tour.mp4) · [Bilingual plates](press/linked155/README.md) · [Models and limits](docs/atomic-world/linked155.md)

Run `npm run dev` on 15.5 to open [In](http://127.0.0.1:5482/?lang=en#micro/reaction/49), [Se](http://127.0.0.1:5482/?lang=en#micro/reaction/34) or [Ta](http://127.0.0.1:5482/?lang=en#micro/reaction/73). Public downloads and the live site may lag behind.

## 15.4 · One molecule turns back. Why is the other side darker?

Choose **Lab link → Br₂ → Track**. Move to 20%, then to the end. Molecule 003 returns left while the right half gains 199 molecules. Try **Equal** to watch exchange continue at zero expected net flux. In **Pd**, follow a hydrogen atom into a metal and watch a reflected spot move.

| Tracing bromine | Six neighbours in palladium |
| --- | --- |
| [![One molecule and the whole cell](press/linked154/en/trace.jpg)](press/linked154/en/trace.jpg) | [![Hydrogen in an octahedral site](press/linked154/en/octahedron.jpg)](press/linked154/en/octahedron.jpg) |

**29 linked exhibits in 15.4** · [28 s tour](press/linked154/en/tour.mp4) · [Bilingual plates](press/linked154/README.md) · [Model and limits](docs/atomic-world/linked154.md)

Run `npm run dev` on this version to open [bromine](http://127.0.0.1:5482/?lang=en#micro/reaction/35) or [palladium](http://127.0.0.1:5482/?lang=en#micro/reaction/46). The public site and downloads may still show earlier builds.

## 15.3 · Why does water warm as it starts to freeze?

Open **Atomic world → Lab link → N → Pure water**. Choose **No seed**, then tap the supercooled water. Watch the two curves as ice branches grow from your fingertip. Latent heat raises the temperature briefly. As freezing continues, the temperature levels off while the solid fraction rises.

| Ice growing in supercooled water | Four neighbours in silicon | The melting gallium spoon |
|:---|:---|:---|
| [![Ice growing in supercooled water](press/linked153/en/ice.jpg)](press/linked153/en/ice.jpg) | [![Four neighbours in silicon](press/linked153/en/tetrahedron.jpg)](press/linked153/en/tetrahedron.jpg) | [![The melting gallium spoon](press/linked153/en/gallium.jpg)](press/linked153/en/gallium.jpg) |

Version 15.3 included **27 linked exhibits**. Set the bath temperature, select a silicon or gallium atom and choose **Hold and track** to inspect motion at a fixed thermal state. The rose footage is independent of the pure-water model.

[Watch the silent 28-second tour](press/linked153/en/tour.mp4) · [Plates](press/linked153/README.md) · [Evidence and model limits](docs/atomic-world/linked153.md)

After starting `npm run dev` open [H₂O](http://127.0.0.1:5482/?lang=en#micro/reaction/7) · [Si](http://127.0.0.1:5482/?lang=en#micro/reaction/14) · [Ga](http://127.0.0.1:5482/?lang=en#micro/reaction/31). The public site and downloads may still show an earlier release.

## 15.2 · Why do elements glow in different colours?

[Watch the 28-second silent tour](press/linked152/en/tour.mp4) · [Read the data sources and model notes](docs/atomic-world/linked152.md)

Open **Atomic world → Spectra**. Pick a yellow helium line, then a blue one. When an atom drops from a higher energy state to a lower one, it can emit a photon. A larger energy gap gives the photon a higher frequency and a shorter wavelength. Each element has a characteristic pattern of energy levels and allowed transitions, so its lines can help identify it.

| Helium discharge · near 587.6 nm | Lithium flame · near 670.8 nm | Boron flame · near 546.5 nm |
|:---|:---|:---|
| [![Helium light dispersed beside a model of photon emission](press/linked152/en/helium.jpg)](press/linked152/en/helium.jpg) | [![A crimson flame beside a wave packet for a lithium emission line](press/linked152/en/lithium.jpg)](press/linked152/en/lithium.jpg) | [![A green flame beside a model of a BO₂ emission band](press/linked152/en/boron.jpg)](press/linked152/en/boron.jpg) |
| Choose **States**, then **One emission**. Which state lights up first after the collision? | Select **Resolve pair**. Narrow the instrument bandwidth until you can see two red lines. | Pin an atomic spectrum and compare it with a green BO₂ band. Many closely spaced transitions contribute to the band. |

The museum now links **24 experiments** to microscopic views. Compare **12 light sources** using 62 lines from 10 neutral atomic species and 8 reference positions for molecular bands. A single line can differ in colour from the glow of the whole source. Pin one line, select another and adjust the power ratio to see what their combined light looks like.

The public site and latest download may show an earlier release. Run `npm run dev` with the 15.2 source to open [helium](http://127.0.0.1:5482/?lang=en#micro/spectra/he), [lithium](http://127.0.0.1:5482/?lang=en#micro/spectra/li), [boron](http://127.0.0.1:5482/?lang=en#micro/spectra/b) or the [mixed-gas globe](http://127.0.0.1:5482/?lang=en#micro/spectra/mix) locally.

## 15.1 · One timeline, two scales, 15 experiments

[Watch the 28-second tour](press/linked151/en/tour.mp4) · [Browse the gallery](press/linked151/README.md) · Silent, with a bright flash during combustion.

Open **Atomic world → Lab link**. Pause a burst of light, rewind the experiment and watch the microscopic model change alongside it. Seven new views take you from the expanding front of a flame to the glow of a nanocrystal.

| [H · Hydrogen balloon](docs/atomic-world/combustion151.md) | [Y · Flux pinning](docs/atomic-world/pinning151.md) | [Cd · Quantum dots](docs/atomic-world/nanolight151.md) |
|:---|:---|:---|
| [![A balloon bursting beside a model of hydrogen combining with oxygen](press/linked151/en/hydrogen.jpg)](press/linked151/en/hydrogen.jpg) | [![A levitating magnet and a cutaway of the superconducting ceramic](press/linked151/en/pinning.jpg)](press/linked151/en/pinning.jpg) | [![Five vials of cadmium selenide quantum dots and a model of light emission](press/linked151/en/dots.jpg)](press/linked151/en/dots.jpg) |
| Select **Follow H into water**. Count four hydrogen nuclei before the flash and find them in two water molecules afterwards. | Adjust **Side push**, then select **Release magnet**. As the magnet swings back, look for the defects that pin the vortices. | Select **Compare sizes**. Which vial gives off the reddest light? Check the photon energy as you move from smaller dots to larger ones. |

The other four additions let you inspect the oxide layer on **steel wool**, follow a **chemical wave** past a probe, track **iodine** from vapour to crystal and change the spacing of **gold nanoparticles**. The two views share key events. The models illustrate mechanisms and conservation laws at different scales. [Scientific sources and model limits](docs/atomic-world/linked151.md)

You can also try [hydrogen](http://127.0.0.1:5482/?lang=en#micro/reaction/1), [flux pinning](http://127.0.0.1:5482/?lang=en#micro/reaction/39), [quantum dots](http://127.0.0.1:5482/?lang=en#micro/reaction/48) or [chemical waves](http://127.0.0.1:5482/?lang=en#micro/reaction/44) locally.

## 15.0 · The first eight linked experiments

When the glare fades, where has the oxygen gone? Open **Atomic world → Lab link → Mg**. Drag the timeline from the burning ribbon to the white residue. Switch to **Oxygen** and follow two oxygen atoms into the magnesium oxide lattice.

| [Burning magnesium](docs/atomic-world/magnesium.md) | [Potassium on water](docs/atomic-world/potassium.md) |
|:---|:---|
| [![Magnesium ribbon and the model of its reaction with oxygen](press/linked/en/magnesium.jpg)](press/linked/en/magnesium.jpg) | [![Potassium at the water surface alongside the particle model](press/linked/en/potassium.jpg)](press/linked/en/potassium.jpg) |
| **Mg** · Check the electron balance. How many electrons do two magnesium atoms give up in total? | **K** · Select **Hydrogen**, rewind to first contact and follow the two marked hydrogen nuclei from water to H₂. |

The other six linked views cover **copper on iron, the silver tree, tin crystals, golden rain, antimony sulfide and bismuth terraces**. The views share events on the timeline. Particle motion, relative scale and timing are illustrative. The electron counts describe the net reaction. [Read the model notes](docs/atomic-world/linked.md)

After `npm run dev`, open [magnesium](http://127.0.0.1:5482/?lang=en#micro/reaction/12) or [potassium](http://127.0.0.1:5482/?lang=en#micro/reaction/19) locally.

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

Run `npm run test:micro` for the numerical checks, including atom and charge balance. After building, `node tests/linked-browser.mjs` checks the paired views in the offline file with Playwright. It inspects both rendered canvases and exercises the timeline. Use `npm run test:browser` for the full browser suite, including the homepage.

## Help curate the next exhibit

Found an inaccurate color or a hard-to-use control? [Save a visit note locally](https://liuwei1125.github.io/element-museum/?lang=en#feedback) or [open an issue](https://github.com/Liuwei1125/element-museum/issues/new/choose). An element symbol, camera angle and source link can make a correction reproducible.

[Roadmap](docs/ROADMAP.md) · [Changes](CHANGELOG.md) · [Press kit](docs/LAUNCH.md) · [Film production](tools/film/README.md)

Original code is available under [MIT](LICENSE). Media, fonts and data have separate terms. Check the [credits and reuse conditions](docs/ASSETS.md) before redistributing them.
