// After the normal build, verify the exact bytes visitors get in each museum.
// The separately produced landing page and promotional media are out of scope.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const read = path => readFileSync(path, 'utf8')
const index = 'docs/media-manifest.json'
const { files } = JSON.parse(read(index))
const rows = files.filter(f => f.kind !== 'physical-data')
const expected = new Map(rows.map(f => [f.sha256, f.path]))
const table = JSON.stringify(JSON.parse(read('src/data/thermal.json')))
const legal = ['licenses.txt', 'elements-font-OFL.txt']
for (const path of [index, 'public/prism.svg']) expected.set(sha(readFileSync(path)), path)

function audit(name, standalone) {
  const pending = new Map(expected)
  let tableFound = false

  function media(bytes, path) {
    const hash = sha(bytes)
    assert(expected.has(hash), 'Unreviewed or stale file in ' + path + ' (' + hash + ')')
    pending.delete(hash)
  }

  function scan(text, path) {
    tableFound ||= text.includes(table)
    // Never execute built JavaScript to inspect its embedded media.
    for (const item of text.matchAll(/data:[\w.+/-]+(?:;charset=[\w.-]+)?;base64,([A-Za-z0-9+/=]+)/g)) {
      media(Buffer.from(item[1], 'base64'), path + ' at offset ' + item.index)
    }
  }

  if (standalone) {
    const text = read(name)
    for (const file of legal) assert(text.includes(read('public/' + file)), 'Missing offline notice ' + file)
    scan(text, name)
  } else {
    for (const file of legal) {
      assert(read(join(name, file)) === read('public/' + file), 'Stale notice ' + join(name, file))
    }
    for (const file of readdirSync(name, { recursive: true, withFileTypes: true })) {
      if (file.isDirectory()) continue
      const path = join(file.parentPath, file.name)
      assert(file.isFile(), 'Unexpected link or device: ' + path)
      if (/\.(html|css|js)$/.test(file.name)) scan(read(path), path)
      else if (!legal.includes(file.name)) media(readFileSync(path), path)
    }
  }
  assert(tableFound, 'Physical data table missing or changed in ' + name)
  assert(!pending.size, name + ' missing ' + [...pending.values()].slice(0, 12).join(', '))
  console.log(name + ': ' + rows.length + ' media files, physical data, manifest and notices match.')
}

audit('dist', false)
if (existsSync('publish/museum')) audit('publish/museum', false)
audit('offline/Element-Museum.html', true)
