// Constant-pressure, unit-mass enthalpy balance near melting. See docs/atomic-world/linked153.md.
// Energies in J/g, heat capacities in J/(g K). The rate of heat exchange is illustrative.
export const materials153 = {
  7: {
    name: ['冰与水', 'Ice and water'],
    symbol: 'H₂O',
    tm: 0,
    cs: 2.1,
    cl: 4.22,
    latent: 333.4,
    drive: 18,
    start: 12,
    max: 28,
    process: 'cool',
    url: 'https://www.nist.gov/publications/properties-ice-and-supercooled-water',
  },
  14: {
    name: ['直拉硅单晶', 'Silicon growth'],
    symbol: 'Si',
    tm: 1414,
    cs: 1.041,
    cl: 0.968,
    latent: 1788,
    drive: 95,
    start: 85,
    max: 160,
    process: 'cool',
    url: 'https://webbook.nist.gov/cgi/cbook.cgi?ID=C7440213&Mask=2',
  },
  31: {
    name: ['镓的熔化与凝固', 'Melting gallium'],
    symbol: 'Ga',
    tm: 29.7646,
    cs: 0.375,
    cl: 0.408,
    latent: 80.24,
    drive: 17,
    start: 10,
    max: 26,
    process: 'heat',
    url: 'https://webbook.nist.gov/cgi/cbook.cgi?ID=C7440553&Mask=2',
  },
}
export const clamp153 = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export function seeds153(seed, nuclei = 1) {
  const points = [seed.slice()]
  if (nuclei === 3) {
    const a = Math.atan2(seed[1], seed[0])
    for (const d of [-1, 1]) {
      const theta = a + (d * 2 * Math.PI) / 3
      points.push([0.57 * Math.cos(theta), 0.57 * Math.sin(theta)])
    }
  }
  return points
}
export function initial153(id) {
  const cfg = materials153[id]
  return {
    id,
    process: cfg.process,
    drive: cfg.drive,
    nuclei: 1,
    seed: [-0.29, 0.17],
    seedAt: 0.23,
    selected: 0,
    t: id === 14 ? 0.55 : id === 31 ? 0.41 : 0.585,
    mode: 'all',
    rate: 1,
    apparatus: id !== 7,
  }
}
// Classical spherical cluster. R in units of a reference critical radius and
// W in units of its work of formation. u = driving force / reference value.
export const barrier153 = (r, u) => 3 * r * r - 2 * u * r * r * r
export function thermal153(s) {
  const { id, process, seedAt, nuclei } = s,
    m = materials153[id]
  const { tm, cs, cl, latent: L, start } = m
  const cool = process === 'cool',
    direction = cool ? -1 : 1,
    under = cool && id !== 14
  const drive = clamp153(s.drive, 0, m.max)
  const c0 = cool ? cl : cs,
    c1 = cool ? cs : cl
  // Rescale time to expand the initial transient. x is integrated conductance per gram.
  const full = (1.53 * L) / m.drive,
    x = (t) => full * t ** 1.46,
    inv = (v) => (v / full) ** (1 / 1.46)
  const cross = drive ? inv(c0 * Math.log1p(start / drive)) : Infinity
  const onset = under ? (nuclei ? Math.max(cross, seedAt) : Infinity) : cross
  const offset = (t) => direction * (drive - (drive + start) * Math.exp(-x(t) / c0))
  const dip = under && onset <= 1 ? Math.max(0, -offset(onset)) : 0
  const flash = dip > 1e-8 ? 0.056 : 0
  const recovered = clamp153((dip * cl) / L)
  const plateau = onset + flash
  const finish = drive ? inv(x(plateau) + (L * (1 - recovered)) / drive) : Infinity
  const h0 = (cool ? L : 0) - direction * c0 * start
  const at = (u) => {
    const t = clamp153(u)
    let solid = cool ? 0 : 1,
      dT = offset(t),
      stage = cool ? 'chill' : 'warm'
    if (t >= onset) {
      if (t < plateau) {
        const r = (t - onset) / flash
        solid = recovered * r * r * (3 - 2 * r)
        // Adiabatic recalescence. Energy is redistributed inside the sample.
        dT = (solid * L - cl * dip) / (cl + (cs - cl) * solid)
        stage = 'flash'
      } else if (t < finish) {
        const moved = clamp153(recovered + (drive * (x(t) - x(plateau))) / L)
        solid = cool ? moved : 1 - moved
        dT = 0
        stage = cool ? 'freeze' : 'melt'
      } else {
        solid = cool ? 1 : 0
        dT = direction * drive * (1 - Math.exp(-(x(t) - x(finish)) / c1))
        stage = cool ? 'solid' : 'liquid'
      }
    } else if (under && t > cross) stage = 'super'
    const heat = L * (1 - solid) + (cl + (cs - cl) * solid) * dT - h0
    return {
      t,
      id,
      process,
      stage,
      tm,
      temperature: tm + dT,
      solid,
      heat,
      bath: tm + direction * drive,
      latent: L * (cool ? solid : 1 - solid),
    }
  }
  return { at, finish, plateau, cross, onset, dip, recovered }
}
// Link by the event, keeping model fraction distinct from the position of the instrument.
export function theatre153(f) {
  if (f.id === 14) return f.solid
  if (f.id === 7) return f.t
  const melt = 1 - f.solid
  if (melt < 0.08) return 2.225 * melt
  if (melt < 0.8) return 0.178 + (melt - 0.08) * (0.165 / 0.72)
  return 0.343 + (melt - 0.8) * (0.657 / 0.2)
}
export function inverse153(s, q) {
  if (s.id === 7) return q
  const { at } = thermal153(s)
  if (Math.abs(theatre153(at(0)) - q) < 1e-10) return 0
  if (Math.abs(theatre153(at(1)) - q) < 1e-10) return 1
  const increasing = (s.id === 14) === (s.process === 'cool')
  let a = 0,
    b = 1
  for (let i = 0; i < 36; i++) {
    const x = (a + b) / 2
    if (theatre153(at(x)) < q === increasing) a = x
    else b = x
  }
  return (a + b) / 2
}
