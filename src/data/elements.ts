import { elements } from './elements-records'

export { elements }

export type ElementInfo = {
  z: number
  symbol: string
  name: string
  english: string
  /** 简化标准原子量，或用方括号标出的特定同位素质量数。 */
  mass: string
  period: number
  /** 镧系和锕系用 null 表示，与主表中的序号范围对应。 */
  group: number | null
  category: string
  /** 20 °C、常压下单质的参考物态。 */
  phase: string
  configuration: string
  shells: number[]
  oxidation: string
  fact: string
}

export const categories = [
  '碱金属',
  '碱土金属',
  '过渡金属',
  '其他金属',
  '类金属',
  '其他非金属',
  '卤素',
  '稀有气体',
  '镧系',
  '锕系',
]

const bySymbol = new Map(elements.map((e) => [e.symbol.toLowerCase(), e]))
const variants: Record<string, string> = {
  Al: 'aluminum',
  Cs: 'cesium',
  S: 'sulphur',
  W: 'wolfram',
}

export function getElement(symbol: string): ElementInfo {
  const e = bySymbol.get(symbol.trim().toLowerCase())
  if (!e) throw new RangeError(`未知元素符号 “${symbol}”`)
  return e
}

export function matchesElement(e: ElementInfo, query: string): boolean {
  const term = query.normalize('NFKC').trim().toLowerCase()
  if (!term) return true
  if (/^\d+$/.test(term)) return e.z === Number(term)
  // 符号优先，单独输入 O 时只定位氧，不匹配 Og、Os 和所有带 o 的英文名。
  if (bySymbol.has(term)) return bySymbol.get(term)?.symbol === e.symbol
  return (
    e.name === term ||
    e.english.toLowerCase().startsWith(term) ||
    Boolean(variants[e.symbol]?.startsWith(term))
  )
}

export function elementSource(e: ElementInfo): string {
  return `https://periodic-table.rsc.org/element/${e.z}/${e.english.toLowerCase()}`
}
