import { elements } from '../data/elements-records.ts'
import { species } from './atom-data.js'
import { profiles, probabilities } from './atom-density.js'

const bySymbol = new Map(elements.map((e) => [e.symbol, e]))
// Bound mononegative closed shells only. Free atomic O²⁻ is deliberately absent.
const closed = { H: 'He', F: 'Ne', Cl: 'Ar', Br: 'Kr', I: 'Xe' }
const superDigits = '⁰¹²³⁴⁵⁶⁷⁸⁹'
export const superscript = (n) => String(n).replace(/\d/g, (x) => superDigits[x])
export const charges = (symbol) => [...(closed[symbol] ? [-1] : []), ...species[symbol].map((_, q) => q)]

function parse(ground) {
  const [core] = ground.match(/^\[[A-Za-z]+\]/) || []
  const parts = core ? parse(bySymbol.get(core.slice(1, -1)).configuration) : []
  for (const [, n, kind, k] of ground.normalize('NFKC').matchAll(/(\d)([spdf])(\d*)/g)) {
    const count = Number(k || 1)
    const width = 'spdf'.indexOf(kind) * 2 + 1
    const boxes = Array.from({ length: width }, (_, i) => +(i < count) + +(i + width < count))
    parts.push({ n: Number(n), kind, label: n + kind, count, boxes })
  }
  return parts
}

export function composition(z, mass, q = 0) {
  const element = elements[z - 1]
  const symbol = element.symbol
  const [choices] = species[symbol]
  if (!choices.includes(mass)) mass = choices[0]
  if (!charges(symbol).includes(q)) q = 0
  const ground =
    q < 0
      ? bySymbol.get(closed[symbol]).configuration
      : q === 0
        ? element.configuration.split('（')[0]
        : species[symbol][q]
            .split('.')
            .filter(Boolean)
            .map((x) => (x.startsWith('[') ? x : x.slice(0, 2) + superscript(x.slice(2) || 1)))
            .join(' ')
  const orbitals = parse(ground)
  const shells = []
  for (const { n, count } of orbitals) shells[n - 1] = (shells[n - 1] || 0) + count
  return {
    element,
    z,
    mass,
    q,
    neutrons: mass - z,
    electrons: z - q,
    choices,
    ground,
    shells,
    orbitals,
    predicted: z >= 103,
    profile: profiles[symbol + mass],
  }
}

// Inverse CDF with constant volume density between neighbouring quantiles.
export function radiusAt(radii, u) {
  let i = 1
  while (i < probabilities.length - 1 && u > probabilities[i]) i++
  const t = (u - probabilities[i - 1]) / (probabilities[i] - probabilities[i - 1])
  const a = radii[i - 1] ** 3
  return Math.cbrt(a + (radii[i] ** 3 - a) * t)
}
