// Fast-start, single-track ISO BMFF for browsers with AVC but no VP8 encoder.
// Baseline AVC has no B-frames: presentation and decode order are the same.
// VideoEncoder supplies length-prefixed samples and the avcC record.
const zeros = (n) => new Uint8Array(n)
const word = (n) => new Uint8Array([n >>> 8, n])
const ints = (...values) => {
  const b = new Uint8Array(4 * values.length),
    v = new DataView(b.buffer)
  values.forEach((x, i) => v.setUint32(i * 4, x))
  return b
}
function box(type, ...parts) {
  const payload = new Blob(parts)
  return new Blob([ints(8 + payload.size), type, payload])
}
const full = (kind, ...parts) => box(kind, ints(0), ...parts)
const identity = ints(65536, 0, 0, 0, 65536, 0, 0, 0, 1 << 30)

export function mp4({ width, height, fps, seconds, title }, frames, description) {
  if (!description?.byteLength || frames.length !== fps * seconds || !frames[0]?.key)
    throw Error('Incomplete AVC sequence')
  const ticks = fps * 1000,
    duration = seconds * ticks
  const ftyp = box('ftyp', 'isom', ints(512), 'isomiso2avc1mp41')
  const mvhd = full(
    'mvhd',
    ints(0, 0, ticks, duration, 65536),
    word(256),
    zeros(10),
    identity,
    zeros(24),
    ints(2),
  )
  const tkhd = box(
    'tkhd',
    ints(7, 0, 0, 1, 0, duration),
    zeros(16),
    identity,
    ints(width * 65536, height * 65536),
  )
  const mdhd = full('mdhd', ints(0, 0, ticks, duration), word(0x55c4), word(0))
  const hdlr = full('hdlr', ints(0), 'vide', zeros(12), title, zeros(1))
  const vmhd = box('vmhd', ints(1), zeros(8))
  const dinf = box('dinf', full('dref', ints(1), box('url ', ints(1))))
  const avc = box(
    'avc1',
    zeros(6),
    word(1),
    zeros(16),
    word(width),
    word(height),
    ints(72 * 65536, 72 * 65536, 0),
    word(1),
    zeros(32),
    word(24),
    word(65535),
    box('avcC', description),
  )
  const stsd = full('stsd', ints(1), avc)
  const stts = full('stts', ints(1, frames.length, 1000))
  const keys = frames.flatMap((frame, i) => (frame.key ? [i + 1] : []))
  const stss = full('stss', ints(keys.length, ...keys))
  const stsc = full('stsc', ints(1, 1, frames.length, 1))
  const stsz = full('stsz', ints(0, frames.length, ...frames.map((f) => f.data.length)))
  function moov(offset) {
    const stbl = box('stbl', stsd, stts, stss, stsc, stsz, full('stco', ints(1, offset)))
    const mdia = box('mdia', mdhd, hdlr, box('minf', vmhd, dinf, stbl))
    return box('moov', mvhd, box('trak', tkhd, mdia))
  }
  const offset = ftyp.size + moov(0).size + 8
  return new Blob([ftyp, moov(offset), box('mdat', ...frames.map((f) => f.data))], { type: 'video/mp4' })
}
