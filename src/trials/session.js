import { samples, movies, edition } from './catalog.js'

const shuffle = (array) => {
  const result = array.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export const cues = ['shape', 'texture', 'light', 'focus', 'motion', 'context']
export const types = ['still', 'macro', 'motion']
const key = 'element-museum-observations-v1'
const limit = 240

export function deal(mode) {
  const stills = shuffle(samples)
  const clips = shuffle(movies)
  const kinds =
    mode === 'mix' ? shuffle([...types, ...types]) : Array(mode === 'motion' ? movies.length : 6).fill(mode)
  const session = crypto.randomUUID?.() ?? String(Date.now())
  // An independent coin per question. Counting revealed answers cannot predict the last one.
  return kinds.map((kind, i) => {
    const { z } = (kind === 'motion' ? clips : stills).pop()
    return { session, edition, number: i + 1, kind, z, source: Math.random() < 0.5 ? 'model' : 'real' }
  })
}
export function summarize(rows) {
  return types
    .map((kind) => {
      const items = rows.filter((r) => r.kind === kind)
      const count = (fn) => items.filter(fn).length
      return {
        kind,
        total: items.length,
        correct: count((r) => r.choice === r.source),
        unsure: count((r) => r.choice === 'unsure'),
        mistaken: count((r) => r.choice === 'real' && r.source === 'model'),
        renders: count((r) => r.source === 'model'),
      }
    })
    .filter((item) => item.total)
}
export function journal() {
  let rows = []
  let persistent = true
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]')
    rows = saved
      .filter(
        (r) =>
          r &&
          (types.includes(r.kind) || r.kind === 'inspection') &&
          Number.isInteger(r.z) &&
          r.z > 0 &&
          r.z <= 119 &&
          Array.isArray(r.cues),
      )
      .slice(-limit)
  } catch {
    persistent = false
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(rows))
      persistent = true
    } catch {
      persistent = false
    }
  }
  return {
    get records() {
      return rows
    },
    get persistent() {
      return persistent
    },
    add(row) {
      rows = [...rows.slice(1 - limit), { ...row, at: new Date().toISOString() }]
      save()
    },
    clear() {
      rows = []
      save()
    },
    export() {
      const data = JSON.stringify({ format: 'Element Museum • Observations 1', records: rows }, null, 2)
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = 'element-museum-observations-' + new Date().toISOString().slice(0, 10) + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    },
  }
}
