// GitHub runners rasterise these WebGL exhibits in software. Give them time
// to compile shaders, and partition the complete local suite without retries.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const suites = ['gallery', 'atoms', 'probes', 'links']
const suite = process.argv[2]
if (!suites.includes(suite)) throw Error('Unknown browser suite')
const scripts = JSON.parse(readFileSync('package.json')).scripts['test:browser'].split(' && ')
for (const [i, command] of scripts.entries()) {
  const path = command.match(/^node ((?:scripts|tests)\/[\w-]+\.mjs)$/)?.[1]
  if (!path) throw Error('Unrecognised browser test ' + command)
  const group = i < 2 ? 0 : 1 + ((i - 2) % 3)
  if (suites[group] !== suite) continue
  console.log(suite, path)
  if (!process.argv.includes('--list')) execFileSync(process.execPath, [path], { stdio: 'inherit' })
}
