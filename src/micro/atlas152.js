// Selected neutral-atom transitions, ordered by increasing standard-air wavelength.
// Rows: nm (air), upper and lower term values in cm⁻¹ from the atomic ground
// level, upper and lower electronic states, optional Aki in s⁻¹ for the
// common-upper-level calcium branch study. See docs/atomic-world/atlas152.md.
import { hydrogen, neon } from './lines.js'

const hc = 1.239841984332e-4 // eV cm
const table = (name, n = 3) =>
  'https://physics.nist.gov/PhysRefData/Handbook/Tables/' + name + 'table' + n + '.htm'

export const sources = {
  h: table('hydrogen', 2),
  ne: table('neon'),
  he: 'https://physics.nist.gov/PhysRefData/ASD/lines_form.html',
  li: table('lithium'),
  na: table('sodium'),
  k: table('potassium'),
  rb: table('rubidium'),
  cs: table('cesium'),
  ca: table('calcium'),
  cu: table('copper'),
}

const lines = (rows) =>
  rows.map(([nm, upper, lower, from, to, aki]) => ({
    nm,
    upper,
    lower,
    from,
    to,
    energy: (upper - lower) * hc,
    ...(aki == null ? {} : { aki }),
  }))

// Neon levels use pair coupling. A prime distinguishes the ²P°₁/₂ core
// from the ²P°₃/₂ core. The final subscript is the total atomic J.
const neonLevels = {
  134041.84: '2p⁵3s [3/2]°₂',
  134459.2871: '2p⁵3s [3/2]°₁',
  134818.6405: '2p⁵3s′ [1/2]°₀',
  135888.7173: '2p⁵3s′ [1/2]°₁',
  148257.7898: '2p⁵3p [1/2]₁',
  149657.0393: '2p⁵3p [5/2]₃',
  149824.2215: '2p⁵3p [5/2]₂',
  150121.5922: '2p⁵3p [3/2]₁',
  150315.8612: '2p⁵3p [3/2]₂',
  150772.1118: '2p⁵3p′ [3/2]₁',
  150917.4307: '2p⁵3p [1/2]₀',
  151038.4524: '2p⁵3p′ [1/2]₁',
  152970.7328: '2p⁵3p′ [1/2]₀',
}

export const atlas = {
  // Preserve the 14.5 Balmer groups. H energies omit fine structure.
  h: hydrogen.map((line) => {
    const lower = (13.5984346 * 0.75) / hc
    return { ...line, upper: lower + line.energy / hc, lower, approximate: true }
  }),
  ne: neon.map((line) => ({
    ...line,
    from: neonLevels[line.upper],
    to: neonLevels[line.lower],
  })),
  // One representative fine-structure component per feature. NIST ASD
  // Ritz values avoid assigning a measured multiplet blend to one branch.
  he: lines([
    [388.86489, 185564.559327, 159855.971776, '1s3p ³P°₂', '1s2s ³S₁'],
    [402.6186, 193917.148684, 169086.76391, '1s5d ³D₃', '1s2p ³P°₂'],
    [447.14743, 191444.478329, 169086.76391, '1s4d ³D₃', '1s2p ³P°₂'],
    [501.5678, 186209.362333, 166277.437635, '1s3p ¹P°₁', '1s2s ¹S₀'],
    [587.56148, 186101.543585, 169086.76391, '1s3d ³D₃', '1s2p ³P°₂'],
    [667.81517, 186104.964095, 171134.894441, '1s3d ¹D₂', '1s2p ¹P°₁'],
    [706.51772, 183236.789095, 169086.76391, '1s3s ³S₁', '1s2p ³P°₂'],
  ]),
  li: lines([
    [460.2831, 36623.297, 14903.622, '4d ²D₃/₂', '2p ²P°₁/₂'],
    [460.2898, 36623.312, 14903.957, '4d ²D₅/₂', '2p ²P°₃/₂'],
    [610.3542, 31283.018, 14903.622, '3d ²D₃/₂', '2p ²P°₁/₂'],
    [610.3654, 31283.053, 14903.957, '3d ²D₅/₂', '2p ²P°₃/₂'],
    [670.7775, 14903.957, 0, '2p ²P°₃/₂', '2s ²S₁/₂'],
    [670.7926, 14903.622, 0, '2p ²P°₁/₂', '2s ²S₁/₂'],
    [812.6232, 27206.066, 14903.622, '3s ²S₁/₂', '2p ²P°₁/₂'],
    [812.6453, 27206.066, 14903.957, '3s ²S₁/₂', '2p ²P°₃/₂'],
  ]),
  na: lines([
    [588.995, 16973.368, 0, '3p ²P°₃/₂', '3s ²S₁/₂'],
    [589.5924, 16956.172, 0, '3p ²P°₁/₂', '3s ²S₁/₂'],
    [818.3256, 29172.889, 16956.172, '3d ²D₃/₂', '3p ²P°₁/₂'],
    [819.479, 29172.889, 16973.368, '3d ²D₃/₂', '3p ²P°₃/₂'],
    [819.4824, 29172.839, 16973.368, '3d ²D₅/₂', '3p ²P°₃/₂'],
  ]),
  k: lines([
    [404.414, 24720.139, 0, '5p ²P°₃/₂', '4s ²S₁/₂'],
    [404.721, 24701.382, 0, '5p ²P°₁/₂', '4s ²S₁/₂'],
    [766.48991, 13042.876, 0, '4p ²P°₃/₂', '4s ²S₁/₂'],
    [769.89645, 12985.17, 0, '4p ²P°₁/₂', '4s ²S₁/₂'],
  ]),
  rb: lines([
    [420.18, 23792.591, 0, '6p ²P°₃/₂', '5s ²S₁/₂'],
    [421.553, 23715.081, 0, '6p ²P°₁/₂', '5s ²S₁/₂'],
    [780.027, 12816.545, 0, '5p ²P°₃/₂', '5s ²S₁/₂'],
    [794.76, 12578.95, 0, '5p ²P°₁/₂', '5s ²S₁/₂'],
  ]),
  cs: lines([
    [455.528, 21946.396, 0, '7p ²P°₃/₂', '6s ²S₁/₂'],
    [459.317, 21765.35, 0, '7p ²P°₁/₂', '6s ²S₁/₂'],
    [852.113, 11732.3079, 0, '6p ²P°₃/₂', '6s ²S₁/₂'],
    [894.347, 11178.2686, 0, '6p ²P°₁/₂', '6s ²S₁/₂'],
  ]),
  ca: lines([
    [422.6727, 23652.304, 0, '4s4p ¹P°₁', '4s² ¹S₀'],
    [558.8757, 38259.124, 20371, '3d4p ³D°₃', '3d4s ³D₃'],
    [610.2722, 31539.495, 15157.901, '4s5s ³S₁', '4s4p ³P°₀', 9.6e6],
    [612.2219, 31539.495, 15210.063, '4s5s ³S₁', '4s4p ³P°₁', 2.87e7],
    [616.2172, 31539.495, 15315.943, '4s5s ³S₁', '4s4p ³P°₂', 3.54e7],
    [643.9073, 35896.889, 20371, '3d4p ³F°₄', '3d4s ³D₃'],
    [646.2566, 35818.713, 20349.26, '3d4p ³F°₃', '3d4s ³D₂'],
    [649.378, 35730.454, 20335.36, '3d4p ³F°₂', '3d4s ³D₁'],
  ]),
  cu: lines([
    [510.554, 30783.686, 11202.565, '3d¹⁰4p ²P°₃/₂', '3d⁹4s² ²D₅/₂'],
    [515.324, 49935.2, 30535.302, '3d¹⁰4d ²D₃/₂', '3d¹⁰4p ²P°₁/₂'],
    [521.82, 49942.057, 30783.686, '3d¹⁰4d ²D₅/₂', '3d¹⁰4p ²P°₃/₂'],
  ]),
}
