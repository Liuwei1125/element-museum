// A polarized capacitor, break-before-make selector and two constant resistors.
// Dimensionless teaching time. Positive I flows right on *both* leads, into Ta.
// Energy and power use different references (½ C Umax² and 2 Umax² / R₀).
const { exp, expm1, max, min, floor, sin, cos, PI, imul } = Math
const clamp = (q, lo = 0, hi = 1) => min(hi, max(lo, q))
const chargeAt = 0.08,
  holdAt = 0.4,
  dischargeAt = 0.55,
  tau0 = 0.09
const capacity = -expm1((chargeAt - holdAt) / tau0)
const total = 144

export function capacitorSample(s = {}) {
  const t = clamp(s.t ?? 0),
    bias = clamp(s.bias ?? 1),
    resistance = clamp(s.resistance ?? 1, 0.5, 2)
  const stage = t < chargeAt ? 'ready' : t < holdAt ? 'charge' : t < dischargeAt ? 'hold' : 'discharge'
  const tau = tau0 * resistance,
    dt = max(0, t - dischargeAt)
  const held = capacity * bias
  const voltage = t < holdAt ? -bias * expm1(-max(0, t - chargeAt) / tau0) : held * exp(-dt / tau)
  const current = !bias
    ? 0
    : stage === 'charge'
      ? (bias - voltage) * 0.5
      : stage === 'discharge'
        ? (-0.5 * voltage) / resistance
        : 0
  const energy = voltage * voltage
  const power = stage === 'discharge' ? (0.5 * energy) / resistance : 0
  // First order thermal indicator driven only by the resistive load's power.
  // Exact convolution means a seek, pause or frame-rate change cannot create a flash.
  const lag = 0.012
  const heat =
    (((0.5 * held * held) / resistance) * (exp((-2 * dt) / tau) - exp(-dt / lag))) / (1 - (2 * lag) / tau)
  return {
    t,
    q: t,
    bias,
    resistance,
    stage,
    tau,
    voltage,
    field: voltage,
    charge: voltage,
    energy,
    current,
    displacement: current,
    leakage: 0,
    power,
    light: heat,
    selected: clamp(Math.trunc(s.selected ?? 0), 0, total - 1),
    total,
    mode: s.mode || 'all',
    seed: s.seed | 0,
  }
}

function noise(i) {
  let a = imul(i ^ (i >>> 16), 0x7feb352d)
  a = imul(a ^ (a >>> 15), 0x846ca68b)
  return ((a ^ (a >>> 16)) >>> 0) / 2147483648 - 1
}

// A finite sample inside each metal lead, bounded away from the insulator.
// Antithetic fluctuations cancel for each lead. The ensemble displacement is
// exactly -0.92 Q, so mean velocity reverses with I, not with E in the oxide.
export function capacitorElectron(id, f) {
  const side = id < total / 2 ? -1 : 1
  const key = (id >> 1) + 319 * f.seed
  const clock = f.t * 75 + noise(key + 18) * 0.5,
    k = floor(clock),
    fraction = clock - k
  const delta = (i) => {
    const j = imul(key + 13, 4073) + 277 * i + k
    return (noise(j) * (1 - fraction) + noise(j + 1) * fraction) * (id % 2 ? -1 : 1)
  }
  const a = noise(id + 701) * PI
  const r = 0.91 * Math.sqrt((1 + noise(id + 1041)) / 2)
  return {
    id,
    side,
    x: 4.08 * side + 1.54 * noise(id + 744) + 0.46 - 0.92 * f.charge + 0.26 * delta(0),
    y: r * cos(a) + 0.245 * delta(1),
    z: r * sin(a) + 0.245 * delta(2),
  }
}

export function capacitorFrame(s = {}) {
  const f = capacitorSample(s)
  f.electrons = Array.from({ length: total }, (_, i) => capacitorElectron(i, f))
  return f
}
