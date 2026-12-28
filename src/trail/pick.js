import * as T from 'three'

// Test the live instance transforms. A cached whole-tree bounding sphere can
// be stale after the time slider moves or the strip comes out of the bath.
function picked(view, model, x, y) {
  const rect = view.canvas.getBoundingClientRect()
  if (!rect.width || !rect.height || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)
    return false
  const { camera } = view
  const cast = new T.Raycaster()
  camera.updateMatrixWorld()
  model.root.updateWorldMatrix(true, true)
  cast.setFromCamera(
    new T.Vector2((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height),
    camera,
  )
  const hits = []
  const { layers } = model.deposits
  // The vessel walls are transparent. Opaque copper, iron and the solid
  // foot can hide crystals growing on the far side of the support.
  model.root.traverseVisible((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.material.visible && !o.material.transparent) o.raycast(cast, hits)
  })
  for (const hit of hits) cast.far = Math.min(cast.far, hit.distance)
  hits.length = 0
  const inverse = new T.Matrix4(),
    local = new T.Ray(),
    instance = new T.Matrix4()
  for (const layer of layers) {
    if (!layer.isInstancedMesh || !layer.count || !layer.material.visible) continue
    let visible = true
    for (let o = layer; o; o = o.parent) if (!o.visible) visible = false
    if (!visible) continue
    const { geometry, material } = layer
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    const { center, radius } = geometry.boundingSphere
    const proxy = new T.Mesh(geometry, material)
    local.copy(cast.ray).applyMatrix4(inverse.copy(layer.matrixWorld).invert())
    const a = layer.instanceMatrix.array
    const d = local.direction,
      p = local.origin
    for (let i = 0; i < layer.count * 16; i += 16) {
      // The three columns map the crystal's local basis to the deposit layer.
      // Bound each ellipsoid before the much more expensive triangle test.
      const sx = a[i] ** 2 + a[i + 1] ** 2 + a[i + 2] ** 2
      const sy = a[i + 4] ** 2 + a[i + 5] ** 2 + a[i + 6] ** 2
      const sz = a[i + 8] ** 2 + a[i + 9] ** 2 + a[i + 10] ** 2
      if (Math.min(sx, sy, sz) < 1e-18) continue
      const x = a[i + 12] - p.x + a[i] * center.x + a[i + 4] * center.y + a[i + 8] * center.z
      const y = a[i + 13] - p.y + a[i + 1] * center.x + a[i + 5] * center.y + a[i + 9] * center.z
      const z = a[i + 14] - p.z + a[i + 2] * center.x + a[i + 6] * center.y + a[i + 10] * center.z
      const along = x * d.x + y * d.y + z * d.z
      if (along < 0 || x * x + y * y + z * z - along * along > radius * radius * Math.max(sx, sy, sz)) continue
      instance.fromArray(a, i)
      proxy.matrixWorld.multiplyMatrices(layer.matrixWorld, instance)
      proxy.raycast(cast, hits)
      if (hits.length) return true
    }
  }
  return false
}

export function bindDeposits(viewer, visit) {
  if (!viewer?.canvas) return () => {}
  const canvas = viewer.canvas
  const events = new AbortController()
  let press = null
  const eligible = () =>
    viewer.model?.deposits &&
    viewer.model.seek &&
    document.body.matches('.lab:not(.armed,.unframed,.tour,.big-table)') &&
    !viewer.holdFrame &&
    !viewer.isGripping?.() &&
    !document.querySelector('dialog[open]')
  const cancel = () => {
    press = null
  }
  const moved = (e) => Math.hypot(e.clientX - press.x, e.clientY - press.y) > press.limit
  const simple = (e) =>
    e.isPrimary && e.button === 0 && !e.defaultPrevented && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey
  const signal = events.signal
  document.addEventListener('pointerdown', cancel, { capture: true, signal })
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (simple(e) && eligible() && viewer.drag.size <= 1)
        press = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          time: e.timeStamp,
          limit: e.pointerType === 'touch' ? 6 : 3,
          model: viewer.model,
        }
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (press?.id === e.pointerId && moved(e)) cancel()
    },
    { signal },
  )
  for (const name of ['pointercancel', 'lostpointercapture', 'wheel'])
    canvas.addEventListener(name, cancel, { signal })
  window.addEventListener('blur', cancel, { signal })
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (press?.id !== e.pointerId) return
      const tap = !moved(e) && e.timeStamp - press.time < 650 && viewer.model === press.model
      cancel()
      if (!tap || !simple(e) || !eligible() || viewer.drag.size > 1) return
      if (picked(viewer, viewer.model, e.clientX, e.clientY)) visit(viewer.model.deposits.z)
    },
    { signal },
  )
  return () => events.abort()
}
