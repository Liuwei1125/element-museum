// HDR panorama by Oliksiy Yakovlyev, Vintage Measuring Lab, Poly Haven, CC0.
// Use the same radiance field for the environment and the out-of-focus room.
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import image from './measuring.hdr?url&inline'
let panorama
export function labRadiance() {
  if (panorama) return panorama
  const raw = atob(image.slice(image.indexOf(',') + 1))
  const bytes = new Uint8Array(raw.length)
  for (let k = 0; k < bytes.length; k++) bytes[k] = raw.charCodeAt(k)
  const { width, height, data } = new HDRLoader().setDataType(T.FloatType).parse(bytes.buffer)
  const buffer = new Uint16Array(data.length)
  for (let i = 0; i < data.length; i += 4) {
    const l = data[i] * 0.25 + data[i + 1] * 0.6 + data[i + 2] * 0.15
    for (let c = 0; c < 3; c++)
      buffer[i + c] = T.DataUtils.toHalfFloat((data[i + c] * 0.59 + l * 0.41) * [1.1, 0.947, 1.07][c])
    buffer[i + 3] = T.DataUtils.toHalfFloat(1)
  }
  const tex = new T.DataTexture(buffer, width, height, T.RGBAFormat, T.HalfFloatType)
  tex.wrapS = T.RepeatWrapping
  tex.flipY = true
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  panorama = tex
  return tex
}

export function sampleRoom(s, t) {
  const { data, width, height } = labRadiance().image
  const i = (Math.floor((1 - t) * height) * width + Math.floor(((s + 0.25) % 1) * width)) * 4
  return [0, 1, 2].map((c) => T.DataUtils.fromHalfFloat(data[i + c]))
}
