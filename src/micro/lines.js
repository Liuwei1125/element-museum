// Air wavelengths from NIST Handbook of Basic Atomic Spectroscopic Data.
// H I strong lines, one listed component per Balmer group. Ne I persistent
// lines. The level energies of Ne I below are term values in cm^-1.
const cmToEV = 1.239841984332e-4
export const hydrogen = [
  [410.174, 6, 'Hδ'],
  [434.0462, 5, 'Hγ'],
  [486.13615, 4, 'Hβ'],
  [656.28518, 3, 'Hα'],
].map(([nm, n, name]) => ({
  nm,
  name,
  from: 'n = ' + n,
  to: 'n = 2',
  // Group-level energy difference, neglecting the fine-structure splitting.
  energy: 13.5984346 * (0.25 - 1 / (n * n)),
}))
export const neon = [
  [585.24879, 152970.7328, 135888.7173, 0, 1],
  [602.99969, 151038.4524, 134459.2871, 1, 1],
  [607.43377, 150917.4307, 134459.2871, 0, 1],
  [614.30626, 150315.8612, 134041.84, 2, 2],
  [616.35939, 151038.4524, 134818.6405, 1, 0],
  [621.72812, 150121.5922, 134041.84, 1, 2],
  [626.6495, 150772.1118, 134818.6405, 1, 0],
  [638.29917, 150121.5922, 134459.2871, 1, 1],
  [640.2248, 149657.0393, 134041.84, 3, 2],
  [650.65281, 149824.2215, 134459.2871, 2, 1],
  [659.89529, 151038.4524, 135888.7173, 1, 1],
  [692.94673, 150315.8612, 135888.7173, 2, 1],
  [703.24131, 148257.7898, 134041.84, 1, 2],
  [717.39381, 149824.2215, 135888.7173, 2, 1],
  [724.51666, 148257.7898, 134459.2871, 1, 1],
].map(([nm, upper, lower, ju, jl]) => ({
  nm,
  name: 'Ne I',
  from: '2p⁵3p  ·  J = ' + ju,
  to: '2p⁵3s  ·  J = ' + jl,
  energy: (upper - lower) * cmToEV,
  upper,
  lower,
}))
// A display palette, not a response model or a calibration of brightness.
export function ink(nm) {
  if (nm < 425) return '#9265ff'
  if (nm < 450) return '#6d8aff'
  if (nm < 500) return '#47dfff'
  if (nm < 590) return '#ffd45d'
  if (nm < 610) return '#ff9e52'
  if (nm < 630) return '#ff733f'
  if (nm < 650) return '#ff5241'
  return '#ff3a4c'
}
