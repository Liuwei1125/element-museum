import { inductionFrame, landmarks157, seek157 } from './micro/induction157-model.js'
import { operationsByZ } from './experiments/operations.js'
import beds from './room/notes.json'
import credits from './field/credits.txt?raw'
export { credits, beds }
const mapped = new Map(Object.entries(beds).flatMap(([file, s]) => s.ids.map((z) => [z, { file, ...s }])))
export const recording = (z) => mapped.get(z)
export const originalTake = (z) => files['./evidence/take' + z + '.mp3']

export const take = (z) => files['./witness/mic' + z + '.mp3']
// Vite keeps an address book here. Media loads only for the selected experiment.
const files = import.meta.glob(
  ['./room/*.mp3', './field/*.mp3', './foley/*.mp3', './witness/*.mp3', './evidence/*.mp3'],
  {
    eager: true,
    import: 'default',
    query: '?url',
  },
)
const decoded = {}
const rate = 32000,
  length = 10 * rate
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const byName = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop().slice(0, -4), url]),
)
const pending = new Map()
let decoder
async function decode(name) {
  if (decoded[name]) return
  if (!byName[name]) throw Error('Missing sample ' + name)
  if (!pending.has(name)) {
    pending.set(
      name,
      (async () => {
        // Web uses same-origin files. Offline uses data: URLs and never needs a connection.
        const response = await fetch(byName[name])
        if (!response.ok) throw Error('Audio unavailable: ' + name)
        decoder ??= new OfflineAudioContext(2, 2, rate)
        decoded[name] = await decoder.decodeAudioData(await response.arrayBuffer())
      })().finally(() => pending.delete(name)),
    )
  }
  return pending.get(name)
}

export function samplesFor(z) {
  const op = operationsByZ[z]
  const names = new Set()
  const gesture = {
    hold: 'switch',
    dial: 'knob',
    throw: 'metal',
    pipette: 'glass',
    fire: op.acoustic === 'gas' ? 'metal' : 'lighter',
  }[op.method]
  if (gesture) names.add(gesture)
  // Dry run the same event list as the mixer without generating any PCM.
  acousticScene(z, undefined, undefined, names)
  return [...names]
}

export async function prepareAudio(z) {
  const names = z == null ? Object.keys(byName) : samplesFor(z)
  await Promise.all(names.map(decode))
}

// Mix a physical event timeline, including the actual contact time of tossed
// metal. Stereo placement records each source independently of camera panning.
export function acousticScene(z, impact = 0.11, position = 0, collect, induction = {}) {
  const op = operationsByZ[z]
  const left = collect ? null : new Float32Array(length),
    right = collect ? null : new Float32Array(length)
  let key = 1267 + z * 183
  const rand = () => (key = (Math.imul(key, 1664525) + 1013904223) >>> 0) / 4294967296
  const pan = (g, a) => [g * Math.sqrt(1 - a), g * Math.sqrt(1 + a)]
  const pitch = 0.928 + rand() * 0.163
  const emit = (name, time, gain, speed = pitch, loc = 0, duration = 15, offset = 0, fadeIn = 0.003) => {
    if (collect) return collect.add(name)
    const src = decoded[name]
    if (!src) throw Error('Missing sample ' + name)
    const l = src.getChannelData(0),
      r = src.getChannelData(src.numberOfChannels - 1)
    const mix = pan(gain, clamp(loc, -0.9, 0.9))
    const begin = Math.floor(time * rate),
      first = offset * rate
    const n = Math.min(Math.floor((src.length - first - 2) / speed), rate * duration, length - begin)
    for (let i = 0; i < n; i++) {
      const k = first + i * speed,
        j = Math.floor(k),
        t = k - j
      const gain = Math.min(1, i / (fadeIn * rate), (n - i) / Math.min(rate * 0.055, n * 0.16))
      left[begin + i] += (l[j] + (l[j + 1] - l[j]) * t) * gain * mix[0]
      right[begin + i] += (r[j] + (r[j + 1] - r[j]) * t) * gain * mix[1]
    }
  }
  // Excitation followed by damped resonances. Frequencies describe the
  // containers and transducers, not elemental emission or atomic transitions.
  const ring = (at, hz, vol, decay = 0.071, a = 0, bend = 0, rough = 0.0) => {
    if (collect) return
    const g = pan(vol, a),
      start = Math.floor(at * rate)
    let ph = 0
    for (let k = start; k < Math.min(length, start + decay * 6 * rate); k++) {
      const dt = (k - start) / rate
      const env = Math.exp(-dt / decay) * Math.min(1, dt * 1800)
      ph += (Math.PI * 2 * hz * (1 + bend * Math.exp(-dt * 42))) / rate
      const out = (Math.sin(ph) + 0.29 * Math.sin(ph * 1.499) + rough * (rand() * 2 - 1)) * env
      left[k] += out * g[0]
      right[k] += out * g[1]
    }
  }
  const air = (at, end, vol, cut, high = 0, fade = 0.15) => {
    if (collect) return
    for (const lane of [left, right]) {
      let lp = 0,
        lo = 0,
        up = rand() * 7
      const h = (2 * Math.PI) / rate
      for (let j = Math.floor(at * rate); j < Math.min(rate * end, length); j++) {
        const t = j / rate - at
        lp += (rand() * 2 - 1 - lp) * Math.min(0.95, cut * h)
        lo += (lp - lo) * Math.min(0.98, high * h)
        lane[j] +=
          (lp - lo) *
          vol *
          Math.max(0, Math.min(1, t / fade, (end - j / rate) / Math.max(0.09, fade * 1.67))) *
          (0.84 + 0.113 * Math.sin(t * 17 + up) + 0.06 * Math.sin(t * 47 + up))
      }
    }
  }
  const click = (t = 0, g = 0.57, p = 0.09) => emit('switch', t, g, pitch, p, 0.21)
  const motor = (t, d = 3, g = 0.18) => emit('motor', t, g, Math.max(0.59, 3.04 / d) * pitch, -0.2, d, 0, 0.13)
  const hum = (at = 0.2, end = 8.93, g = 0.21) => {
    if (collect) return collect.add('buzz')
    const w = rand() * 5.4
    for (let i = Math.floor(rate * at); i < end * rate; i++) {
      const t = i / rate - at
      const env = Math.min(1, t * 6, (end - i / rate) * 2)
      const ph = t * Math.PI * 2 * (49 + (z % 3)) + 0.13 * Math.sin(t * w)
      const x =
        env *
        g *
        (0.085 * Math.sin(2 * ph) + 0.046 * Math.sin(3 * ph) + 0.022 * Math.sin(ph * 6)) *
        (0.9 + 0.11 * Math.sin(t * 12 + w))
      left[i] += x
      right[i] += 0.91 * x
    }
    emit('buzz', at, g, 0.935 + rand() * 0.127, 0.02, Math.min(4, end - at), 0, 0.15)
  }
  const detect = (at, pan = 0, level = 0.19) => {
    ring(at, 1250 + 94 * (z % 8), level, 0.021, pan, 0.29, 0.14)
    ring(at + 0.003, 2840 + 23 * z, 0.032, 0.014, pan)
  }
  const clicks = (start, end, n, g = 0.16) => {
    for (let i = 0; i < n; i++)
      detect(start + ((end - start) * (i + 0.5 * rand())) / n, (rand() - 0.5) * 1.3, g * (0.37 + rand() * 0.77))
  }
  const hiss = (at, end, g = 0.24) => air(at, end, g, 5850, 1220, 0.23)
  const plop = (t, pos = 0, g = 0.12) => {
    ring(t, 521 + rand() * 391, g, 0.041, pos, -0.76, 0.024)
    ring(t + 0.038, 914 + rand() * 451, g * 0.54, 0.038, pos, -0.54)
  }
  const spot = clamp(position, -0.76, 0.76)
  if (op.method === 'dial') emit('knob', 0, 0.45, pitch, 0.21)
  if (op.method === 'switch') click()
  if (op.method === 'fire' && op.acoustic !== 'gas') emit('lighter', 0.038, 0.095, 1.08, 0.25, 0.68)
  if (op.method === 'pipette') {
    emit('drip', 0.689, 0.4, 1.18, spot)
    plop(0.78, spot)
  }
  const kind = op.acoustic
  // A close microphone for the most relevant moving part. No equipment
  // recording is labelled as a sound made by the sample or by emitted light.
  const equipment = recording(z)
  if (z === 52) emit('take52', 0.61, 0.45, 1, spot * 0.28, 8, 0, 0.08)
  if (equipment && !take(z) && z !== 52 && z !== 65) {
    const id = equipment.file
    const offsets = {
      '02': 1.08,
      '04': 1.41,
      12: 0.66,
      20: 1.42,
      41: 0.24,
      52: 1.53,
      61: 0.05,
      63: 0.52,
      70: 1.96,
      82: 0.58,
      92: 0.012,
      a0: 0.02,
      a2: 0.017,
      c0: 0.05,
      c3: 0.21,
    }
    const gains = {
      '02': 0.32,
      '04': 0.33,
      12: 0.085,
      20: 0.57,
      41: 0.173,
      52: 0.13,
      61: 0.69,
      63: 0.147,
      70: 0.31,
      82: 0.296,
      92: 0.27,
      a0: 0.23,
      a2: 0.25,
      c0: 0.126,
      c3: 0.11,
    }
    emit('source' + id, offsets[id], gains[id], 1, spot * 0.65)
  }
  // These are equipment recordings. Keep machinery below the foreground signal.
  if ([104, 105, 109, 118].includes(z)) emit('mic' + z, 0.03, 0.139, 1, spot * 0.46, 5, 0, 0.115)
  if (z === 72) emit('mic72', 0.61, 0.19, 1, spot * 0.36, 4.86, 0, 0.112)
  if ([57, 73, 78].includes(z) && take(z)) emit('mic' + z, 0.069, 0.314, 1, -0.1)
  switch (kind) {
    case 'copper':
      emit('metal', 0.05, 0.109, 1.16, 0.24, 0.56)
      emit('sloshing', 0.96, 0.248, 0.96, 0.04, 1.77)
      emit('glass', 2.17, 0.12, 1.06, -0.15, 0.67)
      air(0.64, 9.96, 0.03, 848, 372, 0.75)
      emit('sloshing', 8.071, 0.16, 1.28, -0.14, 1.07)
      break
    case 'flash':
      emit('mic1', 0.506, 1.18, 1, spot)
      ring(0.611, 64, 0.154, 0.107, spot, 2.42, 0.03)
      air(0.64, 2.86, 0.088, 865, 60, 0.03)
      emit('debris', 2.9, 0.046, 1.36, 0.38)
      break
    case 'sodium':
    case 'potassium': {
      const hit = impact * 10,
        k = z === 19
      emit('splash', hit, k ? 0.106 : 0.327, 1.37, spot, 0.74)
      plop(hit + 0.03, spot, 0.042)
      emit(k ? 'miccontact' : 'mic11', hit + 0.04, k ? 0.47 : 0.585, 1, spot * 0.79, k ? 4.46 - hit : 7.47)
      if (k) {
        // The university recording peaks 65 ms into the extract. Follow the actual release.
        emit('k-water', hit, 0.69, 1, spot, 4.42 - hit, 0.058)
        emit('mic19', 4.216, 1, 1, spot * 0.26)
        ring(4.444, 64, 0.14, 0.108, spot * 0.23, 2.4, 0.05)
        emit('splash', 4.675, 0.213, 1.1, spot * 0.16)
        emit('drip', 6.38, 0.127, 1.23, -0.37)
      } else {
        emit('steam', 3.25, 0.201, 1.12, -0.35)
        emit('sloshing', 7.747, 0.125, 0.91, 0.27)
      }
      break
    }
    case 'magnesium':
      emit('mic12', 0.426, 0.544, 1, 0.16)
      emit('mg-room', 2.46, 0.64, 1, -0.16, 5.8, 0, 0.245)
      emit('sizzle', 1.24, 0.058, 1.068, 0.13)
      emit('sear', 0.582, 0.114, 1.24, 0.13)
      emit('sparks', 3.681, 0.029, 1.12, -0.13)
      emit('debris', 7.974, 0.109, 1.26, -0.31)
      break
    case 'wool':
      emit('mic26', 0.653, 0.57, 1, 0, 8.21, 0, 0.425)
      emit('sizzle', 1.16, 0.23, 0.941, -0.18)
      emit('sparks', 3.72, 0.23, 0.852, 0.26)
      for (let j = 0; j < 28; j++)
        ring(1.31 + 6.39 * rand(), 2350 + 4700 * rand(), 0.033, 0.007, rand() - 0.5, 0.77, 0.37)
      break
    case 'fountain':
    case 'flint': {
      const flint = kind === 'flint',
        ti = z === 22
      if (flint) {
        emit('mic58', 0.036, 0.94, 1, -0.13)
        emit('metal', 0.13, 0.24, 1.45)
        emit('knob', 0.26, 0.18, 1.19)
      }
      emit('fire', ti ? 0.15 : 0.86, 0.32, 0.752, 0.28)
      emit('sparks', flint ? 0.33 : 0.935, 0.609, 0.776, -0.35)
      emit('sizzle', 2.93, 0.37, 0.872, 0.34)
      emit('sparks', 4.544, 0.433, 0.9, 0.11)
      if (ti) {
        emit('vent', 0.127, 0.42, 0.72)
        air(0.19, 8.78, 0.25, 1673, 45, 0.49)
      }
      for (let i = 0; i < 56; i++)
        ring(0.78 + 7.4 * rand(), 2380 + 4900 * rand(), 0.058, 0.009, 0.74 * (2 * rand() - 1), 0.57, 1.21)
      break
    }

    case 'fireworks':
      emit('vent', 0.05, 0.222, 0.841, spot)
      air(0.077, 2.58, 0.087, 1382, 600, 0.28)
      emit(z === 56 ? 'mic56' : 'mic38', 2.039, 0.84, 1, spot)
      for (let j = 0; j < 3; j++) {
        const loc = [spot, -0.52, 0.55][j]
        ring(2.59 + j * 0.82, 51 + 7 * j, 0.255, 0.194, loc, 2.16, 0.08)
        emit('fireworks', 2.51 + j * 0.82, 0.49, 1.2 - 0.129 * j, loc, 1.54, [0, 1.071, 2.51][j])
      }
      break
    case 'gas':
    case 'sulfur':
    case 'wood':
      if (kind === 'gas') {
        emit('mic3', 0.071, 0.38, pitch, -0.12)
        emit('mic3', 2.95, 0.33, pitch * 0.93, 0.11, 3.5, 0, 0.42)
        emit('mic3', 5.96, 0.29, pitch * 0.837, 0.04, 3.91, 0, 0.42)
        break
      }
      if (kind === 'wood') {
        emit('mic8', 1.96, 0.73, 1, -0.12)
        emit('fire', 2.26, 0.22, 0.96)
      }
      emit('vent', kind === 'wood' ? 2.49 : 0.723, 0.19, 1.33)
      if (kind === 'gas') emit('metal', 0.137, 0.096, 1.31)
      hiss(0.3, 9.67, 0.073)
      air(0.61, 9.82, 0.15, 774 + z * 12, 51, 0.62)
      emit('fire', 1.33, 0.144, 0.69, 0.1, 7, 0, 0.18)
      break
    case 'freeze':
    case 'levitate':
    case 'mist':
      emit('steam', 0.839, 0.52, 0.76, -0.2)
      emit('bubbles', 1.048, 0.081, 0.85, 0.2)
      hiss(0.9, 7.85, 0.08)
      if (kind === 'freeze') {
        emit('mic7', 6.86, 0.993, 1, 0.081)
      }
      if (z === 39) emit('mic39', 0.16, 0.445, 1, -0.1)
      if (z === 84) clicks(2.8, 7.04, 8)
      break
    case 'silver':
    case 'needles':
    case 'liquid':
    case 'swirl':
    case 'gold':
    case 'rain':
    case 'gallium':
      emit('glass', 0.148, 0.38, pitch, 0.18)
      emit('sloshing', 0.556, 0.387, pitch, -0.18)
      if (kind === 'swirl' || kind === 'liquid' || z === 79) emit('pour', 0.76, 0.234, 0.8, spot)
      if (z === 25) emit('mic25', 0.93, 0.49, 1, 0.17)
      if (z === 31) {
        for (let j = 0; j < 6; j++) plop(3.4 + j * 0.77, 0.2 * rand(), 0.081)
      }
      if (z === 47 || z === 50 || z === 82) {
        emit('debris', 2.17, 0.112, 0.823, -0.12)
        emit('drip', 1.4, 0.25, 0.944)
        emit('glass', 6.78, 0.16, 1.37, 0.12)
      } else emit('sloshing', 3.274, 0.23, 0.721, 0.29)
      break
    case 'arc':
    case 'plasma':
    case 'cutter':
    case 'starter':
      if (z === 80) {
        emit('mic80', 0.054, 0.809, 1, 0)
        hum(2.25, 9.43, 0.124)
        break
      }
      if (z === 10) {
        hum(0.23, 9.67, 0.26)
        emit('buzz', 2.3, 0.153, 1.173, spot)
        break
      }
      emit('arc', 0.31, z === 72 ? 0.36 : 0.125, 0.886)
      emit('buzz', 1.41, 0.265, 0.909, 0.11)
      hum(0.27, 9.6, 0.26)
      if (z === 72) {
        emit('sear', 1.49, 0.614, 0.613)
        emit('sparks', 2.196, 0.458, 0.775)
        emit('sizzle', 4.462, 0.28, 0.924)
      }
      break
    case 'jump':
    case 'magnets':
      if (z === 60) {
        if (!induction.motion || induction.motion === 'drop') {
          const landing = (split) => 10 * landmarks157(60, { ...induction, split })[4]
          emit('mic60', landing(true), 0.8, 1, -0.59)
          emit('mic60', landing(!!induction.split), 0.6, 0.96, 0.59)
        }
        break
      }
      if (z === 13) {
        const f = inductionFrame(13, induction, false)
        if (f.amplitude) hum(0.5, 5.3, (0.116 * f.amplitude) / 30)
        if (f.apex > 0) emit('metal', 10 * seek157(13, f.landing), 0.52 * Math.sqrt(f.apex / 0.36), 1.04, 0.1)
        break
      }
      hum(0.32, 3.7, 0.116)
      emit('metal', 3.566, 0.39, 1.16, -0.424)
      emit('metal', 8.696, 0.571, 0.929, 0.43)
      emit('glass', 3.54, 0.173, 1.4)
      break
    case 'crystal':
    case 'pull':
      emit('metal', 0.35, 0.315, 0.88, -0.26)
      emit('sloshing', 0.641, 0.238, 0.683, 0.18)
      emit('fire', 0.54, 0.21, 0.675)
      emit('debris', 3.73, 0.197, 0.633, 0.26)
      if (z === 14) motor(1.58, 5, 0.21)
      break
    case 'heat':
    case 'mantle':
    case 'pendulum':
    case 'iodine':
      emit('vent', 0.32, 0.231, 0.814)
      air(0.41, 8.3, 0.14, 936, 90, 0.57)
      emit('fire', 0.52, 0.178, 0.719)
      emit('sear', 1.146, 0.133, 0.621, -0.12)
      if (kind === 'pendulum') {
        emit('metal', 4.21, 0.31, 1.48, 0.27)
        emit('metal', 7.23, 0.194, 1.143, -0.27)
      }
      break
    case 'spray':
    case 'diffuse':
    case 'paper':
      emit('vent', 0.125, 0.45, 0.71)
      emit('glass', 0.286, 0.201, pitch, 0.19)
      if (z === 27) {
        emit('steam', 0.64, 0.32, 1.475)
        emit('drip', 2.1, 0.24)
      }
      if (z === 17) emit('debris', 0.32, 0.167, 0.9, 0.28)
      break
    case 'fan':
    case 'rotor':
    case 'drive':
    case 'vibration':
    case 'target':
    case 'pump':
      emit('drive', 0.074, 0.325, 0.911, -0.2, 2.86)
      motor(0.492, 5.81, 0.3)
      motor(5.143, 4.44, 0.212)
      emit('rotor', 1.21, 0.179, pitch, 0.12)
      if (kind === 'vibration') emit('debris', 1.8, 0.419, 0.711)
      if (z > 85) clicks(3.44, 8.51, 14)
      break
    case 'counter':
    case 'pulse':
    case 'pair':
    case 'scan':
    case 'beam':
    case 'ion':
    case 'column':
    case 'trap':
      click(0.027, 0.43)
      motor(0.23, 2.64, 0.105)
      hum(0.556, 9.3, 0.103)
      if (kind === 'counter') emit(z === 98 || z === 100 ? 'mic92' : 'mic88', 1.282, 0.522, 1, 0.12)
      else if (kind === 'column') {
        emit('pour', 0.913, 0.187, 0.716)
        emit('bubbles', 2.253, 0.085, pitch, 0.12)
      } else if (kind === 'scan' || kind === 'trap') emit('drive', 0.617, 0.14, 1.194, 0.21)
      if (kind === 'pulse' || kind === 'pair') {
        const moments =
          z === 89
            ? [2.4, 3.9, 5.15, 7.1]
            : z === 118
              ? [2.33, 3.67, 5.34, 6.75, 8.41]
              : [2.16, 4.51, 6.65, 7.86]
        moments.forEach((at, i) => {
          detect(at, 0.38 * (i % 2 ? 1 : -1), 0.352)
          if (kind === 'pair') detect(at + 0.02, -0.48, 0.24)
        })
      } else clicks(2 + rand(), 8.42, 5 + (z % 13), 0.099)
      detect(8.529, 0.233, 0.149)
      break
    case 'alarm':
      air(0.42, 6.65, 0.089, 1270, 130, 0.31)
      emit('take95', 5.41, 0.186, 1, 0.13, 0.84)
      emit('mic95', 6.81, 0.135, 1, 0.13, 1.85)
      break
    case 'sediment':
      emit('pour', 0.41, 0.428, 0.857)
      emit('bubbles', 1.28, 0.37, 0.71)
      emit('sloshing', 5.692, 0.274, 0.635)
      break
    case 'align':
    case 'prism':
    case 'lens':
    case 'optics':
    case 'spectrum':
    case 'scope':
      emit('knob', 0.292, 0.369, pitch)
      emit('drive', 0.633, 0.066, 0.904, 0.17)
      emit('glass', 3.906, 0.041, pitch)
      click(5.159, 0.188)
      break
    case 'quiet':
    case 'bulb':
    case 'photo':
    case 'laser':
    case 'fluor':
    case 'helium':
    case 'capacitor':
    case 'power':
    case 'pixels':
    case 'plate':
      if (op.method !== 'switch') click(0.216, 0.35)
      if (kind !== 'quiet' && z !== 65) hum(0.265, z === 73 ? 5.3 : 8.88, 0.153)
      if (kind === 'plate') emit('bubbles', 1.336, 0.181, 0.71, 0.16)
      if (z === 73 || z === 67) click(4.137, 0.445)
      if (z === 34 || z === 77) emit('drive', 0.742, 0.13, pitch)
      if (kind === 'fluor') click(7.717, 0.264)
      if (z === 74) emit('mic74', 0.025, 0.68, 1, -0.05)
      if (z === 74 || z === 21) emit('metal', 7.31, 0.093, 1.673, 0.18)
      break
    default:
      throw Error('Missing acoustic scene ' + kind)
  }
  if (collect) return
  // Short, diffuse early reflections keep impulse tails audible without clipping.
  let energy = 0,
    peak = 0
  for (let i = 0; i < length; i++) {
    const a = left[i],
      b = right[i]
    const l = a + (i > 701 ? right[i - 702] * 0.085 : 0) + (i > 1477 ? left[i - 1478] * 0.051 : 0)
    const r = b + (i > 663 ? left[i - 664] * 0.089 : 0) + (i > 1521 ? right[i - 1522] * 0.046 : 0)
    const env = Math.min(1, (length - i) / 3700, i / 91)
    left[i] = Math.tanh(l * 1.56) * env
    right[i] = Math.tanh(r * 1.56) * env
    energy += left[i] ** 2 + right[i] ** 2
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  }
  const scale = Math.min(0.89 / Math.max(0.001, peak), 0.084 / Math.sqrt(energy / (length * 2)), 1.8)
  for (let i = 0; i < length; i++) {
    left[i] *= scale
    right[i] *= scale
  }
  return { left, right, rate }
}

export class SoundStage {
  constructor() {
    this.volume = 0.64
    this.enabled = true
    try {
      this.enabled = localStorage.getItem('museum-fx') !== 'off'
      this.volume = clamp(+(localStorage.getItem('museum-volume') || 0.64), 0.02, 1)
    } catch {}
    this.ready = false
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.silence()
    })
    window.addEventListener('pagehide', () => this.silence())
  }
  unavailable() {
    this.enabled = false
    this.failed = true
    document.body.classList.add('no-audio')
    this.onChange?.()
  }
  unlock() {
    if (!this.enabled || this.failed) return
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext({ latencyHint: 'interactive' })
        this.fader = this.ctx.createGain()
        this.fader.gain.value = this.volume
        this.fader.connect(this.ctx.destination)
      } catch {
        this.unavailable()
        return
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => this.unavailable())
  }
  set(on, volume = this.volume) {
    this.volume = clamp(volume, 0.02, 1)
    this.enabled = on
    if (on) {
      if (this.failed || !this.ready) this.prime()
      this.unlock()
    } else this.silence()
    if (this.fader) this.fader.gain.setTargetAtTime(on ? this.volume : 0, this.ctx.currentTime, 0.012)
    try {
      localStorage.setItem('museum-fx', on ? 'on' : 'off')
      localStorage.setItem('museum-volume', this.volume)
    } catch {}
    this.onChange?.()
  }
  silence() {
    if (!this.active) return
    const { source, gain } = this.active,
      now = this.ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(0, now, 0.005)
    source.stop(now + 0.039)
    this.active = null
  }
  prime() {
    this.failed = false
    document.body.classList.remove('no-audio')
    const work = (this.warm = prepareAudio(this.id))
    work
      .then(() => {
        if (this.warm === work) this.ready = true
      })
      .catch(() => {
        // A slow or missing recording from the previous exhibit cannot mute the new one.
        if (this.warm === work) this.unavailable()
      })
  }
  bind(z, hand) {
    this.silence()
    this.id = z
    this.hand = hand
    this.ready = false
    this.warm = null
    if (this.enabled || this.failed) {
      this.enabled = true
      this.prime()
    }
    this.buffer = null
    this.dragKey = null
  }
  cue(name, amount = 0.32, x = 0) {
    this.unlock()
    if (!this.ctx || !this.ready || !this.enabled || !decoded[name]) return
    const ctx = this.ctx,
      m = ctx.createBufferSource(),
      v = ctx.createGain(),
      pan = ctx.createStereoPanner()
    m.buffer = decoded[name]
    pan.pan.value = clamp(x * 0.52, -0.8, 0.8)
    v.gain.value = amount
    v.gain.setTargetAtTime(0, ctx.currentTime + 0.13, 0.057)
    m.connect(v).connect(pan).connect(this.fader)
    m.start(0, 0, 0.45)
  }
  sync(t, speed, active, camera, induction) {
    if (!active || !this.enabled || !this.ready || !this.ctx || t >= 1 || this.ctx.state !== 'running') {
      this.silence()
      return
    }
    const ctx = this.ctx
    const part = this.hand.part,
      game = this.hand.space
    const key = [
      this.id,
      part.hitTime,
      part.hitPoint?.x,
      game.userData.aim?.x,
      induction?.motion,
      induction?.split,
      induction?.resistance,
      induction?.amplitude,
    ].join('/')
    if (!this.buffer || this.dragKey !== key) {
      this.silence()
      const data = acousticScene(
        this.id,
        part.hitTime,
        part.hitPoint?.x ?? game.userData.aim?.x ?? 0,
        undefined,
        induction,
      )
      this.buffer = ctx.createBuffer(2, data.left.length, data.rate)
      this.buffer.copyToChannel(data.left, 0)
      this.buffer.copyToChannel(data.right, 1)
      this.dragKey = key
    }
    const position = t * 10,
      now = ctx.currentTime
    if (this.active) {
      const a = this.active,
        expected = a.base + (now - a.wall) * a.speed
      if (speed !== a.speed || Math.abs(expected - position) > 0.125 || a.finished) this.silence()
    }
    if (!this.active) {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner()
      source.buffer = this.buffer
      source.playbackRate.value = speed
      source.connect(gain).connect(pan).connect(this.fader)
      gain.gain.value = 0
      const playing = (this.active = { source, gain, pan, base: position, wall: now, speed })
      source.onended = () => {
        playing.finished = true
      }
      source.start(now, position)
    }
    this.active.gain.gain.setTargetAtTime(clamp(0.95 + 0.155 * Math.log2(camera.zoom), 0.66, 1.17), now, 0.012)
    this.active.pan.pan.setTargetAtTime(clamp(-camera.position.x * 0.43, -0.45, 0.45), now, 0.04)
  }
}
