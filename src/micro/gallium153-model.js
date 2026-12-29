// One deterministic finite section of orthorhombic alpha-Ga. All coordinates in Å.
// Hosoi et al. 2008, Table I (90 K). See docs/atomic-world/gallium153.md.
// Eight 8f sites in the conventional C-centred cell. Current symbol Cmce, formerly Cmca.
const { hypot, sqrt, abs, sin, min, max } = Math
export const gaCell = [4.49067, 7.64018, 4.51854]
const [a, b, c] = gaCell
const u = 0.1554,
  v = 0.0809
export const gaSites = []
for (const [x, y, z] of [
  [0, u, v],
  [0.5, -u, 0.5 + v],
  [0.5, u, 0.5 - v],
  [0, -u, -v],
]) {
  gaSites.push([x, y, z], [x + 0.5, y + 0.5, z])
}
for (const site of gaSites) for (let k = 0; k < 3; k++) site[k] -= Math.floor(site[k])
const extent = [12, 12, (3 * a) / 4]
const atoms = []
// Look toward the (100) layers by default. Mapping (-c,b,a) preserves handedness.
for (let i = -1; i <= 0; i++)
  for (let j = -2; j < 2; j++)
    for (let k = -3; k < 3; k++)
      for (const [x, y, z] of gaSites) {
        const X = -(k + z) * c,
          Y = (j + y) * b,
          Z = (i + x + 0.25) * a
        if (hypot(X, Y) <= 12.25) atoms.push([X, Y, Z])
      }
atoms.sort((p, q) => q[2] - p[2] || hypot(p[0], p[1]) - hypot(q[0], q[1]))
export const gaCount = atoms.length
export const gaLattice = Float64Array.from(atoms.flat())
const dist = (arr, i, j) =>
  hypot(arr[3 * i] - arr[3 * j], arr[3 * i + 1] - arr[3 * j + 1], arr[3 * i + 2] - arr[3 * j + 2])
export const gaEdges = []
for (let i = 0; i < gaCount; i++)
  for (let j = 0; j < i; j++) {
    const d = dist(gaLattice, i, j)
    if (d < 2.86) gaEdges.push({ i, j, d, short: d < 2.55 })
  }
let seed = 1530031
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const vibrate = Float64Array.from({ length: gaCount * 3 * 6 }, () => random() * 6.283185)
const clamp = (x) => min(1, max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
// Sort sites from the first to the last to solidify. Multiple centres are
// coherent growth fronts in a common orientation. No grain boundary model.
export function gaOrder(process, seeds) {
  const rank = new Float64Array(gaCount)
  const d = atoms.map(([x, y, z], i) => {
    const depth = (z - extent[2]) * 0.74
    const distance =
      process === 'heat'
        ? x + 0.17 * y + 0.23 * z + 0.8 * sin(y * 0.39)
        : min(...seeds.map(([cx, cy]) => hypot(x - 12 * cx, (y - 12 * cy) * 0.86, depth)))
    return { i, cost: distance + 0.39 * sin(x * 0.6 + y * 0.25 + z * 0.4) }
  })
  d.sort((p, q) => p.cost - q.cost)
  for (let i = 0; i < d.length; i++) rank[d[i].i] = (i + 0.5) / gaCount
  return rank
}

const steps = 240
const n = 3 * gaCount
const fraction = (solid, rank) => {
  const width = max(0.0001, min(0.058, 2 * solid, 2 * (1 - solid)))
  return smooth(0.5 + (solid - rank) / width)
}

// Construct a reversible educational path for this specific thermal programme.
// Start at the more ordered end, releasing the mobile degrees of freedom as
// sites leave the lattice. Cooling reads those positions in reverse. This avoids
// teleporting an atom from far inside the liquid to a capture site. No time
// reversal of the thermodynamic calculation and no physical nucleation rate.
export function gaPath(history, process, seeds) {
  const rank = gaOrder(process, seeds)
  const frames = new Float32Array((steps + 1) * n)
  const p = gaLattice.slice(),
    speed = new Float64Array(n),
    mobility = new Float64Array(gaCount)
  const previous = new Float64Array(n)
  const reverse = process === 'cool'
  let rng = 8855213
  const rand = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296
  // A short list of candidate contacts. Rebuild before an omitted pair
  // can cross the exclusion distance.
  const pairs = new Int32Array(gaCount * gaCount)
  const last = new Float64Array(n)
  let length = 0,
    refresh = true
  const contacts = () => {
    let k = 0
    for (let i = 3; i < n; i += 3) {
      for (let j = 0; j < i; j += 3) {
        if (!mobility[i / 3] && !mobility[j / 3]) continue
        const x = p[i] - p[j]
        if (abs(x) > 4) continue
        const y = p[i + 1] - p[j + 1]
        if (abs(y) > 4) continue
        const z = p[i + 2] - p[j + 2]
        if (x * x + y * y + z * z < 16) {
          pairs[k++] = i
          pairs[k++] = j
        }
      }
    }
    length = k
    last.set(p)
    refresh = false
  }
  function relax() {
    if (refresh) contacts()
    const cutoff = 2.38
    for (let pass = 0; pass < 4; pass++) {
      let closest = cutoff
      for (let k = 0; k < length; k += 2) {
        const i = pairs[k],
          j = pairs[k + 1]
        const x = p[i] - p[j],
          y = p[i + 1] - p[j + 1],
          z = p[i + 2] - p[j + 2],
          d2 = x * x + y * y + z * z
        if (d2 >= cutoff * cutoff) continue
        const d = sqrt(d2)
        closest = min(closest, d)
        const f = mobility[i / 3],
          g = mobility[j / 3],
          r = (cutoff - d) / (max(d, 1e-9) * (f + g))
        const a = r * f,
          b = r * g
        p[i] += x * a
        p[i + 1] += y * a
        p[i + 2] += z * a
        p[j] -= x * b
        p[j + 1] -= y * b
        p[j + 2] -= z * b
      }
      if (closest > 2.32) break
    }
  }

  // Thermalise an initially liquid region out of view when a programme
  // never reaches full crystallinity, e.g. unseeded supercooled gallium.
  const warmup = history(reverse ? 1 : 0).solid < 1 ? 100 : 0
  for (let k = -warmup; k <= steps; k++) {
    const index = reverse ? steps - max(k, 0) : max(k, 0)
    const t = index / steps,
      { solid, temperature } = history(t)
    const thermal = sqrt(max(0, temperature + 273.15) / 302.9146)
    const noise = 0.177 * thermal
    previous.set(p)
    for (let i = 0; i < gaCount; i++) {
      const moving = 1 - fraction(solid, rank[i])
      if (moving > 0 && !mobility[i]) refresh = true
      mobility[i] = moving
      for (let axis = 0; axis < 3; axis++) {
        const j = 3 * i + axis,
          b = j * 6
        const u = vibrate[b],
          v = vibrate[b + 1],
          w = vibrate[b + 2],
          s = vibrate[b + 3]
        const site =
          gaLattice[j] + 0.076 * thermal * (sin(u + t * (107 + v * 15)) + 0.57 * sin(s - t * (163 + w * 12)))
        if (!moving) {
          p[j] = site
          continue
        }
        // Damped random kicks, finite displayed volume and soft wall return.
        const x = p[j]
        const radial = axis === 2 ? abs(x) : sqrt(p[3 * i] ** 2 + p[3 * i + 1] ** 2)
        const wall = max(0, radial - extent[axis] - 0.19)
        const drift = 0.915 * speed[j] + noise * (rand() - 0.5) - ((wall * x) / (radial + 0.001)) * 0.33
        p[j] = site + (x + drift - site) * moving
        if (abs(p[j] - last[j]) > 0.42) refresh = true
      }
    }
    if (solid < 1) relax()
    for (let i = 0; i < n; i++) speed[i] = max(-0.28, min(0.28, p[i] - previous[i]))
    if (k >= 0) frames.set(p, index * n)
  }
  return { frames, rank }
}
export function gaBuffers() {
  return { points: new Float32Array(n), order: new Float32Array(gaCount) }
}
export function gaFrame({ t, solid }, path, buffer = gaBuffers()) {
  const { points: p, order } = buffer
  const q = clamp(t) * steps,
    i = min(steps - 1, Math.floor(q)),
    f = q - i
  let solidCount = 0
  for (let j = 0; j < gaCount; j++) {
    order[j] = fraction(solid, path.rank[j])
    if (order[j] > 0.5) solidCount++
  }
  for (let j = 0; j < n; j++) p[j] = path.frames[i * n + j] * (1 - f) + path.frames[(i + 1) * n + j] * f
  buffer.solidCount = solidCount
  return buffer
}
export function gaTrail(path, t, id) {
  const q = clamp(t) * steps
  const start = max(0, Math.floor(q) - 44)
  const route = []
  for (let k = start; k < q; k++) {
    const j = k * n + 3 * id
    route.push([path.frames[j], path.frames[j + 1], path.frames[j + 2]])
  }
  return route
}
