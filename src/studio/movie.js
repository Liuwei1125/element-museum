import { Vector2, Vector3, Quaternion, Euler } from 'three'
import { backdrop } from './capture.js'
import { videoWriter } from './movie-webm.js'

function signature(ctx, element, sample) {
  const { width, height } = ctx.canvas
  const s = Math.min(width, height) / 720
  const edge = 35 * s,
    bottom = height - 32 * s
  const shade = ctx.createLinearGradient(0, height - 128 * s, 0, height)
  shade.addColorStop(0, 'rgba(4,9,17,0)')
  shade.addColorStop(1, 'rgba(4,9,17,0.84)')
  ctx.fillStyle = shade
  ctx.fillRect(0, height - 128 * s, width, 128 * s)
  ctx.fillStyle = '#f0f4fc'
  ctx.textAlign = 'left'
  ctx.font = '500 ' + 34 * s + 'px system-ui, sans-serif'
  ctx.fillText(element.symbol, edge, bottom)
  const left = edge + ctx.measureText(element.symbol).width + 18 * s
  ctx.font = '500 ' + 15 * s + 'px system-ui, sans-serif'
  ctx.fillText(
    element.name + '    ' + element.english.toUpperCase() + (sample ? '   /   II' : ''),
    left,
    bottom - 18 * s,
    width - 355 * s,
  )
  ctx.font = 12 * s + 'px ui-monospace,monospace'
  ctx.fillStyle = '#c0cddd'
  ctx.fillText('ELEMENT MUSEUM   /   ' + String(element.z).padStart(3, '0'), left, bottom + 3 * s)
  ctx.textAlign = 'right'
  ctx.font = '500 ' + 15 * s + 'px system-ui, sans-serif'
  ctx.fillStyle = '#e4ecf4'
  ctx.fillText('三维模拟     3D SIMULATION', width - edge, bottom)
}

// The incoming specimen, light stand and physical state stay frozen. A short
// turntable arc returns to the shutter pose with a gentle push in the middle.
// At macro magnification track the selected plane so a detail stays in frame.
function movement(shot, rotation, seconds) {
  const { camera, pivot, booth } = shot
  const zoom = camera.zoom,
    origin = camera.position.clone()
  const focus = booth.focus
  const local = origin.clone().sub(pivot.position)
  local.z -= focus
  const point = new Vector3(),
    spin = new Quaternion(),
    euler = new Euler()
  const follow = Math.min(1, Math.max(0, (zoom - 1) * 0.85))
  const sweep = (seconds === 4 ? 0.62 : 1.04) / Math.max(1, zoom * 0.83)
  return (t) => {
    const u = t * 2 * Math.PI
    const travel = (1 - Math.cos(u)) * 0.5
    spin.setFromEuler(euler.set(0.16 * sweep * travel * Math.sin(u), sweep * travel, 0, 'YXZ'))
    pivot.quaternion.copy(spin).multiply(rotation)
    point.copy(local).applyQuaternion(spin).add(pivot.position)
    camera.position.x = origin.x + follow * (point.x - origin.x)
    camera.position.y = origin.y + follow * (point.y - origin.y)
    booth.focus = focus + (origin.z - point.z - focus) * follow
    camera.zoom = zoom * (1 + 0.047 * travel)
    camera.updateProjectionMatrix()
  }
}

export async function makeMovie(view, options) {
  const { width, height, seconds, element, sample, signal, onProgress = () => {}, framed = false } = options
  if (
    ![4, 8].includes(seconds) ||
    ![
      [1280, 720],
      [720, 1280],
      [960, 960],
    ].some(([w, h]) => w === width && h === height)
  )
    throw RangeError('Invalid film preset')
  const check = () => {
    signal?.throwIfAborted()
    if (view.booth?.cancelled) throw new DOMException('Cancelled', 'AbortError')
    if (view.renderer.getContext().isContextLost()) throw Error('Graphics context lost')
  }
  check()
  const fps = 24,
    frames = seconds * fps
  const title =
    element.symbol +
    ' / ' +
    element.name +
    ' · ' +
    element.english +
    (sample ? ' II' : '') +
    ' · 三维模拟 / 3D SIMULATION'
  const { renderer, pivot } = view
  const size = renderer.getSize(new Vector2()),
    dpr = renderer.getPixelRatio()
  const rotation = pivot.quaternion.clone(),
    scale = pivot.scale.clone()
  // Use private optics and camera state so the actual viewfinder never gets
  // film aspect, focus tracking, false-colour peaking or a temporary crop.
  const shot = Object.assign(Object.create(view), {
    camera: view.camera.clone(),
    booth: { ...view.booth, peaking: false, sampling: false, stack: null },
  })
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  const writer = await videoWriter({ width, height, seconds, fps, title })
  try {
    check()
    const { camera, booth } = shot
    camera.aspect = width / height
    if (!framed && Math.abs(camera.aspect - view.camera.aspect) > 0.003) {
      shot.fit()
      const factor = pivot.scale.x / scale.x
      camera.position.x *= factor
      camera.position.y *= factor
      booth.focus = camera.position.z - (camera.position.z - booth.focus) * factor
    }
    const motion = movement(shot, rotation, seconds)
    renderer.setPixelRatio(1)
    renderer.setSize(width, height, false)
    onProgress(0)
    for (let i = 0; i < frames; i++) {
      if (i % 2 === 0) await new Promise((resolve) => setTimeout(resolve, 0))
      check()
      motion(i / frames)
      shot.render()
      backdrop(ctx, booth.rig)
      ctx.drawImage(view.canvas, 0, 0)
      signature(ctx, element, sample)
      await writer.add(canvas, i)
      onProgress((i + 1) / (frames + 1))
    }
    check()
    const blob = await writer.finish()
    check()
    onProgress(1)
    return {
      blob,
      width,
      height,
      extension: blob.type === 'video/mp4' ? 'mp4' : 'webm',
      seconds,
      fps,
      frames,
      codec: blob.type === 'video/mp4' ? 'h264' : 'vp8',
      encoder: writer.method,
    }
  } finally {
    writer.close()
    canvas.width = canvas.height = 1
    pivot.quaternion.copy(rotation)
    pivot.scale.copy(scale)
    pivot.updateMatrixWorld(true)
    renderer.setPixelRatio(dpr)
    renderer.setSize(size.x, size.y, false)
    view.dirty = true
  }
}
