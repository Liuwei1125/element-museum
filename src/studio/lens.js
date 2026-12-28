// 12.0 study. The source camera is read only. Off-axis lens rays must stay
// registered on the focus plane in every padded tile, including edge tiles.
import { Vector3 } from 'three'

export function* regions(width, height, tileWidth = 1920, tileHeight = 1080, pad = 16) {
  if (
    ![width, height, tileWidth, tileHeight, pad].every(Number.isSafeInteger) ||
    Math.min(width, height, tileWidth, tileHeight) < 1 ||
    pad < 0
  )
    throw RangeError('Invalid tile dimensions')
  for (let y = 0; y < height; y += tileHeight)
    for (let x = 0; x < width; x += tileWidth) {
      const w = Math.min(tileWidth, width - x),
        h = Math.min(tileHeight, height - y)
      yield { width, height, x, y, w, h, pad, renderWidth: w + pad * 2, renderHeight: h + pad * 2 }
    }
}
export function exposureCamera(source, region, focus, aperture, n, i) {
  if (!source.isPerspectiveCamera || source.parent || source.view?.enabled)
    throw TypeError('Expected a detached, uncropped perspective camera')
  if (
    !(focus > 0 && aperture > 0 && Number.isFinite(focus + aperture)) ||
    !Number.isInteger(n) ||
    n < 1 ||
    !Number.isInteger(i) ||
    i < 0 ||
    i >= n
  )
    throw RangeError('Invalid optical parameters')
  const camera = source.clone()
  const { width, height, x, y, pad, renderWidth, renderHeight } = region
  camera.setViewOffset(width, height, x - pad, y - pad, renderWidth, renderHeight)
  const angle = i * 2.39996323
  const radius = n === 1 ? 0 : (0.56 / aperture) * Math.sqrt((i + 0.5) / n)
  const dx = radius * Math.cos(angle),
    dy = radius * Math.sin(angle)
  camera.position.add(new Vector3(dx, dy, 0).applyQuaternion(camera.quaternion))
  const m = camera.projectionMatrix.elements
  m[8] -= (m[0] * dx) / focus
  m[9] -= (m[5] * dy) / focus
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld(true)
  return camera
}
