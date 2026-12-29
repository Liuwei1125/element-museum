import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { elements } from '../src/data/elements-records.ts'
import { experiments } from '../src/experiments/index.js'
import { labs, specimens } from '../site/catalog.mjs'

const text = (f) => readFileSync(f, 'utf8')
const json = (f) => JSON.parse(text(f))
const version = json('package.json').version
assert.equal(version, json('package-lock.json').version)
assert.equal(elements.length, 118)
assert.equal(new Set(elements.map((e) => e.symbol)).size, 118)
assert.equal(Object.keys(experiments).length, 119)
assert.equal(labs.length, 8)
const dossier = json('src/i18n/dossiers.en.json')
const en = json('src/i18n/experiments.en.json')
const forms = json('src/i18n/specimens.en.json')
const photos = json('src/specimen-photos/catalog.json')
for (const records of [dossier, forms, photos, json('src/data/thermal.json')]) assert.equal(records.length, 118)
assert.equal(en.length, 119)
for (const [i, e] of elements.entries()) {
  assert.equal(e.z, i + 1)
  assert(e.english && e.name && e.symbol && forms[i][0] && dossier[i].length === 4)
  assert.equal(
    e.shells.reduce((a, b) => a + b, 0),
    e.z,
  )
}
for (let i = 1; i <= 119; i++) assert(experiments[i]?.title && en[i - 1].title, 'Experiment ' + i)

function check(path) {
  assert(existsSync(path), 'Missing ' + path)
  if (statSync(path).isDirectory()) check(join(path, 'index.html'))
}
const site = 'publish/'
let count = 0
for (const locale of ['', 'zh/']) {
  const lang = locale ? 'zh' : 'en'
  const landing = text(site + locale + 'index.html')
  for (const path of ['cloud', 'protons', 'reaction/119', 'reaction/12', 'reaction/19', 'spectra/ne'])
    assert(landing.includes('lang=' + lang + '#micro/' + path + '"'))
  check(site + 'media/hydrogen-cloud.jpg')
  for (const key of ['h', 'ne', 'he', 'mix', 'li', 'na', 'k', 'ca', 'cu', 'b', 'rb', 'cs']) {
    assert(landing.includes('lang=' + lang + '#micro/spectra/' + key + '"'), key + ' missing on ' + lang)
  }
  for (const subject of [
    'helium',
    'states',
    'hydrogen',
    'balmer',
    'neon',
    'globe',
    'rubidium',
    'caesium',
    'lithium',
    'sodium',
    'potassium',
    'boron',
    'calcium',
    'copper',
  ]) {
    const path = 'press/linked152/' + lang + '/' + subject + '.jpg'
    check(path)
    if (['helium', 'lithium', 'boron'].includes(subject)) {
      const rel = 'media/linked152-' + lang + '-' + subject + '.jpg'
      assert(landing.includes(rel))
      assert(readFileSync(site + rel).equals(readFileSync(path)))
    }
  }
  check('press/linked152/' + lang + '/tour.mp4')
  for (const id of [7, 14, 31]) assert(landing.includes('lang=' + lang + '#micro/reaction/' + id + '"'))
  for (const name of [
    'ice',
    'nuclei',
    'rings',
    'water',
    'rose',
    'supercooled',
    'silicon',
    'tetrahedron',
    'vibration',
    'retreat',
    'gallium',
    'pairs',
    'trail',
    'metal',
  ]) {
    const path = 'press/linked153/' + lang + '/' + name + '.jpg'
    check(path)
    if (['ice', 'silicon', 'gallium'].includes(name)) {
      const rel = 'media/linked153-' + lang + '-' + name + '.jpg'
      assert(landing.includes(rel))
      assert(readFileSync(site + rel).equals(readFileSync(path)))
    }
  }
  check('press/linked153/' + lang + '/tour.mp4')
  for (const id of [35, 46]) assert(landing.includes('lang=' + lang + '#micro/reaction/' + id + '"'))
  for (const name of [
    'bromine',
    'gate',
    'trace',
    'origins',
    'reverse',
    'uniform',
    'exchange',
    'palladium',
    'adsorption',
    'absorption',
    'octahedron',
    'hops',
    'release',
    'desorption',
  ]) {
    const path = 'press/linked154/' + lang + '/' + name + '.jpg'
    check(path)
    if (['bromine', 'octahedron'].includes(name)) {
      const rel = 'media/linked154-' + lang + '-' + name + '.jpg'
      assert(landing.includes(rel))
      assert(readFileSync(site + rel).equals(readFileSync(path)))
    }
  }
  check('press/linked154/' + lang + '/tour.mp4')
  for (const id of [49, 34, 73]) assert(landing.includes('lang=' + lang + '#micro/reaction/' + id + '"'))
  for (const name of [
    'random',
    'film',
    'drift',
    'scattering',
    'reverse',
    'selenium',
    'hole',
    'pair',
    'unbiased',
    'recombination',
    'plates',
    'hold',
    'discharge',
    'lead',
  ]) {
    const path = 'press/linked155/' + lang + '/' + name + '.jpg'
    check(path)
    if (['drift', 'selenium', 'discharge'].includes(name)) {
      const rel = 'media/linked155-' + lang + '-' + name + '.jpg'
      assert(landing.includes(rel))
      assert(readFileSync(site + rel).equals(readFileSync(path)))
    }
  }
  check('press/linked155/' + lang + '/tour.mp4')
  for (const id of [52, 75]) assert(landing.includes('lang=' + lang + '#micro/reaction/' + id + '"'))
  for (const name of [
    'generator',
    'equal',
    'balance',
    'short',
    'electron',
    'hole',
    'zero',
    'reverse',
    'thermocouple',
    'heating',
    'profile',
    'wire',
    'invert',
    'same',
  ]) {
    const path = 'press/linked156/' + lang + '/' + name + '.jpg'
    check(path)
    if (['generator', 'thermocouple'].includes(name)) {
      const rel = 'media/linked156-' + lang + '-' + name + '.jpg'
      assert(landing.includes(rel))
      assert(readFileSync(site + rel).equals(readFileSync(path)))
    }
  }
  check('press/linked156/' + lang + '/tour.mp4')
  for (const id of [60, 13]) assert(landing.includes('lang=' + lang + '#micro/reaction/' + id + '"'))
  for (const name of [
    'brake',
    'release',
    'approach',
    'retreat',
    'electron',
    'lift',
    'slit',
    'static',
    'jump',
    'radial',
    'attract',
    'carrier',
    'apex',
    'gap',
  ]) {
    const path = 'press/linked157/' + lang + '/' + name + '.jpg'
    check(path)
    if (['brake', 'jump'].includes(name)) {
      const rel = 'media/linked157-' + lang + '-' + name + '.jpg'
      assert(landing.includes(rel))
      assert(readFileSync(site + rel).equals(readFileSync(path)))
    }
  }
  check('press/linked157/' + lang + '/tour.mp4')
  for (const z of [1, 26, 39, 44, 48, 53, 79])
    assert(landing.includes('lang=' + lang + '#micro/reaction/' + z + '"'))
  for (const name of [
    'hydrogen',
    'water',
    'steel',
    'iron-surface',
    'pinning',
    'vortices',
    'waves',
    'ruthenium',
    'dots',
    'spectra',
    'iodine',
    'pair',
    'gold',
    'dipoles',
  ]) {
    const p = 'press/linked151/' + lang + '/' + name + '.jpg'
    check(p)
    if (['hydrogen', 'pinning', 'dots'].includes(name)) {
      const rel = 'media/linked151-' + lang + '-' + name + '.jpg'
      assert(landing.includes(rel))
      assert(readFileSync(p).equals(readFileSync(site + rel)))
    }
  }
  check('press/linked151/' + lang + '/tour.mp4')
  const plates = readdirSync('press/atomic/' + lang).filter((x) => x.endsWith('.jpg'))
  assert.equal(plates.length, 8)
  for (const subject of [
    'magnesium',
    'potassium',
    'golden-rain',
    'antimony',
    'bismuth',
    'magnesium-charge',
    'potassium-contact',
    'potassium-crown',
    'bismuth-film',
  ])
    check('press/linked/' + lang + '/' + subject + '.jpg')
  for (const [sym] of specimens) check(site + 'media/' + sym.toLowerCase() + '.webp')
  for (const tag of ['og:title', 'og:description', 'og:image', 'twitter:card', 'hreflang'])
    assert(landing.includes(tag))
  assert(!landing.includes('autoplay'))
  assert.equal(landing.split('data-match=').length - 1, 118)
  for (const [path, target] of [
    ...elements.map((e) => ['element/' + e.english.toLowerCase(), e.symbol]),
    ...labs.map((l) => ['experiment/' + l[6], 'lab/' + l[0]]),
  ]) {
    const route = locale + path + '/'
    assert(landing.includes(route + '"'), route)
    const content = text(site + route + 'index.html')
    assert(content.includes('lang=' + lang + '#' + target + '"'), route)
    const image = content.match(/property="og:image" content="[^"]*?\/(media\/[^"]+)"/)[1]
    check(site + image)
    count++
  }
  const suffix = lang === 'zh' ? '-zh' : ''
  for (const ext of ['jpg', 'mp4', 'en.vtt', 'zh-CN.vtt']) {
    const video = site + 'film' + suffix + '.' + ext
    assert(readFileSync(video).equals(readFileSync('press/video/' + locale + 'element-museum.' + ext)))
    check('press/video/' + locale + 'portrait.' + ext)
  }
}
for (const file of [
  'README.md',
  'README.zh-CN.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'OPEN_SOURCE.md',
  'press/atomic/README.md',
  'press/linked/README.md',
  'press/linked151/README.md',
  'press/linked152/README.md',
  'press/linked153/README.md',
  'press/linked157/README.md',
  'docs/atomic-world/linked157.md',
  'docs/atomic-world/evidence157.md',
  'press/linked156/README.md',
  'docs/atomic-world/linked156.md',
  'press/linked155/README.md',
  'docs/atomic-world/linked155.md',
  'docs/atomic-world/conduction155.md',
  'docs/atomic-world/capacitor155.md',
  'docs/atomic-world/selenium155.md',
  'press/linked154/README.md',
  'docs/atomic-world/linked154.md',
  ...readdirSync('docs/atomic-world')
    .filter((x) => x.endsWith('.md'))
    .map((x) => 'docs/atomic-world/' + x),
  ...readdirSync('docs')
    .filter((x) => x.endsWith('.md'))
    .map((x) => 'docs/' + x),
]) {
  for (const [, a, b] of text(file).matchAll(/\]\(([^)\s]+)\)|(?:src|href|srcset)="([^"]+)"/g)) {
    const link = a || b
    const local = link.split('#')[0]
    if (local.startsWith('https://liuwei1125.github.io/element-museum/'))
      check(site + local.split('/element-museum/')[1].split('?')[0])
    else if (local && !local.includes(':'))
      assert(existsSync(join(dirname(file), local)), file + ' links to ' + local)
  }
}
const files = readdirSync('dist/assets').filter((s) => s.endsWith('.js'))
const jsBytes = files.reduce((a, f) => a + gzipSync(readFileSync('dist/assets/' + f)).length, 0)
assert(jsBytes < 3500000, 'All compressed JS over budget ' + jsBytes)
assert(statSync('offline/Element-Museum.html').size < 80000000)
if (existsSync('.git')) {
  const names = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)
  for (const file of names) {
    assert(
      !/(^|\/)(\.env[.\w-]*|\.research|node_modules|\.work|dist|offline|release|publish)(\/|$)|\.zip$/i.test(
        file,
      ),
      file,
    )
    assert(statSync(file).isFile() && statSync(file).size < 30000000, file)
    if (!/\.(mp[34]|webp|hdr|jpg|woff2|png)$/.test(file))
      assert(
        !/(?:\/Users\/[^\s/]+\/|\/var\/folders\/|gh[pousr]_[\w]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/.test(
          text(file),
        ),
        file,
      )
  }
}
console.log('118 records, 119 demonstrations, ' + count + ' share links. JS gzip ' + jsBytes + ' B.')
