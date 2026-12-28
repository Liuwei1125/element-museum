import { FramebufferTexture, LinearFilter, Vector2 } from 'three'
import { regions, exposureCamera } from './lens.js'
import { planFrame } from './plan.js'

// Pixel values coming off the framebuffer already have the sRGB transfer curve.
// Accumulate aperture samples as linear premultiplied radiance.
const table = Float32Array.from({ length: 256 }, (_, i) => {
  const x = i / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
})
const encode = (x) => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)
function surface(w, h, read = false) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: read })
  if (!ctx || !c.width || !c.height) throw Error('Canvas unavailable')
  return ctx
}

export async function photograph(view, options) {
  const { focus = 4.6, stop = 2.8, signal, onFrame = () => {}, transparent = false, stack = null } = options
  signal?.throwIfAborted()
  const { width, height, tw, th, pad, crop, n, exposures, shadowWidth, shadowHeight } = planFrame(options)
  if (![focus, stop].every((x) => Number.isFinite(x) && x > 0)) throw RangeError('Invalid optics')
  const { renderer: r, canvas } = view
  const size = r.getSize(new Vector2()),
    ratio = r.getPixelRatio(),
    shadows = r.shadowMap.autoUpdate
  const out = options.sheet ?? surface(crop.w, crop.h)
  const dx = options.offsetX ?? 0,
    dy = options.offsetY ?? 0
  const sample = n > 1 ? surface(tw, th, true) : null
  const sum = n > 1 ? new Float32Array(tw * th * 4) : null
  // Share the frozen scene. No mutation of the camera, booth or live shader.
  const shot = Object.create(view)
  const source = view.camera.clone()
  source.aspect = width / height
  source.updateProjectionMatrix()
  const tileState = {
    width,
    height,
    left: 0,
    bottom: 0,
    radius: Math.min(94, Math.max(22, 2 * Math.ceil(height * 0.045) - 2)),
    silhouette: null,
  }
  shot.booth = {
    rig: view.booth?.rig ?? 'gallery',
    fringe: view.booth?.fringe ?? true,
    focus,
    stop,
    stack,
    transparent,
    sampling: n > 1,
    tile: tileState,
  }
  let index = 0,
    ok = false
  try {
    r.setPixelRatio(1)
    // A single, whole-frame silhouette for the soft shadow. Rendering all
    // colour and depth tiles with the entire shadow footprint would multiply
    // the 8K work by almost an order of magnitude.
    r.setSize(shadowWidth, shadowHeight, false)
    r.render(view.scene, source)
    if (!transparent) {
      const tex = (tileState.silhouette = new FramebufferTexture(shadowWidth, shadowHeight))
      tex.magFilter = tex.minFilter = LinearFilter
      r.copyFramebufferToTexture(tex)
    }
    r.shadowMap.autoUpdate = false
    for (const part of regions(crop.w, crop.h, tw, th, pad)) {
      const tile = { ...part, width, height, x: part.x + crop.x, y: part.y + crop.y }
      const { w, h, renderWidth, renderHeight } = tile
      tileState.left = tile.x - pad
      tileState.bottom = height - tile.y - h - pad
      if (canvas.width !== renderWidth || canvas.height !== renderHeight)
        r.setSize(renderWidth, renderHeight, false)
      sum?.fill(0)
      for (let i = 0; i < n; i++) {
        signal?.throwIfAborted()
        shot.camera = exposureCamera(source, tile, focus, stop, n, i)
        shot.render()
        if (r.getContext().isContextLost()) throw Error('Graphics context lost')
        if (n === 1) {
          out.drawImage(canvas, pad, pad, w, h, dx + part.x, dy + part.y, w, h)
        } else {
          sample.globalCompositeOperation = 'copy'
          sample.drawImage(canvas, pad, pad, w, h, 0, 0, w, h)
          const rgba = sample.getImageData(0, 0, w, h).data
          for (let j = 0; j < rgba.length; j += 4) {
            const a = rgba[j + 3] / 255
            for (let k = j; k < j + 3; k++) sum[k] += a * table[rgba[k]]
            sum[j + 3] += a
          }
        }
        onFrame(++index, exposures)
        if (index % 2 === 0 || index === 1) await new Promise((resolve) => setTimeout(resolve, 0))
      }
      if (n > 1) {
        const output = out.createImageData(w, h)
        for (let j = 0; j < output.data.length; j += 4) {
          const a = sum[j + 3]
          if (a > 0) for (let k = j; k < j + 3; k++) output.data[k] = encode(sum[k] / a)
          output.data[j + 3] = (255 * a) / n
        }
        out.putImageData(output, dx + part.x, dy + part.y)
      }
    }
    signal?.throwIfAborted()
    ok = true
    return out
  } finally {
    tileState.silhouette?.dispose()
    view.portrait.params.shadowPlate.value = null
    r.shadowMap.autoUpdate = shadows
    if (sample) sample.canvas.width = 1
    if (!ok) out.canvas.width = 1
    r.setPixelRatio(ratio)
    r.setSize(size.x, size.y, false)
    view.dirty = true
  }
}
