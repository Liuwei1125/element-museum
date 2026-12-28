import * as T from 'three'
import { specimen } from '../models/index.js'
import { frameModel, disposeModel, studioMap } from '../viewer.js'
import { labRadiance } from '../lighting/chamber.js'
import { displayAction } from './mounts.js'
import { contact } from './contact.js'
import { architecture } from './architecture.js'

// Clockwise from the entrance. Individual scales are curatorial, not measurements.
export const cases = [83, 79, 16, 6, 80, 10, 29, 14, 35, 31, 47, 8]
export const arc = (2 * Math.PI) / cases.length
const { sin, cos, max, min } = Math
const position = (i, y) => new T.Vector3(6 * sin(i * arc), y, -6 * cos(i * arc))

function display(z, i, renderer) {
  const sample = specimen(z)
  const pedestal = new T.Group()
  const offset = new T.Group()
  const action = displayAction(z)
  sample.setGalleryLight?.(true)
  sample.update?.(1.8, action, { x: 0, y: 0 })
  sample.root.traverse((o) => {
    const u = o.material?.uniforms
    if (u?.labMap) u.labMap.value = labRadiance()
    if (u?.archiveRoom) u.archiveRoom.value = labRadiance()
  })
  const bounds = frameModel(sample.root)
  const size = bounds.getSize(new T.Vector3())
  const span = { 6: 1.01, 14: 1.04, 8: 1.06, 80: 1.1, 35: 1.07 }[z] ?? 1.18
  const scale = span / max(size.x, size.y, size.z)
  offset.position.copy(bounds.getCenter(new T.Vector3())).negate()
  offset.add(sample.root)
  const pivot = new T.Group()
  pivot.add(offset)
  pivot.scale.setScalar(scale)
  pedestal.add(pivot)
  const surface = 1.05
  const shadow = contact(renderer, pedestal, pivot, surface)
  pedestal.position.copy(position(i, 0))
  pedestal.rotation.y = -arc * i
  pivot.rotation.set(
    { 14: 0.36, 80: 0, 31: 0, 6: 0.28, 83: -0.56, 8: 0, 35: 0, 10: 0 }[z] ?? 0.08,
    { 10: 0, 83: 0.29 }[z] ?? 0.15,
    0,
    'YXZ',
  )
  // The macro camera normally looks down on the tray by tilting the object.
  // Here keep the tray level and raise the approaching eye instead.
  if (z === 80) pivot.quaternion.copy(sample.root.quaternion).invert()
  let dirty = true
  function place() {
    if (!dirty) return
    pedestal.updateMatrixWorld(true)
    // Touch the exhibit to its plinth after rotation, regardless of its origin.
    const base = frameModel(pivot).min.y
    pivot.position.y += surface - base
    shadow.update()
    dirty = false
  }
  return {
    place,
    dirty: () => {
      dirty = true
    },
    pedestal,
    pivot,
    dispose() {
      shadow.dispose()
      disposeModel(sample)
      pedestal.removeFromParent()
    },
  }
}

export function rotunda(canvas, english) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(61, 1, 0.05, 32)
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setClearColor(0x0a0e14, 1)
  const removeShell = architecture(scene, renderer, english)
  scene.environment = studioMap(renderer)
  scene.environmentIntensity = 0.96
  scene.add(new T.HemisphereLight(0xf5f7ff, 0x879dba, 0.46))
  const rig = new T.Group()
  scene.add(rig)
  for (const [x, y, z, tone, intensity] of [
    [-3, 5, 4, 0xfff0d9, 1.74],
    [4, 2, -2, 0xb6dfff, 1.52],
    [0, -1, 3, 0xc8e2ff, 0.21],
  ]) {
    const lamp = new T.DirectionalLight(tone, intensity)
    lamp.position.set(x, y, z)
    rig.add(lamp)
  }
  const stands = cases.map((z, i) => ({
    z,
    i,
    center: position(i, 1.5),
    sphere: new T.Sphere(position(i, 1.66), 0.98),
    model: null,
  }))
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    projected = new T.Vector3()
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const scale = min(devicePixelRatio, 2, Math.sqrt(2150000 / (w * h)))
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false)
    camera.aspect = w / h
    camera.fov = T.MathUtils.clamp(80 - 13 * camera.aspect, 52, 74)
    camera.updateProjectionMatrix()
  }
  function draw(yaw, travel, pitch) {
    const focal = 0.5 / Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const front = ((Math.round(yaw / arc) % cases.length) + cases.length) % cases.length
    // Maintain clearance on narrow screens and when crossing a bay diagonally.
    const distance = travel * (6 - max(1.63, min(3.55, (1.46 * focal) / camera.aspect)))
    const aboveTray = T.MathUtils.smoothstep(cos(yaw - 4 * arc), 0.93, 1) * travel
    camera.position.set(distance * sin(yaw), 1.8 + 0.12 * travel + 0.79 * aboveTray, -distance * cos(yaw))
    camera.rotation.set(0.041 - 0.216 * travel + pitch, -yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    rig.rotation.y = -yaw
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const s of stands) {
      const visible = frustum.intersectsSphere(s.sphere)
      if (visible && !s.model) {
        s.model = display(s.z, s.i, renderer)
        scene.add(s.model.pedestal)
      }
      if (visible) s.model.place()
      if (s.model) s.model.pedestal.visible = visible
    }
    if (travel > 0) {
      const facing = stands[front].model
      if (facing) {
        const h = facing.pivot.position.y
        const pitch = Math.atan2(h - camera.position.y, 6 - distance)
        const lock = T.MathUtils.smoothstep(cos(yaw - front * arc), 0.964, 1)
        camera.rotation.x += travel * lock * (pitch + 0.175 - 0.037)
      }
    }
    renderer.render(scene, camera)
  }
  function pick(x, y) {
    const { clientWidth: w, clientHeight: h } = canvas
    const focal = (h * 0.5) / Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    let best = 1,
      index = -1
    for (const s of stands) {
      if (!s.model?.pedestal.visible) continue
      projected.copy(s.center).applyMatrix4(camera.matrixWorldInverse)
      if (projected.z >= 0) continue
      const radius = Math.max(25, focal / -projected.z)
      projected.applyMatrix4(camera.projectionMatrix)
      const dx = (x - ((projected.x + 1) * w) / 2) / radius
      const dy = (y - ((1 - projected.y) * h) / 2) / radius
      const d = Math.hypot(dx / 0.8, dy / (dy < 0 ? 0.94 : 1.58))
      if (d < best) {
        best = d
        index = s.i
      }
    }
    return index
  }
  function turn(i, dx, dy) {
    const target = stands[i].model?.pivot
    if (!target) return
    stands[i].model.dirty()
    target.rotation.y += dx
    target.rotation.x = T.MathUtils.clamp(target.rotation.x + dy, -Math.PI / 2, Math.PI / 2)
  }
  return {
    draw,
    pick,
    turn,
    resize,
    pose: (i) => {
      const mounted = stands[i].model?.pivot
      if (!mounted) return null
      if (cos(-camera.rotation.y - i * arc) < 0.97) return mounted.quaternion.clone()
      return camera.quaternion.clone().invert().multiply(mounted.getWorldQuaternion(new T.Quaternion()))
    },
    dispose() {
      for (const s of stands) s.model?.dispose()
      removeShell()
      scene.environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.width = canvas.height = 1
    },
  }
}
