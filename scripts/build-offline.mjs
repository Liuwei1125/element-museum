// Standalone builds never touch the deployable web directory, even on failure.
import { build } from 'vite'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { standalone } from './standalone.mjs'

const destination = resolve('offline')
await mkdir(destination, { recursive: true })
const outDir = await mkdtemp(join(destination, '.bundle-'))
try {
  await build({
    mode: 'offline',
    configLoader: 'runner',
    build: { outDir },
  })
  await standalone(outDir, join(destination, 'Element-Museum.html'))
} finally {
  await rm(outDir, { recursive: true, force: true })
}
