import { displacement, displacementData } from './displacement.js'
import { hopperGrowth } from './hopper-growth.js'
import { finishMachine } from './instrument-finish.js'
import { enhanceMist } from './mist.js'
import { early, earlyData } from './early.js'
import { metallab, metalData } from './metallab.js'
import { detection, detectionData } from './detection.js'
import { fireData } from './fire-data.js'
import { hydrogen, wool, flame, coil, pyrotechnic, colloid, spectrum, phosphors } from './fire.js'

import { salts } from './salts.js'
import { water } from './water3.js'
import { magnesium } from './ignition.js'
import { outfit } from './instruments.js'
const special = {
  1: hydrogen,
  3: salts,
  5: salts,
  8: flame,
  11: water,
  12: magnesium,
  16: flame,
  19: water,
  20: salts,
  22: pyrotechnic,
  26: wool,
  29: salts,
  37: spectrum,
  38: pyrotechnic,
  55: spectrum,
  56: pyrotechnic,
  74: coil,
  79: colloid,
  80: phosphors,
  83: hopperGrowth,
  119: displacement,
}
export const experiments = { ...earlyData, ...metalData, ...detectionData, ...fireData, 119: displacementData }
export const peak = (z) =>
  ({
    1: 0.353,
    3: 0.445,
    20: 0.53,
    29: 0.468,
    6: 0.72,
    7: 0.745,
    11: 0.61,
    12: 0.5,
    19: 0.492,
    26: 0.485,
    37: 0.68,
    38: 0.56,
    55: 0.66,
    56: 0.57,
    34: 0.43,
    49: 0.74,
    60: 0.513,
    13: 0.225,
    52: 0.419,
    75: 0.71,
    73: 0.585,
    35: 0.105,
    46: 0.55,
    79: 0.86,
    80: 0.388,
    47: 0.81,
    50: 0.79,
    51: 0.396,
    82: 0.49,
    83: 0.865,
    119: 0.975,
    84: 0.568,
  })[z] ?? 0.56
export function experiment(z) {
  const make = special[z] ?? (earlyData[z] ? early : metalData[z] ? metallab : detection)
  const object = make(z)
  if ([7, 39, 53].includes(z)) enhanceMist(object, z)
  // Scuffed finish on machined supports. Liquids, electrodes, deposited
  // crystals and polished optics keep their specimen-specific shaders.
  if (
    [
      2, 3, 5, 8, 9, 13, 14, 15, 16, 18, 20, 21, 22, 27, 28, 29, 32, 34, 36, 37, 41, 43, 46, 49, 52, 54, 55, 57,
      58, 59, 60, 61, 62, 64, 66, 68, 69, 70, 71, 72, 73, 74, 75, 77, 78, 80, 81,
    ].includes(z)
  ) {
    finishMachine(object.root, z)
  }
  object.exposure =
    {
      4: 0.64,
      7: 0.765,
      1: 0.94,
      23: 0.7,
      24: 0.8,
      25: 0.8,
      33: 0.68,
      40: 0.65,
      65: 0.34,
      69: 0.55,
      80: 0.65,
      92: 0.66,
    }[z] ?? 0.96
  const scale = { 23: 0.946, 24: 0.946, 25: 0.946, 31: 0.93, 50: 0.9, 83: 0.92 }[z]
  if (scale) object.root.scale.multiplyScalar(scale)
  if ([1, 26, 39, 44, 48, 53, 79].includes(z)) {
    const data = object.root.userData
    object.labOptions = () => ({ value: data.probe, origin: data.origin?.toArray() })
    object.configureLab = ({ value, origin }) => {
      if (value != null) data.probe = Math.max(0, Math.min(1, value))
      if (origin && data.origin) data.origin.fromArray(origin)
    }
    object.resetLab = () => {
      delete data.probe
    }
  }
  if ([2, 3, 5, 10, 11, 19, 20, 29, 37, 55].includes(z)) {
    let light
    object.labOptions = () => ({ light })
    object.configureLab = (options) => {
      light = options.light
      if (z === 10 && light?.aim) object.root.children[0].userData.touchTarget.fromArray(light.aim)
    }
    object.resetLab = () => {
      light = undefined
    }
  }
  if ([7, 14, 31].includes(z)) {
    let thermal
    object.labOptions = () => ({ thermal })
    object.configureLab = (options) => {
      thermal = options.thermal
    }
    object.resetLab = () => {
      thermal = undefined
    }
  }
  return outfit(object, z, experiments[z].color)
}
