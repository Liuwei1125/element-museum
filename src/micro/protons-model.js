// One didactic path through a hydrogen-bonded cluster. Distances are drawing
// units. No force field, measured clock or electronic density is implied.
import { Vector3, MathUtils } from 'three'

const radians = MathUtils.degToRad
const normal = new Vector3(0, 0, 1)
const unit = (a, b) => new Vector3().subVectors(b, a).normalize()
const cos = (a) => Math.cos(radians(a))
const zero = () => new Vector3()
const point = (center, direction, length) => center.clone().addScaledVector(direction, length)

// The index of every nucleus remains fixed even as its neighbours change.
export const fixedO = [0, 0, 1, 2, 3, 3]
export const indexH = ['H₁', 'H₂', 'H₃']
export const indexO = ['O₁', 'O₂', 'O₃', 'O₄']

// Terminal waters have two spectator H nuclei. Once the third H is
// shared, the H-O-H angle relaxes from a hydronium-like pose to water.
function terminal(center, neighbour, weight, sign, rotation) {
  const axis = unit(center, neighbour)
  const side = normal.clone().cross(axis).normalize().applyAxisAngle(axis, rotation)
  const cross = axis.clone().cross(side).multiplyScalar(sign)
  const base = Math.sin(radians((104.5 + 7.5 * weight) / 2))
  const axial = cos(112)
  const height = Math.sqrt(1 - base * base - axial * axial)
  return [1, -1].map((s) =>
    point(
      center,
      axis
        .clone()
        .multiplyScalar(axial)
        .addScaledVector(side, s * base)
        .addScaledVector(cross, height),
      0.97 + 0.03 * weight,
    ),
  )
}

// The incoming and outgoing links approximately subtend a tetrahedral
// angle. This construction gives the remaining O-H its correct opening
// angle to either link in each neutral water.
function middle(center, prev, next, weight) {
  const a = unit(center, prev)
  const b = unit(center, next)
  const between = a.clone().add(b).normalize()
  const out = a.clone().cross(b).normalize()
  const axial = cos(104.5 + 7.5 * weight) / between.dot(a)
  const direction = between.multiplyScalar(axial).addScaledVector(out, Math.sqrt(1 - axial * axial))
  return point(center, direction, 0.97 + 0.03 * weight)
}

export function protonPose(time) {
  const t = MathUtils.clamp(time, 0, 3)
  // Each interval contains approach, sharing and relaxation. A transfer
  // weight blends bond *indicators*, not a fractional elementary charge.
  const swap = [0, 1, 2].map((i) => MathUtils.smootherstep(t - i, 0.19, 0.81))
  const weights = [1 - swap[0], swap[0] - swap[1], swap[1] - swap[2], swap[2]]
  const oxygen = [zero()]
  const hydrogen = []
  for (let i = 0; i < 3; i++) {
    const k = Math.sin(Math.PI * MathUtils.clamp(t - i, 0, 1)) ** 2
    const angle = radians((i === 1 ? -1 : 1) * (35 + 2.3 * Math.sin(t * 3 + i)))
    const axis = new Vector3(Math.cos(angle), Math.sin(angle), 0.13 * Math.sin(2.5 * t + 2 * i)).normalize()
    const length = 2.74 - 0.32 * k
    oxygen.push(point(oxygen[i], axis, length))
  }
  const center = oxygen.reduce((sum, p) => sum.add(p), zero()).multiplyScalar(0.25)
  for (const p of oxygen) p.sub(center)
  for (let i = 0; i < 3; i++) {
    const a = oxygen[i]
    const b = oxygen[i + 1]
    const len = a.distanceTo(b)
    const d = MathUtils.lerp(0.97 + 0.03 * weights[i], len - (0.97 + 0.03 * weights[i + 1]), swap[i])
    hydrogen.push(point(a, unit(a, b), d))
  }
  const [a, b, c, d] = oxygen
  hydrogen.push(
    ...terminal(a, b, weights[0], 1, 0.11 * Math.sin(4 * t)),
    middle(b, a, c, weights[1]),
    middle(c, b, d, weights[2]),
    ...terminal(d, c, weights[3], -1, 0.15 * Math.cos(3 * t)),
  )
  const charge = oxygen.reduce((p, o, i) => p.addScaledVector(o, weights[i]), zero())
  return { oxygen, hydrogen, swap, weights, charge }
}
