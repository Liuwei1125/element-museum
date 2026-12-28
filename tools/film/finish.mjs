// Generate poster frames and timed descriptions, and validate every decoded frame.
// The product archive itself contains no external video references in this reel.
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const dir = process.env.FILM_OUT || 'press/video' + (process.argv.includes('--zh') ? '/zh' : '')
const check = process.argv.includes('--check')
const ff = (...args) =>
  execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-xerror', '-threads', '2', ...args], {
    maxBuffer: 8 * 1024 * 1024,
  })
const text = [
  [102, 84, 'A drag rotates a bismuth crystal.', '拖动铋晶，棱边随角度变色。'],
  [108, 90, 'Copper coats the dipped end of the iron strip.', '铁片提起，浸过溶液的部分覆上一层铜。'],
  [81, 69, 'Silver branches spread along copper.', '银晶在铜表面长出分枝。'],
  [78, 57, 'A magnesium ribbon burns white.', '镁带燃起耀眼的白光。'],
  [96, 78, 'Potassium flares and water droplets scatter.', '钾在水面闪燃，水滴飞散。'],
  [63, 0, 'Diamond facets catch the light.', '金刚石切面折射光线。'],
  [72, 72, 'Native gold. Explore all 118 elements.', '自然金。继续探索 118 种元素。'],
]
function tc(f) {
  const n = Math.round((f * 1000) / 30)
  return '00:00:' + String(Math.floor(n / 1000)).padStart(2, '0') + '.' + String(n % 1000).padStart(3, '0')
}
let bytes = 0
for (const [ix, base] of ['element-museum', 'portrait'].entries()) {
  if (ix ? process.argv.includes('--wide') : process.argv.includes('--portrait')) continue
  const name = dir + '/' + base
  const file = name + '.mp4'
  const streams = JSON.parse(
    execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file]),
  ).streams
  assert.equal(streams.length, 1)
  const video = streams[0]
  assert.equal(video.codec_name, 'h264')
  assert.equal(video.pix_fmt, 'yuv420p')
  assert.equal(video.r_frame_rate, '30/1')
  assert.equal(video.width, ix ? 1080 : 1920)
  assert.equal(video.height, ix ? 1920 : 1080)
  assert.equal(+video.duration, ix ? 15 : 20)
  const [w, h] = ix ? [54, 96] : [96, 54]
  const pix = ff(
    '-i',
    file,
    '-an',
    '-vf',
    'scale=' + w + ':' + h + ':flags=area',
    '-pix_fmt',
    'gray',
    '-f',
    'rawvideo',
    '-',
  )
  assert.equal(pix.length, video.nb_frames * w * h)
  let same = 0
  for (let i = 1; i < video.nb_frames; i++) {
    const k = i * w * h
    if (pix.subarray(k - w * h, k).equals(pix.subarray(k, k + w * h))) same++
  }
  assert.equal(same, 0)
  bytes += statSync(file).size
  console.log(
    base,
    video.width,
    video.height,
    video.duration + ' s',
    video.nb_frames,
    'frames',
    same,
    'identical adjacent thumbnails',
  )
  if (check) assert(statSync(name + '.jpg').size > 0)
  else
    ff(
      '-y',
      '-ss',
      ix ? '2.55' : '3.00',
      '-i',
      file,
      '-an',
      '-frames:v',
      '1',
      '-vf',
      'scale=iw:ih:in_color_matrix=bt709:out_color_matrix=bt601',
      '-q:v',
      '2',
      name + '.jpg',
    )
  for (const [lang, col] of [
    ['en', 2],
    ['zh-CN', 3],
  ]) {
    let frame = 0,
      cues = 'WEBVTT\n'
    for (const row of text) {
      if (!row[ix]) continue
      const end = frame + row[ix]
      cues += '\n' + tc(frame) + ' --> ' + tc(end) + (ix ? ' line:21%\n' : ' line:12%\n') + row[col] + '\n'
      frame = end
    }
    assert.equal(frame, +video.nb_frames)
    const track = name + '.' + lang + '.vtt'
    if (check) assert.equal(readFileSync(track, 'utf8'), cues, 'Stale captions in ' + track)
    else writeFileSync(track, cues)
  }
}
console.log(bytes, 'bytes of silent video')
