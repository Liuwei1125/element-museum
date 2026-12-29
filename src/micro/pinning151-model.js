import { s } from '../experiments/energy.js'

// Teaching clock, normalized to the museum's ten-second sequence. This is
// kinematic. No conversion of position to field, force or temperature is implied.
export function pinningState(t, value = 0.82) {
  const p = Math.min(1, Math.max(0, t))
  const rise = s(p, 0.143, 0.48),
    a = Math.max(0, p - 0.287)
  const drive = 2 * Math.min(1, Math.max(0, value)) - 1
  const age = Math.max(0, p - 0.62)
  // The release starts at rest. A damped mode returns about the trapped-flux
  // position, with the unresolved tail faded before the closed exhibit ends.
  const recovery = Math.exp(-11 * age) * (Math.cos(39 * age) + (11 / 39) * Math.sin(39 * age))
  const deflection = drive * s(p, 0.48, 0.556) * recovery * (1 - s(p, 0.942, 1))
  return {
    rise,
    pinned: s(p, 0.118, 0.31),
    screen: s(p, 0.068, 0.218),
    deflection,
    x: 0.204 * deflection,
    y: 0.219 + rise * 0.377 + 0.063 * Math.sin(42 * a) * Math.exp(-6.451 * a),
    spin: 7 * s(p, 0.24, 1),
    tilt: 0.178 * Math.sin(31 * a) * Math.exp(-5.2 * a),
    pitch: 0.072 * rise + 0.093 * Math.sin(22 * a) * Math.exp(-6.31 * a),
  }
}

// Distance measured away from a fixed pin, in diagram units. No translating
// current carriers or inferred real vortex cross section in this schematic.
export function pinnedOffset(depth, deflection, softness = 1) {
  return deflection * softness * depth * depth * (0.72 + 0.28 * depth)
}
