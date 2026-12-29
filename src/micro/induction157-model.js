// +z is up. Looking down from above, the positive loop sense is CCW.
// Electrical signs follow the right-hand rule, independent of camera position.
const g = 9.81,
  clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const pipe157 = Object.freeze({
  radius: 0.012,
  spacing: 0.006,
  count: 50,
  R: 0.000216,
  mass: 0.012,
  peak: 110e-6,
  top: 0.323,
  floor: -0.023,
})
export const ring157 = Object.freeze({
  mass: 0.023,
  L: 0.65e-6,
  M: 18e-6,
  decay: 0.07,
  omega: 100 * Math.PI,
  pulse: 0.04,
})
export function defaults157(id) {
  return {
    t: id === 60 ? 0.513 : 0.225,
    mode: 'all',
    selected: 0,
    seed: 0,
    split: false,
    polarity: 1,
    motion: 'drop',
    probe: 24,
    amplitude: 30,
    resistance: 110,
    speed: 1,
  }
}
export const clock157 = (id, t) =>
  id === 60
    ? Math.max(0, t - 0.05) * 2.5
    : t <= 0.53
      ? clamp((t - 0.05) / 0.48) * 0.04
      : 0.04 + (t - 0.53) * (0.56 / 0.47)
export const seek157 = (id, sec) =>
  clamp(id === 60 ? 0.05 + sec / 2.5 : sec <= 0.04 ? 0.05 + sec * 12 : 0.53 + (sec - 0.04) * (0.47 / 0.56))
const { top, floor, radius, spacing, count, peak, mass, R } = pipe157
const centers = Array.from({ length: count }, (_, i) => (i + 0.5) * spacing)
const fluxAt = (d) => peak / (1 + (d / radius) ** 2) ** 1.5
// Phi is even about a section; dPhi/dz changes sign at the crossing.
function drag(z) {
  let k = 0
  for (const center of centers) {
    const q = (center - z) / radius,
      a = 1 + q * q
    k += (q * q) / (a * a * a * a * a)
  }
  return (k * ((3 * peak) / radius) ** 2) / R
}
const fallStep = 0.0005
function copperDrop() {
  let z = top,
    v = 0
  const a = [[z, v]]
  for (let i = 0; i < 4800; i++) {
    const midV = v + fallStep * 0.5 * (-g - (v * drag(z)) / mass)
    const acc = -g - (midV * drag(z + v * fallStep * 0.5)) / mass
    z += midV * fallStep
    v += acc * fallStep
    a.push([z, v])
  }
  return a
}
let fall, pulling
function pullHeat(f) {
  if (!pulling) {
    pulling = [0]
    for (let i = 0; i < 2200; i++) {
      const { z, v } = motion(f, (i + 0.5) / 1000)
      pulling.push(pulling[i] + v * v * drag(z) * 0.001)
    }
  }
  const u = Math.min(f.seconds * 1000, 2200),
    i = Math.min(Math.floor(u), 2199)
  return pulling[i] + (pulling[i + 1] - pulling[i]) * (u - i)
}
const freeTime = Math.sqrt((2 * (top - floor)) / g)
function motion(f, seconds) {
  const freeZ = Math.max(floor, top - g * seconds * seconds * 0.5)
  if (f.motion === 'hold') return { z: 0.147, v: 0, freeZ: 0.147 }
  if (f.motion === 'lift') {
    const u = seconds >= 2.2 - 1e-14 ? 1 : clamp(seconds / 2.2),
      z = floor + (top - floor) * u * u * (3 - 2 * u)
    return { z, freeZ: z, v: ((top - floor) * 6 * u * (1 - u)) / 2.2 }
  }
  if (f.split) return { z: freeZ, v: seconds >= freeTime ? 0 : -g * seconds, freeZ }
  fall ??= copperDrop()
  const j = seconds / fallStep,
    k = Math.floor(j),
    d = j - k
  const z = fall[k][0] * (1 - d) + fall[k + 1][0] * d
  return { z: Math.max(floor, z), v: z <= floor ? 0 : fall[k][1] * (1 - d) + fall[k + 1][1] * d, freeZ }
}
function section(f, z, v, center) {
  const d = Math.abs(center - z) < 1e-12 ? 0 : center - z,
    flux = f.polarity * fluxAt(d)
  const slope = (3 * d * flux) / (radius * radius + d * d)
  const emf = -v * slope,
    current = f.split ? 0 : emf / R
  const charge = f.split ? 0 : (f.polarity * fluxAt(center - f.origin) - flux) / R
  return { z: center, flux, emf, current, turns: charge * 3, force: slope * current }
}
function pipe(f, full) {
  f.origin = f.motion === 'hold' ? 0.147 : f.motion === 'lift' ? floor : top
  const { z, v, freeZ } = motion(f, f.seconds)
  const probe = centers[f.probe]
  const local = section(f, z, v, probe)
  const force = f.split ? 0 : -v * drag(z)
  // Heat from work against magnetic drag. Stop energy belongs to the catcher.
  if (f.motion === 'drop' && !f.split && z === floor) {
    let k = fall.findIndex(([h]) => h <= floor)
    const d = (floor - fall[k - 1][0]) / (fall[k][0] - fall[k - 1][0])
    f.impact = 0.5 * mass * (fall[k - 1][1] * (1 - d) + fall[k][1] * d) ** 2
  }
  const heat =
    f.motion === 'lift' && !f.split
      ? pullHeat(f)
      : f.motion === 'drop' && !f.split
        ? Math.max(0, mass * (g * (top - z) - 0.5 * v * v) - (f.impact || 0))
        : 0
  const stage =
    f.motion === 'hold'
      ? 'held'
      : f.t <= 0.05
        ? 'ready'
        : !v
          ? 'stop'
          : f.motion === 'lift'
            ? 'pull'
            : freeZ === floor
              ? 'brake'
              : 'fall'
  if (full) {
    f.loops = centers.map((c) => section(f, z, v, c))
    f.history = (u) => {
      const m = motion(f, clock157(60, clamp(u)))
      return section(f, m.z, m.v, probe).turns
    }
  }
  return Object.assign(f, local, {
    z,
    v,
    freeZ,
    force,
    probeForce: local.force,
    power: -force * v,
    heat,
    stage,
    mass,
    weight: mass * g,
  })
}

// Current-driven equivalent transformer. Integrate total secondary linkage
// lambda=L i+M(z) Ip rather than differentiating a numerically sampled field.
// M' provides BOTH mechanical force and the motional emf.
const { L, M, omega, pulse, decay } = ring157,
  step = 0.00002,
  end = 2000
const cache = new Map()
function launch(amplitude, resistance, split) {
  const key = [amplitude, resistance, split].join('/')
  if (cache.has(key)) return cache.get(key)
  const m = ring157.mass,
    r = resistance * 1e-6
  function forces(time, z, lambda) {
    const ip = amplitude * Math.sin(omega * time)
    const flux = M * Math.exp(-z / decay) * ip
    const i = split ? 0 : (lambda - flux) / L
    return [i, (-i * flux) / decay]
  }
  // Explicit midpoint, with unilateral constraint at the base.
  let z = 0,
    v = 0,
    lambda = 0,
    Q = 0,
    heat = 0,
    impulse = 0
  const table = [[0, 0, 0, 0, 0, 0]]
  for (let j = 0; j < end; j++) {
    const [i0, F0] = forces(j * step, z, lambda)
    const vh = v + 0.5 * step * (F0 / m - g)
    const [i, F] = forces((j + 0.5) * step, Math.max(0, z + 0.5 * step * v), lambda - 0.5 * step * r * i0)
    z += step * vh
    v += step * (F / m - g)
    if (z <= 0) {
      z = 0
      v = Math.max(v, 0)
    }
    lambda -= step * r * i
    Q += step * i
    heat += step * r * i * i
    impulse += step * F
    table.push([z, v, lambda, Q, heat, impulse])
  }
  const air = (v + Math.sqrt(v * v + 2 * g * z)) / g
  const result = {
    table,
    apex: z + Math.max(v, 0) ** 2 / (2 * g),
    peakTime: pulse + Math.max(v, 0) / g,
    landing: pulse + air,
    mean: impulse / pulse,
  }
  for (let j = 0; j <= end; j++) {
    if (table[j][0] > result.apex) {
      result.apex = table[j][0]
      result.peakTime = j * step
    }
  }
  if (!result.apex) result.peakTime = 0
  if (cache.size >= 8) cache.delete(cache.keys().next().value)
  cache.set(key, result)
  return result
}
function ring(f, full) {
  const flight = launch(f.amplitude, f.resistance, f.split)
  const { table, apex, peakTime, landing, mean } = flight
  const r = f.resistance * 1e-6,
    m = ring157.mass
  function stateAt(sec) {
    if (sec < pulse) {
      const j = sec / step,
        k = Math.min(end - 1, Math.floor(j)),
        d = j - k
      return table[k].map((a, n) => a + (table[k + 1][n] - a) * d)
    }
    // After the drive stops the ring flies ballistically; residual current
    // decays through its resistance. No fictitious switch-off attraction.
    const [z, v, lambda, Q, heat, impulse] = table[end],
      u = sec - pulse,
      e = Math.exp((-u * r) / L)
    return [
      Math.max(0, z + u * (v - 0.5 * g * u)),
      sec < landing ? v - g * u : 0,
      lambda * e,
      Q + (lambda * (1 - e)) / r,
      heat + (lambda * lambda * (1 - e * e)) / (2 * L),
      impulse,
    ]
  }
  const sec = f.seconds
  const [z, v, lambda, Q, heat, impulse] = stateAt(sec)
  const on = f.t >= 0.05 && f.t < 0.53 && f.amplitude > 0
  const a = on ? f.polarity * f.amplitude : 0
  const primary = Math.abs(Math.sin(omega * sec)) < 1e-12 ? 0 : a * Math.sin(omega * sec)
  const mutual = M * Math.exp(-z / decay)
  const flux = primary * mutual,
    emf = -mutual * a * omega * Math.cos(omega * sec) + (v * flux) / decay
  const current = f.split || (Math.abs(lambda) < 1e-16 && !on) ? 0 : (f.polarity * lambda - flux) / L
  const force = (-flux * current) / decay
  const stage = f.t < 0.05 ? 'ready' : on ? 'pulse' : !z ? 'stop' : v > 0 ? 'rise' : 'fall'
  if (full) f.history = (u) => f.polarity * stateAt(clock157(13, clamp(u)))[3] * 0.22
  return Object.assign(f, {
    on,
    primary,
    mutual,
    z,
    v,
    emf,
    flux,
    current,
    force,
    stage,
    turns: f.polarity * Q * 0.22,
    power: r * current ** 2,
    heat,
    impulse,
    apex,
    peakTime,
    landing,
    mean,
    stored: 0.5 * L * current ** 2,
    mass: m,
    weight: m * g,
    phase: (Math.atan((omega * L) / r) * 180) / Math.PI,
  })
}
export function inductionFrame(id, s = {}, full = true) {
  const t = clamp(s.t ?? 0)
  const f = {
    t,
    q: t,
    seconds: clock157(id, t),
    polarity: s.polarity === -1 ? -1 : 1,
    split: !!s.split,
    open: !!s.split,
    probe: clamp(s.probe ?? 24, 0, 49) | 0,
    motion: s.motion || 'drop',
    amplitude: clamp(s.amplitude ?? 30, 0, 32),
    resistance: clamp(s.resistance ?? 110, 110, 800),
    mode: s.mode || 'all',
    selected: clamp(s.selected | 0, 0, 79),
    seed: s.seed | 0,
  }
  return id === 60 ? pipe(f, full) : ring(f, full)
}

// Find physical landmarks independently of screen or sample resolution.
export function landmarks157(id, s = {}) {
  const f = inductionFrame(id, s, false)
  if (id === 13) {
    const tpeak = f.apex ? seek157(13, f.peakTime) : 0.53
    let pull = 0.15
    if (!f.split && f.amplitude && inductionFrame(13, { ...s, t: pull }, false).force >= 0) {
      let min = 0
      for (let j = 112; j < 170; j++) {
        const q = inductionFrame(13, { ...s, t: j / 1000 }, false).force
        if (q < min) {
          min = q
          pull = j / 1000
        }
      }
    }
    return [0.095, pull, 0.225, 0.53, tpeak]
  }
  if (f.motion === 'hold') return [0.05, 0.28, 0.5, 0.7, 0.95]
  const sign = f.motion === 'lift' ? 1 : -1
  function crossing(z) {
    let lo = 0,
      hi = 1
    for (let i = 0; i < 46; i++) {
      const mid = 0.5 * (lo + hi)
      if (sign * (motion(f, clock157(id, mid)).z - z) < 0) lo = mid
      else hi = mid
    }
    return hi
  }
  const c = centers[f.probe]
  return [
    0.05,
    crossing(c - sign * radius * 0.5),
    crossing(c),
    crossing(c + sign * radius * 0.5),
    sign > 0 ? 0.93 : crossing(floor),
  ]
}
