// Run from repository root. Needs Chrome, Playwright and FFmpeg with libx264.
// Both films consist of new renders. No photographic reference plates,
// film excerpts, generated voices or music are read by the production.
import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const flags = process.argv.slice(2)
const zh = flags.includes('--zh')
const sample = flags.includes('--sample')
const fps = 30
const encPath = process.env.FFMPEG || 'ffmpeg'
const outDir = process.env.FILM_OUT || 'press/video' + (zh ? '/zh' : '')
mkdirSync(outDir, { recursive: true })
const server = process.env.DEV_BASE
  ? null
  : await createServer({
      configFile: false,
      server: { port: 0, host: '127.0.0.1', hmr: false, watch: null },
      logLevel: 'error',
      cacheDir: 'tools/film/.cache-museum-film',
    })
await server?.listen()
const base = process.env.DEV_BASE || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--disable-crashpad-for-testing',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--mute-audio',
  ],
})
const examples = [
  [83, 102, 84, [0, 0.45, 0.86]],
  [119, 108, 90, [0.055, 0.3, 0.6, 0.91]],
  [47, 81, 69, [0.58]],
  [12, 78, 57, [0.2, 0.69]],
  [19, 96, 78, [0.21, 0.416, 0.61]],
  [6, 63, 0, [0.38]],
  [79, 72, 72, [0.4]],
]
function lerp(a, b, t) {
  return a + (b - a) * t
}
function gesture(f, n, w, h) {
  const t = Math.min(1, Math.max(0, (f / (n - 1) - 0.19) / 0.57))
  const c = t * t * (3 - 2 * t)
  const x = Math.round(w * (w > h ? 0.687 : 0.5) + lerp(-1, 1, c) * h * 0.104)
  const y = Math.round(h * ((w > h ? 0.51 : 0.43) + 0.047 * Math.sin(c * Math.PI * 1.3)))
  return { x, y, held: t > 0 && t < 1 }
}
async function render(tall) {
  const [width, height] = tall ? [1080, 1920] : [1920, 1080]
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log('error', e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 512))
    }
  })
  await p.goto(new URL('tools/film/stage.html' + (zh ? '?zh' : ''), base).href)
  await p.waitForFunction(() => window.film)
  const file = outDir + '/' + (tall ? 'portrait' : 'element-museum') + '.mp4'
  const command = sample
    ? [
        '-vf',
        tall ? 'scale=225:400,tile=5x3' : 'scale=460:258,tile=3x5',
        '-frames:v',
        '1',
        '-q:v',
        '2',
        'tools/film/proof-' + Number(tall) + '.jpg',
      ]
    : [
        '-an',
        '-vf',
        'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-threads',
        '4',
        '-crf',
        '16',
        '-maxrate',
        tall ? '6900k' : '9400k',
        '-bufsize',
        tall ? '12500k' : '17200k',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-movflags',
        '+faststart',
        '-metadata',
        zh ? 'title=元素博物馆 · 交互式元素周期表' : 'title=Element Museum | An interactive periodic table',
        '-metadata',
        zh
          ? 'comment=三维模拟，静音。晶体生长与反应时间经过调整。Three.js 渲染。'
          : 'comment=3D simulation. Silent. Time-remapped crystal growth and reactions. Rendered in Three.js.',
        file,
      ]
  const encoder = spawn(
    encPath,
    [
      '-v',
      'error',
      '-y',
      '-framerate',
      String(fps),
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      ...command,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const done = once(encoder, 'close')
  let held = false,
    frames = 0
  try {
    for (const [z, wideCount, tallCount, tests] of examples) {
      const n = tall ? tallCount : wideCount
      if (!n) continue
      await p.evaluate((z) => window.film.configure(z), z)
      const start = Date.now()
      const ids = sample ? tests.map((t) => Math.round(t * (n - 1))) : Array.from({ length: n }, (_, i) => i)
      for (const f of ids) {
        const pointer = gesture(f, n, width, height)
        if (z === 83) {
          if (pointer.held && !held) await p.mouse.down()
          await p.mouse.move(pointer.x, pointer.y)
          if (!pointer.held && held) await p.mouse.up()
          held = pointer.held
        }
        const data = await p.evaluate((args) => window.film.frame(...args), [z, f, n, pointer])
        const frame = Buffer.from(data, 'base64')
        if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain')
        frames++
      }
      console.log(width + 'x' + height, z, ids.length + ' frames', Date.now() - start + 'ms')
      assert.deepEqual(errors, [])
    }
  } finally {
    encoder.stdin.end()
    await p.close()
  }
  assert.equal((await done)[0], 0)
  if (!sample) {
    const media = JSON.parse(
      execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file]),
    ).streams
    assert.equal(media.length, 1)
    assert.equal(media[0].codec_name, 'h264')
    assert.equal(media[0].width, width)
    assert.equal(media[0].height, height)
    assert.equal(Number(media[0].nb_frames), frames)
    assert.equal(frames, tall ? 450 : 600)
    console.log(file, frames, statSync(file).size + ' bytes')
  }
}
async function loop() {
  const p = await browser.newPage({ viewport: { width: 1728, height: 972 }, deviceScaleFactor: 1 })
  await p.goto(new URL('tools/film/stage.html', base).href)
  await p.waitForFunction(() => window.film)
  const name = outDir + '/bismuth-loop.webp'
  const encoder = spawn(
    encPath,
    [
      '-v',
      'error',
      '-y',
      '-framerate',
      '18',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-an',
      '-vf',
      'scale=768:432:flags=lanczos,format=yuv420p',
      '-loop',
      '0',
      '-c:v',
      'libwebp_anim',
      '-quality',
      '62',
      '-compression_level',
      '4',
      name,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const done = once(encoder, 'close')
  const n = 72
  try {
    for (let i = 0; i < n; i++) {
      const value = await p.evaluate(([i, n]) => window.film.bismuthLoop(i, n), [i, n])
      if (!encoder.stdin.write(Buffer.from(value, 'base64'))) await once(encoder.stdin, 'drain')
    }
  } finally {
    encoder.stdin.end()
    await p.close()
  }
  assert.equal((await done)[0], 0)
  console.log(name, n + ' frames', statSync(name).size + ' bytes')
}
try {
  if (flags.includes('--loop')) await loop()
  else {
    if (!flags.includes('--portrait')) await render(false)
    if (!flags.includes('--wide')) await render(true)
  }
} finally {
  await browser.close()
  await server?.close()
}
