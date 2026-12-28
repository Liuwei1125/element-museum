import * as T from 'three'
import { labRadiance, sampleRoom } from '../lighting/chamber.js'

// Backdrop endpoints, three light levels, environment, key/rim CCT approximations,
// key position and emissive cards in latitude/longitude space. Radiance is linear.
export const rigs = {
  gallery: ['#1b2637', '#05070c', [1.68, 1.38, 0.215, 0.94], 0xfff6e9, 0xb4dbff, [-3, 5, 4]],
  silk: [
    '#adb3bb',
    '#535963',
    [0.94, 0.86, 0.16, 0.92],
    0xfff8f1,
    0xf2f6ff,
    [-3, 6, 2],
    [
      [-0.6, 0.58, 0.61, 0.8, 0.49, 3.5, 1, 0.98, 0.96],
      [0.78, 0.42, -0.48, 0.46, 0.76, 3.8, 0.78, 0.9, 1],
      [-0.22, 0.89, -0.18, 0.81, 0.52, 2.15, 1, 1, 1],
      [0.2, -0.55, 0.8, 1, 0.35, 0.87, 1, 0.85, 0.8],
    ],
  ],
  lab: ['#35434a', '#151d21', [0.84, 1.15, 0.21, 0.91], 0xffefc6, 0xd1fffb, [2.7, 4.4, 5.2]],
  daylight: [
    '#bcb6a4',
    '#6c5b50',
    [2.15, 0.52, 0.16, 0.79],
    0xffdfa9,
    0xd0e5ff,
    [-5, 3.6, 3],
    [
      [-0.87, 0.4, 0.32, 0.71, 0.74, 5, 0.91, 0.93, 1],
      [0.32, 0.77, -0.44, 0.54, 0.63, 1.2, 0.7, 0.81, 1],
      [-0.59, 0.29, 0.8, 0.2, 0.36, 4.5, 1, 0.78, 0.51],
      [0.8, -0.4, 0.1, 0.18, 0.74, 0.76, 1, 0.66, 0.5],
    ],
  ],
  dark: [
    '#07090c',
    '#010102',
    [0.21, 2.14, 0.05, 0.52],
    0xecf3ff,
    0xb2d9ff,
    [-5, 3, 3.8],
    [
      [-0.72, 0.3, -0.8, 0.047, 0.89, 12, 0.88, 0.9, 1],
      [0.94, 0.28, -0.34, 0.073, 1, 9, 0.6, 0.8, 1],
      [0.05, 0.8, -0.8, 0.62, 0.078, 9.7, 1, 0.91, 0.72],
      [-0.3, -0.7, 0.55, 0.55, 0.095, 2.5, 0.82, 0.95, 1],
    ],
  ],
  backlit: [
    '#f5f2e8',
    '#aeadad',
    [0.54, 3.38, 0.26, 0.72],
    0xe1eaff,
    0xffebcf,
    [-2, 2, 6],
    [
      [0, 0.12, -1, 1.42, 1.23, 6.2, 1, 0.92, 0.83],
      [-0.88, 0.5, 0.1, 0.26, 1, 1.15, 0.71, 0.89, 1],
      [0.88, 0.56, 0.3, 0.11, 0.86, 2, 1, 0.9, 0.75],
    ],
  ],
}
function panorama(name) {
  if (name === 'lab') return labRadiance()
  const w = 384,
    h = 192,
    pixels = new Uint16Array(w * h * 4)
  const v = new T.Vector3()
  const cards = rigs[name][6].map(([x, y, z, a, b, p, ...rgb]) => {
    const n = new T.Vector3(x, y, z).normalize(),
      u = new T.Vector3(z, 0, -x).normalize()
    return { n, u, d: new T.Vector3().crossVectors(n, u), a, b, p, rgb }
  })
  for (let y = 0; y < h; y++) {
    const t = ((y + 0.5) / h - 0.5) * Math.PI
    const lat = Math.cos(t)
    for (let x = 0; x < w; x++) {
      const u = ((x + 0.5) / w - 0.5) * 2 * Math.PI
      v.set(lat * Math.cos(u), Math.sin(t), lat * Math.sin(u))
      const lab = sampleRoom((x + 0.5) / w, (y + 0.5) / h)
      const dark = name === 'dark'
      const base = dark ? 0.009 : 0.046 + 0.17 * Math.max(0, v.y) + 0.116 * Math.max(0, -v.y)
      const color = lab.map(
        (r, k) => base + [1, 0.97, 0.96][k] * Math.min(3, r) * (dark ? 0.011 : name === 'silk' ? 0.04 : 0.15),
      )
      for (const box of cards) {
        const dot = v.dot(box.n)
        if (dot <= 0.2) continue
        const dx = v.dot(box.u) / dot / box.a,
          dy = v.dot(box.d) / dot / box.b
        const edge = Math.max(Math.abs(dx), Math.abs(dy))
        if (edge > 1.3) continue
        let strength =
          box.p * (1 - T.MathUtils.smoothstep(edge, name === 'silk' ? 0.7 : 0.91, 1.01)) * (1 - 0.28 * dy)
        if (name === 'daylight' && box === cards[0]) {
          strength *=
            0.08 +
            0.92 * T.MathUtils.smoothstep(Math.min(Math.abs(dx + 0.21), Math.abs(dy - 0.12)), 0.021, 0.036)
        }
        for (let k = 0; k < 3; k++) color[k] += strength * box.rgb[k]
      }
      const idx = 4 * (y * w + x)
      for (let k = 0; k < 4; k++) pixels[idx + k] = T.DataUtils.toHalfFloat(k === 3 ? 1 : color[k])
    }
  }
  const tex = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.wrapS = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function lightStand(view) {
  const { renderer, scene, lights, model } = view
  const originals = lights.children.map((l) => ({
    intensity: l.intensity,
    color: l.color.clone(),
    pos: l.position.clone(),
  }))
  const previous = {
    exposure: renderer.toneMappingExposure,
    ambient: scene.environmentIntensity,
    texture: scene.environment,
  }
  const uniforms = new Set()
  model.root.traverse((o) => {
    for (const m of [o.material].flat()) {
      for (const key of ['labMap', 'archiveRoom']) if (m?.uniforms?.[key]) uniforms.add(m.uniforms[key])
    }
  })
  const cache = new Map()
  function set(name, exposure) {
    if (!cache.has(name)) {
      if (name === 'gallery') cache.set(name, { texture: previous.texture, raw: labRadiance() })
      else {
        const raw = panorama(name)
        const pm = new T.PMREMGenerator(renderer)
        const target = pm.fromEquirectangular(raw)
        cache.set(name, { raw, target, texture: target.texture })
        pm.dispose()
      }
    }
    const { texture, raw } = cache.get(name)
    const [, , values, key, rim, position] = rigs[name]
    scene.environment = texture
    scene.environmentIntensity = (previous.ambient * values[3]) / 0.94
    for (const uniform of uniforms) uniform.value = raw
    lights.children.forEach((l, i) => {
      l.intensity = values[i]
      l.color.set([key, rim, 0xb0c6ff][i])
    })
    lights.children[0].position.fromArray(position)
    renderer.toneMappingExposure = previous.exposure * 2 ** exposure
    view.dirty = true
  }
  function dispose() {
    lights.children.forEach((l, i) => {
      l.intensity = originals[i].intensity
      l.color.copy(originals[i].color)
      l.position.copy(originals[i].pos)
    })
    scene.environment = previous.texture
    scene.environmentIntensity = previous.ambient
    renderer.toneMappingExposure = previous.exposure
    for (const u of uniforms) u.value = labRadiance()
    for (const [name, item] of cache) {
      item.target?.dispose()
      if (name !== 'lab' && name !== 'gallery') item.raw.dispose()
    }
    cache.clear()
  }
  return { set, dispose }
}
