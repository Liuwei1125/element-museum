import * as T from 'three'
import { Viewer } from '../viewer.js'
import { specimen } from '../models/index.js'
import { tr } from '../i18n/index.js'
import { displayAction } from './mounts.js'

// All dimensions belong to the virtual presentation. They are not sample
// measurements. The camera pose and the display are in local XR metres.
const yAxis = new T.Vector3(0, 1, 0)
const forward = new T.Vector3(0, 0, -1)
const viewHeading = new T.Vector3()
function standFacing(group, eye) {
  const dx = eye.x - group.position.x,
    dz = eye.z - group.position.z
  group.rotation.y = Math.atan2(dx, dz)
}

// Generate the facing side of the exhibition label locally. A mesh remains
// visible even on immersive devices that don't implement DOM overlays.
function caption(parent, element, ar) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 184
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#0c141f'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#8adbdc'
  ctx.fillRect(0, 0, 6, 184)
  ctx.font = '500 80px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(element.symbol, 109, 117, 152)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#f6faff'
  ctx.font = '500 43px system-ui, sans-serif'
  ctx.fillText(
    String(element.z).padStart(3, '0') + '     ' + element.name + '    ' + element.english.toUpperCase(),
    224,
    70,
    768,
  )
  ctx.fillStyle = '#b4c5d6'
  ctx.font = '32px system-ui, sans-serif'
  ctx.fillText(
    ar
      ? tr('三维模拟 · 非原尺寸 · 轻触控制旋转', '3D simulation · Not to scale · Tap to turn')
      : tr(
          '三维模拟 · 非原尺寸 · 扳机控制旋转 · 系统键退出',
          '3D simulation · Not to scale · Trigger to turn · System exit',
        ),
    224,
    136,
    772,
  )
  const label = new T.CanvasTexture(canvas)
  label.colorSpace = T.SRGBColorSpace
  label.anisotropy = 4
  const width = ar ? 0.18 : 0.4
  const panel = new T.Mesh(
    new T.PlaneGeometry(width, (width * canvas.height) / canvas.width),
    new T.MeshBasicMaterial({ map: label, toneMapped: false }),
  )
  panel.position.set(0, ar ? 0.018 : -0.061, ar ? 0.137 : 0.276)
  panel.rotation.x = ar ? -0.85 : -0.29
  parent.add(panel)
}

function contact(parent, ar) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  shade.addColorStop(0, '#00000ba8')
  shade.addColorStop(0.54, '#00000958')
  shade.addColorStop(1, '#00000600')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 128, 128)
  const w = ar ? 0.25 : 0.54
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, w),
    new T.MeshBasicMaterial({
      transparent: true,
      map: new T.CanvasTexture(canvas),
      depthWrite: false,
      toneMapped: false,
    }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.position.y = 0.001
  parent.add(plane)
}

// A passive colonnade gives binocular depth references without adding
// more shadow passes to the headset. The material repeats once per bay.
function alcove(parent) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 768
  const ctx = c.getContext('2d')
  const shade = ctx.createLinearGradient(0, 0, 0, c.height)
  for (const [t, color] of [
    [0, '#111c2a'],
    [0.3, '#263749'],
    [0.7, '#192738'],
    [1, '#0e1720'],
  ])
    shade.addColorStop(t, color)
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.beginPath()
  ctx.moveTo(64, 740)
  ctx.lineTo(64, 265)
  ctx.arc(256, 265, 192, Math.PI, 2 * Math.PI)
  ctx.lineTo(448, 740)
  ctx.lineWidth = 16
  ctx.strokeStyle = '#0c141d'
  ctx.stroke()
  const pool = ctx.createRadialGradient(256, 164, 0, 256, 161, 470)
  pool.addColorStop(0, '#53728c')
  pool.addColorStop(0.55, '#26394c')
  pool.addColorStop(1, '#0d1824')
  ctx.fillStyle = pool
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#907b60'
  ctx.stroke()
  ctx.fillStyle = '#baa07a'
  ctx.fillRect(0, 739, c.width, 2)
  const wallMap = new T.CanvasTexture(c)
  wallMap.colorSpace = T.SRGBColorSpace
  wallMap.wrapS = T.RepeatWrapping
  wallMap.repeat.x = 12
  wallMap.offset.x = 0.5
  const wall = new T.Mesh(
    new T.CylinderGeometry(3.8, 3.8, 3.35, 120, 1, true),
    new T.MeshBasicMaterial({ map: wallMap, side: T.BackSide, toneMapped: false }),
  )
  wall.position.y = 0.675
  parent.add(wall)
  const vault = new T.Mesh(new T.CircleGeometry(4, 96), new T.MeshBasicMaterial({ color: 0x182536 }))
  vault.rotation.x = Math.PI / 2
  vault.position.y = 2.35
  parent.add(vault)
  for (const [r, y] of [
    [3.69, 2.28],
    [3.67, -0.992],
    [1.26, 2.32],
  ]) {
    const strip = new T.Mesh(
      new T.TorusGeometry(r, 0.009, 5, 96),
      new T.MeshBasicMaterial({ color: 0xf6daba, toneMapped: false }),
    )
    strip.rotation.x = Math.PI / 2
    strip.position.y = y
    parent.add(strip)
  }
}

function placeHint() {
  const c = document.createElement('canvas')
  c.width = 832
  c.height = 105
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#0a192ad9'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#f1f6ff'
  ctx.textAlign = 'center'
  ctx.font = '500 36px system-ui, sans-serif'
  ctx.fillText(tr('轻触圆环放置，未命中时放在前方', 'Tap to place at ring or in front'), 416, 46, 790)
  ctx.font = '28px system-ui, sans-serif'
  ctx.fillStyle = '#b1cdd7'
  ctx.fillText(tr('使用设备系统键退出', 'Use system controls to exit'), 416, 84, 790)
  const label = new T.CanvasTexture(c)
  label.colorSpace = T.SRGBColorSpace
  return new T.Mesh(
    new T.PlaneGeometry(0.32, 0.041),
    new T.MeshBasicMaterial({ map: label, transparent: true, depthWrite: false, toneMapped: false }),
  )
}

function pedestal(parent) {
  alcove(parent)
  const graphite = new T.MeshStandardMaterial({ color: 0x1d2937, metalness: 0.5, roughness: 0.36 })
  const satin = new T.MeshStandardMaterial({ color: 0x4b6071, metalness: 0.79, roughness: 0.3 })
  const accent = new T.MeshBasicMaterial({ color: 0x8ed5d7, toneMapped: false })
  function lathe(rTop, rBottom, h, y, mat) {
    const mesh = new T.Mesh(new T.CylinderGeometry(rTop, rBottom, h, 72), mat)
    mesh.position.y = y
    parent.add(mesh)
  }
  lathe(0.263, 0.27, 0.019, -0.0095, satin)
  lathe(0.27, 0.27, 0.003, -0.0205, accent)
  lathe(0.27, 0.256, 0.096, -0.07, graphite)
  lathe(0.213, 0.23, 0.012, -0.124, satin)
  lathe(0.198, 0.14, 0.78, -0.52, graphite)
  lathe(0.24, 0.3, 0.06, -0.94, satin)
  lathe(0.3, 0.31, 0.004, -0.972, accent)
  lathe(0.31, 0.314, 0.026, -0.987, graphite)
  lathe(7, 7, 0.02, -1.011, new T.MeshStandardMaterial({ color: 0x121b27, roughness: 0.52, metalness: 0.2 }))
  for (const r of [0.47, 1.46, 2.45, 3.44]) {
    const line = new T.Mesh(new T.RingGeometry(r, r + 0.002, 128), satin)
    line.rotation.x = -Math.PI / 2
    line.position.y = -0.9995
    parent.add(line)
  }
}

// The normal catalog renderer owns PMREM targets, textures and a live camera.
// Build a separate slot without its input listeners, observers or desktop loop.
export function createStage(renderer, element, ar, disposals, showHint) {
  const slot = new Viewer(renderer.domElement, null, { renderer })
  const { camera, scene, pivot, lights } = slot
  disposals.push(() => {
    slot.releaseSlot()
    slot.cabinet?.dispose()
  })
  slot.show(specimen(element.z))
  // Retain the displayed physical state, especially the discharge and
  // oxidation film. Immersive scale affects presentation, not this state.
  const state = displayAction(element.z)
  pivot.rotation.y = { 10: 0, 83: 0.29 }[element.z] ?? 0.15
  const scale = (ar ? 0.18 : 0.385) / Math.max(slot.size.x, slot.size.y, slot.size.z, 0.001)
  pivot.scale.setScalar(scale)
  pivot.position.y = 0.004 + (slot.size.y * scale) / 2
  camera.position.set(0, 0, 0)
  camera.near = 0.018
  camera.far = 14
  camera.updateProjectionMatrix()
  if (!ar) {
    scene.background = new T.Color(0x111b28)
    scene.fog = new T.FogExp2(0x111b28, 0.23)
  }
  const furniture = new T.Group(),
    anchor = new T.Group(),
    display = new T.Group()
  const reticle = new T.Group()
  furniture.add(anchor, reticle)
  anchor.add(display)
  scene.add(furniture)
  disposals.push(() => {
    // Do not traverse the model or the shared HDR map. The independent
    // viewer slot owns its model and materials, but not the room texture.
    pivot.removeFromParent()
    lights.removeFromParent()
    furniture.traverse((o) => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    })
    furniture.removeFromParent()
  })
  anchor.add(pivot, lights)
  lights.position.y = pivot.position.y
  // Aim the existing key, rim and fill at the specimen in XR coordinates.
  for (const lamp of lights.children) lamp.target = pivot
  const key = lights.children[0]
  const extent = ar ? 0.22 : 0.52
  Object.assign(key.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.0009
  key.shadow.mapSize.set(512, 512)
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const hint = ar && showHint ? placeHint() : null
  if (hint) furniture.add(hint)
  if (ar) {
    const mat = new T.MeshBasicMaterial({ color: 0x8df7de, side: T.DoubleSide, toneMapped: false })
    for (const [inner, outer] of [
      [0.072, 0.075],
      [0, 0.003],
    ]) {
      const ring = new T.Mesh(new T.RingGeometry(inner, outer, 64), mat)
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.001
      reticle.add(ring)
    }
  } else pedestal(display)
  caption(display, element, ar)
  contact(display, ar)
  anchor.visible = reticle.visible = false
  const eye = new T.Vector3(),
    orientation = new T.Quaternion()
  const matrix = new T.Matrix4()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let placed = false,
    spin = !reduced && !ar,
    elapsed = 1.8,
    last = 0,
    tracked = false
  function place(inFront = false) {
    if (!tracked || (!inFront && !reticle.visible)) return false
    if (inFront) {
      viewHeading.copy(forward).applyQuaternion(orientation)
      if (!ar) {
        viewHeading.y = 0
        if (viewHeading.lengthSq() < 0.01) viewHeading.copy(forward)
        viewHeading.normalize()
      }
      anchor.position.copy(eye).addScaledVector(viewHeading, ar ? 0.65 : 1.05)
      anchor.position.y -= ar ? pivot.position.y : 0.16 + pivot.position.y
    } else anchor.position.copy(reticle.position)
    standFacing(anchor, eye)
    placed = anchor.visible = true
    reticle.visible = false
    renderer.shadowMap.needsUpdate = true
    return true
  }
  return {
    get placed() {
      return placed
    },
    get spin() {
      return spin
    },
    get hit() {
      return reticle.visible
    },
    toggle() {
      spin = !spin
      return spin
    },
    place,
    reset() {
      placed = anchor.visible = reticle.visible = false
    },
    frame(time, pose, hit) {
      tracked = !!pose
      reticle.visible = false
      if (!tracked) {
        last = 0
        return
      }
      matrix.fromArray(pose.transform.matrix).decompose(eye, orientation, viewHeading)
      if (hint) {
        hint.visible = !placed
        if (hint.visible) {
          hint.quaternion.copy(orientation)
          hint.position.set(0, 0.115, -0.67).applyQuaternion(orientation).add(eye)
        }
      }
      if (!placed && !ar) place(true)
      if (!placed && hit) {
        reticle.position.setFromMatrixPosition(matrix.fromArray(hit.transform.matrix))
        reticle.visible = true
      }
      const dt = last ? Math.min(0.05, Math.max(0, (time - last) / 1000)) : 0
      last = time
      if (placed) {
        if (spin) pivot.rotateOnWorldAxis(yAxis, 0.28 * dt)
        if (!reduced) elapsed += dt
        slot.model.update?.(elapsed, state, slot.pointer)
        renderer.shadowMap.needsUpdate = spin || !reduced || renderer.shadowMap.needsUpdate
      }
      renderer.render(scene, camera)
    },
  }
}
