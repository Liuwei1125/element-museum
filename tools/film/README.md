# Element Museum films

The two silent films and the bismuth loop come from the same Three.js exhibits as the museum. The camera, typography and timing were composed for these cuts. All reaction footage is simulated. There is no soundtrack or lab recording.

| Deliverable | Canvas | Timing |
| --- | --- | --- |
| `element-museum.mp4` | 1920 × 1080 | 20 s at 30 fps |
| `portrait.mp4` | 1080 × 1920 | 15 s at 30 fps |
| `bismuth-loop.webp` | 768 × 432 | 4 s at 18 fps |

Both MP4 cuts include brief bright flashes during magnesium combustion and the potassium reaction. Offer a poster and manual playback. The animated WebP shows only a slowly turning bismuth crystal. Use a still image for people who prefer reduced motion.

## Render

From the repository root, install the project dependencies with `npm ci`. Use Node 24 or newer, Chrome with WebGL 2, FFmpeg with libx264 and libwebp_anim, and ffprobe. A local Vite server starts and stops with the renderer. The system fonts include Iowan Old Style or Georgia, Helvetica Neue, Menlo, Songti SC and PingFang SC. Install a CJK serif and sans family before exporting the Chinese edition. Output can vary slightly across drivers and fonts.

```sh
# Inspect composition sheets in tools/film/proof-*.jpg
node tools/film/render.mjs --sample

# English films, poster frames and timed English and Chinese descriptions
node tools/film/render.mjs
node tools/film/finish.mjs

# Text-free README loop
node tools/film/render.mjs --loop

# Render the Chinese title treatment for the local press kit
node tools/film/render.mjs --zh
node tools/film/finish.mjs --zh

# Check the tracked English feature from a fresh checkout
node tools/film/finish.mjs --check --wide
```

The default output folder is `press/video`. The Chinese edition goes in `press/video/zh`. Local press assets include the portrait MP4 and Chinese editions. Use `--wide` or `--portrait` on **both** scripts for a single cut. To compare against the existing films without overwriting them, set `FILM_OUT` to another directory for both commands. It overrides the entire destination, including the language subdirectory.

`finish.mjs` decodes every video frame, tests for repeated adjacent thumbnails, checks the format and timing, then writes a JPEG cover and two WebVTT tracks per film. The `--check` option leaves all files untouched and verifies that the existing tracks match the edit.

## How it was shot

- **Bismuth** uses a browser pointer drag through the museum viewer. The circular touch indicator follows that motion. The text-free WebP takes a separate cyclic camera and lighting path.
- **Copper on iron** samples a 30 Hz immersion history. The film follows the strip in and out of the liquid. The touch indicator uses the projected location of the grip. Exhibit 119 is the paired iron and copper demonstration.
- **Silver, magnesium and potassium** use the experiments’ playback controls, with reframing and timing changes. Magnesium uses the model’s simulated neutral-density filter. The films do not document measured reaction rates.
- **Diamond** appears only in the longer edit. **Gold** closes both films.

The room illumination uses [Vintage Measuring Lab](https://polyhaven.com/a/vintage_measuring_lab) by Oliksiy Yakovlyev, Poly Haven, CC0. The existing museum renderer reads this environment from `src/lighting/measuring.hdr`.
