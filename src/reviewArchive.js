// The source measurements are the archive. Keep them independent of the current WebGL render.
import metals from '../docs/frames/deposition7.csv?raw'
import fire from '../docs/frames/fire-ec7.csv?raw'
import rain from '../docs/exact-frames/82.csv?raw'
import iron from '../docs/exact-frames/119.csv?raw'

const cache = new Map()
const source = { 12: fire, 19: fire, 47: metals, 50: metals, 51: metals, 83: metals, 82: rain, 119: iron }
export const canReview = (z) => !!source[z]

// Each cut has its own clock. For embedded films the CSV has frame ordinals only.
// Recover approximate original seconds from the declared cuts and local frame midpoints.
export function readArchive(z, frames, cuts) {
  if (cache.has(z)) return cache.get(z)
  const local = z === 82 || z === 119
  const [header, ...rows] = source[z].trim().split(/\r?\n/)
  const fields = header.split(',')
  const shots = new Map()
  const duration = local ? cuts[1] - cuts[0] + (cuts.length > 2 ? cuts[3] - cuts[2] : 0) : 0
  for (const line of rows) {
    if (!local && !line.startsWith(z + ',')) continue
    const values = line.split(',')
    const n = (key) => Number(values[fields.indexOf(key)])
    const t = local ? frames[n('frame')] : null
    const split = local && cuts.length > 2 && t * duration >= cuts[1] - cuts[0]
    const second = local ? t * duration + cuts[0] + (split ? cuts[2] - cuts[1] : 0) : n('second')
    let id = local ? (split ? 'rain2' : z === 82 ? 'rain1' : 'iron') : values[1]
    // The final 20 samples of Sb change to a close-up at the 654.354 s cut.
    if (z === 51 && second >= 654.354) id = '5b'
    if (!shots.has(id)) shots.set(id, [])
    const shot = shots.get(id)
    const valuesFor = (prefix) => {
      const field = (key) => n(prefix + '_' + key)
      const luma = local ? field('luma') : 0.2126 * field('r') + 0.7152 * field('g') + 0.0722 * field('b')
      // Never compare motion across the start of a shot.
      return [
        luma,
        shot.length ? field('motion') : null,
        local ? field('highlight_pct') : field('highlight_x255') / 2.55,
        ...(local ? [] : [field('white_x255') / 2.55]),
      ]
    }
    shot.push({
      second,
      t,
      phase: n(local ? 'model_p' : 'phase'),
      film: valuesFor(local ? 'film' : 'source'),
      model: valuesFor(local ? 'model' : 'sim'),
    })
  }
  const archive = [...shots].map(([id, rows]) => ({ id, rows }))
  cache.set(z, archive)
  return archive
}
