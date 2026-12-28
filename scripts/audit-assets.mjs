// Offline review of the public museum media. Run from any directory with Node 24+.
// Use --write only after reviewing new works, credits, source licences and edits.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { takes, license as takeTerms } from '../src/takes131/catalog.js'
import { movies, samples } from '../src/trials/catalog.js'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const write = process.argv[2] === '--write'
assert.equal(process.argv.length, write ? 3 : 2, 'Usage: node scripts/audit-assets.mjs [--write]')
const read = path => readFileSync(path, 'utf8')
const load = path => JSON.parse(read('src/' + path + '.json'))
const photos = load('specimen-photos/catalog')
const inputs = load('specimen-photos/sources')
const room = load('room/notes')
const witness = load('witness/rights')
const evidence = load('evidence/index')
const field = read('src/field/credits.txt').trim().split(/\r?\n\r?\n/)
const english = read('src/i18n/credits.en.txt')
const cc = 'https://creativecommons.org/'
const nasa = 'https://www.nasa.gov/nasa-brand-center/images-and-media/'
const dataset = 'https://github.com/Bowserinator/Periodic-Table-JSON/tree/a4859536499c2cb7ddf2666d8273e4ec98084d0a'
const thermal = 'src/data/thermal.json'
const index = 'docs/media-manifest.json'
const notices = 'public/licenses.txt'

// Previously excluded non-commercial encodings. Match renamed duplicates too.
const excluded = new Set([
  'ea17119ff74f1725f5e5af326ce51e5094d2de9d5f4aecec7a6758c7861a7cdf',
  'ada2f2a9fe97055888cc7ff2b84620612f016413fc96d256468726ed4f9a9d86',
  'ea5518a634d2d410321ec3b25f2655482bf278dfbcdac8cba3e3d0b0d23b3590',
  '398a3cba851487733dd4e87c9628a6bd30a33ac878a10ba13099b3887e5f0189',
  '7991d447261879a470fe64343fa98c921bf9b57aeb7c36f7e9af60dd0df7f471',
  'b1e8bebd86f9722a8ad04b8615c1d29ee827b4d0027dd5d200790906df0a65ba',
  'decf01ee00b055852b4b48ab25ea040541e071059270c330e02fd8b1447cba38',
  'afc3da1047b3d62e7da5f5cc62d5255c3ab7b7dac5b3f10a1a16a9569963fd64',
  'd995dacd14ba134e07926b86861b9281d5bfedd3ea0072a7499dc72b688ad42e',
  '6de6356a5dba07e4d9ab1ad823715458537f793f5c7efa82bf06ed1054383e0c',
  '9be3a333e02cde296127eee617f5713c0270fd9741194ff875586678ed49c1b1',
])

function terms(code, source) {
  if (code === '公有领域' || code === 'PD') return { license: 'Public domain', terms: source }
  if (code === 'NASA') return { license: 'NASA media guidelines', terms: nasa }
  if (['CC0', 'CC0 1.0'].includes(code)) return { license: 'CC0 1.0', terms: cc + 'publicdomain/zero/1.0/' }
  const id = code.replace(/^CC /, '').replaceAll(' ', '/').toLowerCase()
  assert.match(id, /^by(-sa)?\/(2\.0|2\.5|3\.0|4\.0)(\/(at|de))?$/, 'Unapproved terms: ' + code)
  const [family, version, port] = id.split('/')
  const license = ['CC', family.toUpperCase(), version, port].filter(Boolean).join(' ')
  return { license, terms: cc + 'licenses/' + id + '/' }
}

function interval(values) {
  assert(values?.length > 0 && values.length % 2 === 0, 'Expected start/end pairs')
  assert(values.every((v, i) => v >= 0 && (!i || v > values[i - 1])), 'Invalid source interval')
  return values.map(t => Number(t.toFixed(6)))
}

function titleFrom(url) {
  const slug = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).at(-1))
  const lectures = {
    'reaktionen-zwischen-metallen-und-metallsalzloesungen': 'Reaktionen zwischen Metallen und Metallsalzlösungen',
    'reaktion-mit-wasser-lithium-natrium-und-kalium': 'Reaktion mit Wasser — Lithium, Natrium und Kalium',
    'erdalkalimetallversuche-calcium-und-magnesium': 'Erdalkalimetallversuche — Calcium und Magnesium',
  }
  return lectures[slug] || slug.replace(/^File:/, '').replaceAll('_', ' ')
}

function recording(source, isSound) {
  const { title, artist, url, lic, video, sound, note } = source
  return {
    kind: isSound ? 'audio-excerpt' : 'film-excerpt',
    title: title || titleFrom(url), artist, source: url, ...terms(lic, url),
    seconds: interval(isSound ? sound : video),
    changes: isSound ? 'Excerpt mixed and encoded as MP3.' : 'Excerpt resized or cropped, muted and encoded as MP4.',
    note,
  }
}

function describe(path, sha256) {
  const [, dir, file] = path.split('/')
  const ext = extname(file)
  const stem = file.slice(0, -ext.length)
  const z = Number(stem)
  if (path === thermal) return {
    kind: 'physical-data', title: 'Periodic Table JSON', artist: 'Bowserinator & contributors',
    source: dataset, ...terms('by-sa/3.0'),
    changes: 'Extracted 118 triples, converted K to °C, omitted uncertain entries, used diamond density from NIST SCD Z00220 (https://srdata.nist.gov/CeramicDataPortal/Scd/Z00220).',
  }
  if (path === 'src/data/elements-glyphs.woff2') return {
    kind: 'font', title: 'Noto Sans CJK SC Regular 2.004', artist: '© 2014–2021 Adobe',
    source: 'https://github.com/notofonts/noto-cjk/tree/main/Sans/OTF/SimplifiedChinese',
    license: 'SIL OFL 1.1', terms: 'https://openfontlicense.org/open-font-license-official-text/',
    changes: '15-glyph WOFF2 subset renamed Element Glyphs. See elements-font-OFL.txt.',
  }
  if (path === 'src/lighting/measuring.hdr') return {
    kind: 'lighting', title: 'Vintage Measuring Lab', artist: 'Oliksiy Yakovlyev',
    source: 'https://polyhaven.com/a/vintage_measuring_lab', ...terms('CC0'),
    changes: 'HDR environment map used for lighting.',
  }
  if (dir === 'specimen-photos' && ext === '.webp') {
    const row = photos.find(row => row.z === z)
    assert.equal(inputs.find(row => row.z === z)?.webpSha256, sha256, 'Check WebP provenance: ' + path)
    const info = terms(row.license, row.url)
    if (/^(Jurii|Images of Elements|Chemical Elements)/.test(row.credit))
      assert.equal(row.attributionUrl, 'https://images-of-elements.com/' + row.reference.split('/').pop() + '.php')
    if (info.license.startsWith('CC')) assert(row.licenseUrl.startsWith(info.terms.slice(0, -1)), path)
    return {
      kind: 'reference-photo', title: row.original, subject: row.title, category: row.kind,
      artist: row.fullCredit || row.credit, attributionUrl: row.attributionUrl,
      source: row.url, ...info, changes: 'Original or Commons thumbnail encoded as WebP, composition preserved.',
    }
  }
  if (dir === 'takes131' && ext === '.jpg') {
    const bi = /^bi-(001|002|101)$/.test(stem)
    assert(bi || stem === 'precipitate', path)
    const source = 'https://commons.wikimedia.org/wiki/File:' + (bi
      ? 'Cristalizaci%C3%B3n_de_bismuto.' + stem.slice(3) + '_-_Santiago.jpg'
      : 'Orangenes_Antimonsulfid_(Sb2S3)_f%C3%A4llt_beim_Ans%C3%A4uern_der_Arsengruppe_aus.jpg')
    return {
      kind: 'experiment-photo', title: titleFrom(source), artist: bi ? 'Fernando Losada Rodríguez' : 'Johannes Schneider',
      source, ...terms('by-sa/4.0'), changes: bi ? 'Commons thumbnail.' : 'JPEG as supplied.',
    }
  }
  if (dir === 'takes131' && ext === '.mp4') {
    const t = takes.find(t => t.id === stem)
    const info = terms(t.licence || 'CC BY-SA 4.0')
    assert.equal(info.terms, t.terms || takeTerms)
    return {
      kind: 'study-film', title: titleFrom(t.url), view: t.title[1], artist: t.artist,
      source: t.url, ...info, seconds: interval([t.start / t.fps, (t.start + t.count) / t.fps]),
      changes: 'Trimmed and encoded as MP4. ' + t.filter + (t.gain == null ? ', silent.' : ', audio gain ' + t.gain + ' dB.'),
      note: t.note[1],
    }
  }
  if (dir === 'trials' && /^\d+-real\.mp4$/.test(file)) {
    const { z, first, crop } = movies.find(x => x.z + '-real' === stem)
    return {
      ...recording(witness[z], false), kind: 'comparison-film', seconds: undefined,
      changes: 'From src/witness/' + z + '.mp4, frames ' + first + '–' + (first + 71) + ', crop ' + crop + ', resized and muted.',
    }
  }
  if (dir === 'witness' && /^\d+\.mp4$|^mic(\d+|contact)\.mp3$/.test(file)) {
    const key = ({ mic58: 'flint', mic74: 'switch' })[stem] || stem.replace(/^mic/, '')
    return recording(witness[key], ext === '.mp3')
  }
  if (dir === 'evidence' && /^\d+\.mp4$|^take\d+\.mp3$/.test(file)) {
    const entry = evidence[stem.replace(/^take/, '')]
    assert(entry?.embedded, 'External reference cannot ship: ' + path)
    return recording(entry, ext === '.mp3')
  }
  if (dir === 'room' && /^source\w+\.mp3$/.test(file)) return recording(room[stem.slice(6)], true)
  if (dir === 'field' && ext === '.mp3') {
    const [header, credit, source] = field.find(s => s.startsWith(file + ' · ')).split(/\r?\n/)
    const [title, artist, code, archive] = credit.split(' · ')
    assert(english.includes(file + ' · ') && english.includes(credit) && english.includes(source), path)
    return {
      kind: 'field-recording', title, artist, archive, source, ...terms(code, source),
      seconds: interval(header.split(' · ')[2].replace(' s', '').split('–').map(Number)),
      changes: 'Excerpt downmixed to mono, level adjusted and encoded as MP3.',
    }
  }
  if (dir === 'foley' && /^(arc|debris|drive|rotor|sear|sparks)\.mp3$/.test(file)) return {
    kind: 'synthetic-effect', artist: 'Element Museum', source: 'OpenAI Sound',
    license: 'Project material', changes: 'Generated sound effect, edited for simulation.',
  }
  const generated = (ext === '.webp' && (
    (['thumbs', 'scenes'].includes(dir) && Number.isInteger(z) && z >= 1 && z <= (dir === 'scenes' ? 119 : 118)) ||
    (dir === 'macro-posters' && [12, 19, 47, 50, 51, 82, 83, 119].includes(z)) ||
    (dir === 'trials' && samples.some(s => s.z === z))
  )) || (dir === 'trials' && movies.some(m => file === m.z + '-model.mp4'))
  assert(generated, 'No asset review for ' + path)
  return { kind: 'render', artist: 'Element Museum', source: 'Museum WebGL renderer', license: 'Project material' }
}

function inventory(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = dir + '/' + entry.name
    if (entry.isDirectory()) return inventory(path)
    assert(entry.isFile(), 'Unexpected link or device: ' + path)
    if (path !== thermal && /\.(js|mjs|ts|glsl|css|json|txt|md)$/.test(path)) return []
    return [path]
  })
}

const files = inventory('src').sort().map(path => {
  const data = readFileSync(path)
  const sha256 = createHash('sha256').update(data).digest('hex')
  assert(!excluded.has(sha256), 'Known excluded asset: ' + path)
  const info = describe(path, sha256)
  assert(info.artist?.trim() && info.license && data.length, 'Missing information: ' + path)
  if (info.license !== 'Project material') {
    assert.match(info.source, /^https?:\/\//, path)
    assert.match(info.terms, /^https?:\/\//, path)
  }
  return { path, bytes: data.length, sha256, ...info }
})
assert.equal(files.filter(x => x.kind === 'reference-photo').length, 118)
assert.equal(files.filter(x => x.kind === 'study-film').length, takes.length)
assert.equal(files.filter(x => x.kind === 'film-excerpt' && x.path.startsWith('src/evidence/')).length,
  Object.values(evidence).filter(x => x.embedded).length)
const summary = {}
for (const { kind } of files) summary[kind] = (summary[kind] || 0) + 1
const output = JSON.stringify({ schema: 1, summary, files }, null, 2) + '\n'
const heading = 'Element Museum | Third-party media and data'
const credits = [
  read(notices).split(heading)[0].trimEnd(), heading,
  'The code licence does not cover third-party media or data. Credit the authors and retain the respective terms and the changes stated below. ShareAlike adaptations keep the listed licence. Source times are in seconds.',
  'NASA and JPL material is included for education. No endorsement is implied. Courtesy NASA/JPL-Caltech. See https://www.jpl.nasa.gov/jpl-image-use-policy/ and https://www.nasa.gov/nasa-brand-center/images-and-media/',
  '合辑中的媒体与物性数据按各自条款署名和使用。相同方式共享的改编片段沿用标示的许可。音效含环境录音及合成拟音，非全部同期原声。时间以秒计。',
]
for (const f of files) {
  if (f.license === 'Project material') continue
  credits.push([
    [f.path, f.title, f.artist, f.archive].filter(Boolean).join(' · '),
    [f.source, f.attributionUrl].filter(Boolean).join('\n'),
    f.license + (f.terms === f.source ? '' : '  ' + f.terms),
    (f.seconds ? f.seconds.map((v, i) => (i % 2 ? '–' : i ? ', ' : '') + v).join('') + ' s. ' : '') + f.changes,
  ].join('\n'))
}
const attribution = credits.join('\n\n') + '\n'
for (const [path, expected] of [[index, output], [notices, attribution]]) {
  if (write) writeFileSync(path, expected)
  assert(read(path) === expected, 'Stale ' + path + '. Review changes before running with --write.')
}
console.log('Checked', files.length, 'source media and data files.', summary)
