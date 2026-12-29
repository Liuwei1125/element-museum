// History is indexed by height in the bath, not by strip Y or screen pixels.
// The strip translates without changing its inclination in manual mode.
import * as T from 'three'
import { s } from './energy.js'

const bands = 1024
const seconds = 30
const reaction = 216
const halfLength = 2.025 / 2
const halfWidth = 0.207 / 2
const lift = 1.33
const top = 0.512 - 0.207

export function manualDip({ bar, handle, u, grains, sites, drops, debris, beads, focusPoint, refract, tmp }) {
  const cos = Math.cos(bar.rotation.z),
    slope = -Math.tan(bar.rotation.z)
  const slant = slope * halfWidth
  const bottom = -halfLength - slant,
    high = top / cos
  const bandWidth = (high - bottom) / bands
  // Only the upper edge of a band advances. This bounds error to one
  // band on the wet side, including a fresh boundary above an old coat.
  const band = (h) => Math.max(0, Math.ceil((h - bottom) / bandWidth) - 1)
  const weight = new Float64Array(bands)
  let area = 0
  for (let i = 0; i < bands; i++) {
    weight[i] = Math.min(1, ((i + 0.5) * bandWidth) / (2 * slant))
    area += weight[i]
  }
  const ticks = new Uint16Array(bands)
  const pixels = new Uint8Array(bands * 2)
  const profile = new T.DataTexture(pixels, bands, 1, T.RGFormat)
  profile.needsUpdate = true
  u.dipProfile = { value: profile }
  u.dipMode = { value: 0 }
  u.heightFrame = { value: new T.Vector3(slope, bottom, 1 / (high - bottom)) }
  // Include an upper bound on the entire nodule, so even the largest
  // whiskers do not sprout above the waterline when only half-submerged.
  const level = sites.map(([x, y, , size]) => band(y - slope * x + 1.85 * size))
  const release = debris.map(([from, , at, , , , index]) => ({
    band: level[index],
    at: Math.ceil((Math.max(sites[index][4] + 0.084, at) - 0.123) * 300),
    frame: -1,
    point: from.clone(),
  }))
  let frame = 0,
    submerged = 0,
    waterline = bottom,
    highest = bottom,
    impact = -500,
    withdrawn = 0
  let coverage = 0,
    wet = 0,
    sediment = 0
  function dipStats() {
    return { coverage, wet, sediment }
  }

  function plate(depth) {
    const shift = lift * (1 - depth)
    bar.position.set(0.054 + 0.076 * (1 - depth), 0.207 + shift, 0)
    bar.rotation.y = -0.285
    focusPoint.set(-0.103, 0.015 + shift * 0.56, 0.04)

    waterline = (top - shift) / cos
    const count = depth === 1 ? bands : Math.max(0, Math.floor((waterline - bottom) / bandWidth))
    if (count > 0 !== submerged > 0 || Math.abs(count - submerged) > bands * 0.07) impact = frame
    if (count < submerged) withdrawn = frame
    highest = Math.max(highest, waterline)
    const length = waterline + halfLength
    wet =
      depth === 1
        ? 1
        : (length > slant ? length : Math.max(0, length + slant) ** 2 / (4 * slant)) / (high + halfLength)
    let sum = 0,
      change = false,
      profileDirty = false
    for (let i = 0; i < bands; i++) {
      if (i < count && ticks[i] < 300) {
        ticks[i]++
        change = true
      }
      const film = s(ticks[i], 0, reaction)
      pixels[2 * i] = Math.round(film * 255)
      const damp = i < count ? 255 : Math.max(0, pixels[i * 2 + 1] - 4)
      if (damp !== pixels[i * 2 + 1]) profileDirty = true
      pixels[i * 2 + 1] = damp
      sum += film * weight[i]
    }
    coverage = sum / area
    if (change || profileDirty) profile.needsUpdate = true
    submerged = count
    const drain = s(frame - withdrawn, 0, seconds * 1.6)
    const exposed = Math.max(0, highest - waterline)
    for (const [bead, x, h, r] of beads) {
      const y = highest - h - (0.018 + 6 * r) * drain
      bead.visible = y > waterline + 0.003 && y > bottom + 0.059 && drain < 1 && pixels[band(y) * 2 + 1] > 0
      if (!bead.visible) continue
      bead.position.set(x, y + slope * x, 0.054)
      const radius = r * (1 - drain)
      bead.scale.set(radius, radius * (1 + 0.64 * Math.min(1, exposed * 4)), radius * 0.77)
    }
    u.dipMode.value = 1
    u.limit.value = highest
    u.waterY.value = waterline
    u.age.value = coverage
    u.wet.value = wet
    u.clock.value = frame / 300
    refract(0.028 + (frame - impact + 1) / 300, 0.56 - 0.428 * coverage)
    return change
  }

  function coat() {
    for (let i = 0; i < sites.length; i++) {
      const [x, y, z, sz, t, a, b, f, k] = sites[i]
      const age = ticks[level[i]] || 0
      const size = sz * s(age, (t - 0.123) * 300, (t + 0.186 - 0.123) * 300)
      tmp.position.set(x, y, z)
      tmp.rotation.set(a, b, a * b)
      tmp.scale.set(size * k, size * f, size)
      tmp.updateMatrix()
      grains.setMatrixAt(i, tmp.matrix)
    }
    grains.instanceMatrix.needsUpdate = true
  }

  function settle() {
    // Birth is tied to the parent site. After detachment the trajectory
    // lives entirely in vessel coordinates, independent of future motion.
    let moved = false
    for (let i = 0; i < debris.length; i++) {
      const drop = release[i]
      const [from, to, , duration, a, r] = debris[i]
      if (drop.frame < 0) {
        if (drop.band >= submerged || ticks[drop.band] < drop.at) continue
        drop.slot = sediment++
        drop.frame = frame
        drop.point.copy(from).add(bar.position)
        drop.point.x -= 0.054
        drop.point.y -= 0.207
      }
      const t = (frame - drop.frame + 1) / 300
      if (t > duration + 1 / 300) continue
      moved = true
      const k = Math.min(1, t / duration)
      const travel = k * (0.74 + 0.26 * k)
      const wobble = k === 1 ? 0 : Math.sin(k * Math.PI)
      tmp.position.lerpVectors(drop.point, to, travel)
      tmp.position.x += (Math.sin(a + k * 7) * 0.027 + 0.037 * Math.sin(17 * t + from.y * 5)) * wobble
      tmp.position.z += (0.021 * Math.cos(a * 1.17 + k * 9) + 0.034 * Math.cos(21 * t + from.x * 6)) * wobble
      tmp.rotation.set(1.57 + 3.2 * (1 - k), a, 6 * k)
      const radius = r * s(t, 0, 0.012)
      tmp.scale.set(radius, 0.69 * radius, 0.24 * radius)
      tmp.updateMatrix()
      drops.setMatrixAt(drop.slot, tmp.matrix)
    }
    drops.count = sediment
    if (moved) drops.instanceMatrix.needsUpdate = true
  }

  return {
    // The same height coordinate used by the surface shader at strip x=0.
    // Progress is a bounded visual index, never a thickness or particle count.
    probe(y) {
      const i = Math.min(bands - 1, band(y))
      if (!u.dipMode.value) return {
        submerged: y < u.waterY.value,
        progress: y < u.limit.value ? u.age.value : 0,
        wet: y < u.waterY.value ? 1 : 0,
      }
      return { submerged: i < submerged, progress: pixels[2*i]/255, wet: pixels[2*i+1]/255 }
    },
    seekDip(samples, end) {
      this.resetDip()
      // Retain the detachment history. The expensive vertex transforms are
      // only needed for the last frame.
      for (let i=0; i<end; i++) {
        frame++
        plate(samples[i]/1000)
        settle()
      }
      if (end) coat()
      return dipStats()
    },
    dip(depth) {
      frame++
      const changed = plate(T.MathUtils.clamp(Number.isFinite(depth) ? depth : 0, 0, 1))
      if (frame === 1 || changed) coat()
      settle()
      return dipStats()
    },
    dipStats,
    resetDip() {
      frame = submerged = withdrawn = coverage = wet = sediment = 0
      impact = -500
      highest = waterline = bottom
      ticks.fill(0)
      pixels.fill(0)
      profile.needsUpdate = true
      for (const drop of release) drop.frame = -1
      drops.count = debris.length
      u.dipMode.value = 0
      handle.reset()
      this.seek(0)
    },
  }
}
