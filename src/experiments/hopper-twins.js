import * as T from 'three'
import { seed, v } from './energy.js'

// Grow secondary hoppers on occupied faces of the existing crystal. The
// same voxel field drives support tests, contact shadows and the reflection
// in the melt. Work on the experiment's own mesh and texture only.
export function attachTwins(crystal, material) {
  const map = material.uniforms.growth.value
  const { width: n, data } = map.image
  const unit = 4 / n
  const random = seed(82337)
  const positions = [],
    normals = [],
    coats = [],
    steps = []
  const box = new T.BoxGeometry(1, 1, 1).toNonIndexed()
  const local = new T.Matrix4(),
    world = new T.Matrix4()
  const direction = v(),
    point = v(),
    centre = v()
  const index = (x, y, z) => {
    const a = Math.floor(x / unit + n / 2),
      b = Math.floor(y / unit + n / 2),
      c = Math.floor(z / unit + n / 2)
    return a >= 0 && a < n && b >= 0 && b < n && c >= 0 && c < n ? a + n * (b + n * c) : -1
  }
  function lamella(x, y, h, w, d, r, film, ambient) {
    local.makeTranslation(x, y, h)
    world.multiplyMatrices(frame, local)
    for (let i = 0; i < box.attributes.position.count; i++) {
      point.fromBufferAttribute(box.attributes.position, i)
      steps.push(point.x * 2, point.y * 2, point.z * 2)
      coats.push(film, ambient, w > d ? point.x * w : point.y * d)
      point.set(point.x * w, point.y * d, point.z * r).applyMatrix4(world)
      direction.fromBufferAttribute(box.attributes.normal, i).transformDirection(world)
      positions.push(point.x, point.y, point.z)
      normals.push(direction.x, direction.y, direction.z)
    }
    const a = Math.ceil((w / unit) * 1.6),
      b = Math.ceil((d / unit) * 1.6),
      c = Math.ceil((r / unit) * 1.6)
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++)
        for (let k = 0; k < c; k++) {
          point
            .set(w * ((i + 0.5) / a - 0.5), d * ((j + 0.5) / b - 0.5), r * ((k + 0.5) / c - 0.5))
            .applyMatrix4(world)
          const p = index(point.x, point.y, point.z)
          if (p >= 0) data[p] = 255
        }
  }
  const frame = new T.Matrix4()
  function hopper(x, y, z, w, d, levels, rx, ry, rz) {
    frame.makeRotationFromEuler(new T.Euler(rx, ry, rz))
    direction.set(0, 0, 1).transformDirection(frame)
    // Start just outside the desired corner and walk back to the actual
    // solid. A missed corner gets no detached crystallite.
    let anchored = false
    for (let s = 0.08; s > -0.32; s -= unit * 0.5) {
      centre.set(x, y, z).addScaledVector(direction, s)
      if (data[index(centre.x, centre.y, centre.z)]) {
        anchored = true
        break
      }
    }
    if (!anchored) return
    frame.setPosition(centre)
    const thickness = Math.min(w, d) / ((levels + 0.55) * 2.05)
    const hue = 0.014 + 0.41 * random()
    const rise = thickness * (0.79 + random() * 0.57)
    // The incomplete ledges share a dark root sunk into the host facet.
    // Each wall crosses the root so a missing corner cannot float free.
    lamella(0, 0, -0.057, w * 0.972, d * 0.972, 0.094, hue, 0.517)
    let a = 0,
      b = 0
    for (let i = 0; i < levels; i++) {
      const step = thickness * (0.776 + 0.367 * random())
      const edge = (levels - i) * rise
      const tint = hue + i * 0.022
      for (let side = 0; side < 4; side++) {
        const across = side % 2 === 0
        const sign = side < 2 ? 1 : -1
        const top = edge + step * (random() - 0.5) * 0.53
        const cut = random() < 0.54 ? random() * 0.61 : 0
        const gap = ((random() < 0.5 ? 1 : -1) * cut) / 2
        const dx = across ? w * gap : (sign * (w - step)) / 2
        const dy = across ? (sign * (d - step)) / 2 : d * gap
        lamella(
          a + dx,
          b + dy,
          top * 0.5 - 0.04,
          across ? w * (1 - cut) : step,
          across ? step : d * (1 - cut),
          top + 0.08,
          tint + 0.065 * random(),
          0.958 - (0.375 * i) / levels,
        )
      }
      a += step * (random() - 0.5) * 0.57
      b += step * (random() - 0.5) * 0.43
      w -= 1.92 * step
      d -= 1.92 * step
      if (Math.min(w, d) < step * 1.86) break
    }
  }
  // Asymmetric groups at the front corners and on two orthogonal faces.
  // Leave the largest recess and the clamped tip unobstructed.
  hopper(-1.17, 0.84, 0.65, 0.65, 0.39, 4, 0.08, -0.19, 0.062)
  hopper(-1.24, 0.51, 0.66, 0.38, 0.48, 3, 0.26, -0.05, -0.186)
  hopper(-0.88, 0.883, 0.61, 0.32, 0.37, 3, -0.12, 0.24, 0.127)
  hopper(-0.361, 1.071, 0.668, 0.541, 0.27, 3, -0.11, -0.063, 0.05)
  hopper(0.59, 0.94, 0.671, 0.287, 0.38, 3, 0.07, -0.201, 0.035)
  hopper(0.618, 0.284, 0.628, 0.244, 0.431, 3, 0.04, 0.16, 0.21)
  hopper(-0.95, -0.526, 0.653, 0.391, 0.412, 4, -0.08, -0.041, 0.146)
  hopper(-1.284, -0.481, 0.622, 0.276, 0.302, 2, -0.28, 0.039, -0.072)
  hopper(0.012, -0.524, 0.658, 0.562, 0.232, 3, -0.172, 0.169, 0.03)
  hopper(-0.29, -1.186, 0.397, 0.482, 0.425, 4, 0.14, 0.04, -0.09)
  hopper(1.349, -0.993, 0.442, 0.464, 0.41, 3, -0.062, 0.147, -0.177)
  hopper(1.464, -0.58, 0.434, 0.247, 0.264, 3, -0.212, 0.031, 0.075)
  hopper(-0.875, 0.953, -0.288, 0.662, 0.501, 5, -1.36, 0.028, 0.186)
  hopper(-0.61, 0.911, -0.593, 0.4, 0.32, 3, -1.69, 0.07, -0.188)
  hopper(0.056, 0.995, -0.182, 0.382, 0.327, 3, -1.597, 0.061, -0.13)
  hopper(1.139, 0.29, -0.187, 0.498, 0.411, 4, 0.075, 1.41, 0.142)
  hopper(1.175, -0.011, -0.29, 0.283, 0.311, 3, -0.082, 1.654, 0.016)
  hopper(1.166, -0.602, -0.451, 0.427, 0.385, 4, 0.09, 1.525, -0.06)
  box.dispose()
  const geo = new T.BufferGeometry()
  for (const [name, list] of Object.entries({ position: positions, normal: normals, st: steps, coat: coats }))
    geo.setAttribute(name, new T.Float32BufferAttribute(list, 3))
  crystal.add(new T.Mesh(geo, material))
  map.needsUpdate = true
}
