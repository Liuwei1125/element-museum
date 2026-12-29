// Lumped constant-property thermoelectric generator. SI units except for
// inputs ta and tb (°C). N and S describe the two legs in each series pair.
export const module156 = Object.freeze({ pairs: 127, alpha: 0.0508, r: 2, k: 0.8, maxDelta: 140 })
const clip = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ramp = (x) => {
  const u = clip(x)
  return u * u * (3 - 2 * u)
}
const area = (x) => {
  const u = clip(x)
  return u * u * u * (1 - u * 0.5) + Math.max(0, x - 1)
}
export function generatorSample(s = {}) {
  const { alpha, r, k, maxDelta } = module156
  const t = clip(s.t ?? 0)
  const a = clip(s.a ?? 130, 20, 160),
    b = clip(s.b ?? 30, 20, 160)
  const load = s.load === -1 ? -1 : clip(s.load ?? 1, 0, 5),
    open = load === -1
  const start = (t - 0.05) / 0.25,
    swap = (t - 0.55) / 0.3
  // Endpoints and the exact zero crossing stay fixed when scrubbing.
  const amplitude = t === 0.7 ? 0 : ramp(start) - 2 * ramp(swap)
  const delta = (a - b) * amplitude
  const ta = (a + b + delta) * 0.5,
    tb = (a + b - delta) * 0.5
  const voc = alpha * delta
  const ratio = open ? 0 : 1 / (1 + load)
  const current = (voc * ratio) / r
  const voltage = open ? voc : current * load * r
  const power = voltage * current
  const conduction = k * Math.abs(delta)
  const joule = 0.5 * r * current * current
  const absI = Math.abs(current)
  const qHot = conduction + alpha * (273.15 + Math.max(ta, tb)) * absI - joule
  const qCold = conduction + alpha * (273.15 + Math.min(ta, tb)) * absI + joule
  const drive = delta / maxDelta,
    net = drive * ratio,
    counter = net - drive
  const integral = ((a - b) / maxDelta) * ratio * (0.25 * area(start) - 0.6 * area(swap))
  const spinScale = 2 * Math.sqrt(Math.max(0, load))
  const spin = net * spinScale,
    angle = integral * spinScale * 2 * Math.PI * 16
  return {
    t,
    q: t,
    a,
    b,
    ta,
    tb,
    delta,
    voc,
    voltage,
    current,
    power,
    qHot,
    qCold,
    conduction,
    joule,
    load,
    ratio,
    open,
    angle,
    spin,
    drive,
    net,
    counter,
    integral,
    efficiency: qHot ? power / qHot : 0,
    limit: Math.abs(delta) / (273.15 + Math.max(ta, tb)),
    available: (voc * voc) / (4 * r),
    mode: s.mode ?? 'all',
    selected: clip(s.selected | 0, 0, 159),
    seed: s.seed | 0,
    total: 160,
    stage: t < 0.05 ? 'equal' : t < 0.3 ? 'ramp' : t < 0.55 ? 'steady' : t < 0.85 ? 'swap' : 'reversed',
  }
}
export const generatorFrame = generatorSample
