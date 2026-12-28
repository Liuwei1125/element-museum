import { rigs } from './environment.js'
export function backdrop(ctx, rig, w = ctx.canvas.width, h = ctx.canvas.height) {
  const [a, b] = rigs[rig]
  const r = Math.hypot(0.65 * w, 0.62 * h)
  const g = ctx.createRadialGradient(0.42 * w, 0.36 * h, 0, 0.42 * w, 0.36 * h, r)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}
export function focusRange(view) {
  const box = view.size,
    mat = view.pivot.matrix.elements
  const half = Math.min(
    2,
    (Math.abs(mat[2]) * box.x + Math.abs(mat[6]) * box.y + Math.abs(mat[10]) * box.z) * 0.51,
  )
  return { near: 5 - Math.max(0.12, half), far: 5 + Math.max(0.12, half), count: 11 }
}
