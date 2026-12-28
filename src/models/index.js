import { finish85 } from './finish85.js'
import { sulphur } from './sulphur.js'
import { meter } from './meter.js'
import { metals, supportsNative as rawMetal } from './metals.js'
import { exhibits, supportsNative as rawExhibit } from './exhibits.js'
import { minerals, supportsNative as rawMineral } from './minerals.js'
import { diamond } from './diamond.js'
import { gold, mercury } from './metallurgy.js'
import { bismuth } from './bismuth.js'

const detailed = { 16: sulphur, 86: meter }
const special = { 6: diamond, 79: gold, 80: mercury, 83: () => bismuth(true) }
function collection(z) {
  if ([1, 2, 7, 8, 9, 10, 17, 18, 35, 36, 54, 85, 86, 87].includes(z) || z >= 89) return exhibits
  if ([5, 14, 15, 16, 31, 32, 33, 34, 49, 50, 51, 52, 53, 84, 88].includes(z) || (z >= 57 && z <= 71))
    return minerals
  return metals
}

export function hasSample(z) {
  if (detailed[z]) return true
  if (special[z]) return false
  const factory = collection(z)
  return (factory === exhibits ? rawExhibit : factory === metals ? rawMetal : rawMineral)(z)
}

export function specimen(z, sample = false) {
  const native = sample && hasSample(z)
  const model = native && detailed[z] ? detailed[z]() : special[z] ? special[z]() : collection(z)(z, native)
  // Meter on the broad softbox reflection in the polished magnesium and rhodium.
  if (native && (z === 12 || z === 45)) model.exposure = z === 12 ? 0.71 : 0.795
  model.element = z
  model.sample = native
  model.fit ??= native
    ? z === 26
      ? 0.9
      : 0.957
    : ({ 23: 0.94, 25: 0.93, 30: 0.915, 37: 0.945, 52: 0.887, 93: 0.81, 98: 0.83 }[z] ?? 1)
  finish85(model, z, native)
  return model
}
