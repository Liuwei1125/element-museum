import { mp4 } from './movie-mp4.js'

// Small video-only WebM writer. Timecodes come from the scene clock, never
// from wall time: a slow GPU changes the wait, not the length of a shot.
const bytes = (...values) => new Uint8Array(values)
function uint(n) {
  const result = []
  do {
    result.unshift(n & 255)
    n = Math.floor(n / 256)
  } while (n)
  return new Uint8Array(result)
}

function number(value) {
  const data = new Uint8Array(8)
  new DataView(data.buffer).setFloat64(0, value)
  return data
}

function size(n) {
  // Leave the all-ones pattern reserved for unknown-length elements.
  let marker = 128
  while (n >= marker - 1) marker *= 128
  return uint(marker + n)
}

function ebml(id, ...children) {
  const data = new Blob(children.map((c) => (typeof c === 'number' ? uint(c) : c)))
  return new Blob([uint(id), size(data.size), data])
}

export function webm({ width, height, fps, seconds, title }, frames) {
  if (frames.length !== seconds * fps || !frames[0]?.key) throw Error('Incomplete VP8 sequence')
  const header = ebml(
    0x1a45dfa3,
    ebml(0x4286, 1),
    ebml(0x42f7, 1),
    ebml(0x42f2, 4),
    ebml(0x42f3, 8),
    ebml(0x4282, 'webm'),
    ebml(0x4287, 4),
    ebml(0x4285, 2),
  )
  const info = ebml(
    0x1549a966,
    ebml(0x2ad7b1, 1000000),
    ebml(0x4489, number(seconds * 1000)),
    ebml(0x7ba9, title),
    ebml(0x4d80, 'Element Museum'),
    ebml(0x5741, 'Element Museum / 3D Simulation'),
  )
  const picture = ebml(0xe0, ebml(0xb0, width), ebml(0xba, height))
  const tracks = ebml(
    0x1654ae6b,
    ebml(
      0xae,
      ebml(0xd7, 1),
      ebml(0x73c5, 1),
      ebml(0x83, 1),
      ebml(0x9c, 0),
      ebml(0x86, 'V_VP8'),
      ebml(0x23e383, Math.round(1e9 / fps)),
      picture,
    ),
  )
  const clusters = [],
    cues = []
  const time = (i) => Math.round((i * 1000) / fps)
  // A keyframe opens every cluster. Store seekable offsets relative to the
  // segment payload. Place Cues before media for quick seeking from a Blob.
  for (let i = 0; i < frames.length; ) {
    const start = time(i),
      blocks = []
    if (!frames[i].key) throw Error('Missing seek frame')
    while (i < frames.length && (time(i) - start < 1000 || !frames[i].key)) {
      const dt = time(i) - start
      const { key, data } = frames[i++]
      blocks.push(ebml(0xa3, bytes(0x81, dt >> 8, dt, key ? 128 : 0), data))
    }
    clusters.push(ebml(0x1f43b675, ebml(0xe7, start), ...blocks))
    cues.push(start)
  }
  function index(length) {
    let pos = info.size + tracks.size + length
    return ebml(
      0x1c53bb6b,
      ...cues.map((start, i) => {
        const point = ebml(0xbb, ebml(0xb3, start), ebml(0xb7, ebml(0xf7, 1), ebml(0xf1, pos)))
        pos += clusters[i].size
        return point
      }),
    )
  }
  let directory = index(0)
  for (;;) {
    const adjusted = index(directory.size)
    if (adjusted.size === directory.size) {
      directory = adjusted
      break
    }
    directory = adjusted
  }
  return new Blob([header, ebml(0x18538067, info, tracks, directory, ...clusters)], { type: 'video/webm' })
}

// Browsers with a lossy WebP writer can produce independently decodable
// VP8 keyframes even when WebCodecs is unavailable (e.g. some file URLs).
async function webpFrame(canvas) {
  const data = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.91))
  if (data?.type === 'image/webp') {
    const raw = new Uint8Array(await data.arrayBuffer()),
      view = new DataView(raw.buffer)
    for (let p = 12; p + 8 <= raw.length; ) {
      const n = view.getUint32(p + 4, true)
      if (p + 8 + n > raw.length) break
      if (view.getUint32(p) === 0x56503820) return { key: true, data: raw.subarray(p + 8, p + 8 + n) }
      p += 8 + n + (n % 2)
    }
  }
  throw new DOMException('VP8 encoding unavailable', 'NotSupportedError')
}

export async function videoWriter(options) {
  const { width, height, fps } = options
  const frames = []
  const config = {
    codec: 'vp8',
    width,
    height,
    framerate: fps,
    bitrate: Math.round(width * height * 8.5),
    latencyMode: 'quality',
  }
  const probe = async () =>
    globalThis.VideoEncoder &&
    globalThis.VideoFrame &&
    (await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported
  if (!(await probe()) || !document.createElement('video').canPlayType('video/webm;codecs="vp8"')) {
    // Constrained baseline level 3.1 covers the three 24 fps film sizes.
    config.codec = 'avc1.42E01F'
    config.avc = { format: 'avc' }
    if (!(await probe()))
      return {
        method: 'webp',
        async add(canvas) {
          frames.push(await webpFrame(canvas))
        },
        async finish() {
          return webm(options, frames)
        },
        close() {
          frames.length = 0
        },
      }
  }
  let error, description
  const us = (i) => Math.round((i * 1e6) / fps)
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      if (Math.abs(chunk.timestamp - us(frames.length)) > 10)
        error = new Error('Unexpected encoder frame order')
      if (meta?.decoderConfig?.description) description ??= meta.decoderConfig.description
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      frames.push({ key: chunk.type === 'key', data })
    },
    error(e) {
      error = e
    },
  })
  try {
    encoder.configure(config)
  } catch (e) {
    if (encoder.state !== 'closed') encoder.close()
    throw e
  }
  return {
    method: 'webcodecs',
    async add(canvas, i) {
      if (error) throw error
      const frame = new VideoFrame(canvas, { timestamp: us(i), duration: us(i + 1) - us(i) })
      try {
        encoder.encode(frame, { keyFrame: i % fps === 0 })
      } finally {
        frame.close()
      }
      if (encoder.encodeQueueSize > 5) await encoder.flush()
    },
    async finish() {
      if (error) throw error
      await encoder.flush()
      if (error) throw error
      return config.avc ? mp4(options, frames, description) : webm(options, frames)
    },
    close() {
      if (encoder.state !== 'closed') encoder.close()
      frames.length = 0
    },
  }
}
