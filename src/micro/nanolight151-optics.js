// Shared definitions for micro scenes, controls and repeatable numerical checks.
import { s } from '../experiments/energy.js'

const clamp = (x) => Math.max(0, Math.min(1, x))
export const emissions = [480, 530, 570, 605, 640]
export const sampleColors = [0x2bcaff, 0x45ff79, 0xedff39, 0xff8522, 0xff2d3c]
export function dotState(t, value = 0.5) {
  const index = Math.round(clamp(value) * 4),
    wavelength = emissions[index]
  const gain = s(t, 0.04 + index * 0.084, 0.18 + index * 0.084) * (1 - s(t, 0.85, 1) * 0.35)
  return { index, wavelength, energy: 1239.841984332 / wavelength, gain }
}
export function goldState(t, value = 1) {
  const power = clamp(t) * clamp(value)
  // Mean across the vessel. Integrate the smooth vertical front in quartz.js
  // without its azimuthal ripples. A representative pair follows this progress.
  const head = 1.44 * s(power, 0.104, 0.974) ** 0.69 - 0.113
  let avg = 0
  for (let i = 0; i < 32; i++) avg += s(head - (i + 0.5) / 32, -0.21, 0.25)
  const mixed = (s(power, 0.106, 0.21) * avg) / 32
  const gap = 1.06 - mixed
  // Qualitative, longitudinal dimer branch. Model constants are illustrative.
  const coupling = Math.exp(-gap / 0.2)
  return { power, control: clamp(value), mixed, gap, coupling, peak: 520 * (1 + 0.18 * coupling) }
}
export const profile = (w, center, width) => 1 / (1 + ((w - center) / width) ** 2)

// A finite zinc-blende fragment, cut about a bond midpoint. Inversion trades
// the two species, guaranteeing equal counts even at the truncated surface.
export function zincBlende(size) {
  const limit = 4.4 + size * 1.12,
    positions = [],
    bonds = [],
    keys = new Map()
  for (let a = -6; a <= 6; a++)
    for (let b = -6; b <= 6; b++)
      for (let c = -6; c <= 6; c++) {
        if ((a + b + c) % 2) continue
        for (let k = 0; k < 2; k++) {
          const xyz = [a, b, c].map((q) => q * 2 + k - 0.5),
            [x, y, z] = xyz
          if (Math.hypot(x, y, z) > limit || Math.max(...xyz.map(Math.abs)) > limit * 0.92) continue
          keys.set(xyz.join(','), positions.length)
          positions.push({ xyz, k })
        }
      }
  for (const [i, { xyz, k }] of positions.entries()) {
    if (k) continue
    for (const shift of [
      [1, 1, 1],
      [-1, -1, 1],
      [-1, 1, -1],
      [1, -1, -1],
    ]) {
      const j = keys.get(xyz.map((q, k) => q + shift[k]).join(','))
      if (j != null) bonds.push([i, j])
    }
  }
  return { positions, bonds, limit }
}

// Ground-state radial CDF for a single carrier in a spherical infinite well.
// u=r/R. The radial Jacobian has already been included.
export function confinementCDF(u) {
  const x = clamp(u)
  return x - Math.sin(2 * Math.PI * x) / (2 * Math.PI)
}
export function confinementRadius(q) {
  let a = 0,
    b = 1
  for (let i = 0; i < 18; i++) {
    const c = (a + b) / 2
    if (confinementCDF(c) < q) a = c
    else b = c
  }
  return (a + b) / 2
}
