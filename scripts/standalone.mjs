// Stream the bundled module. Avoid making several UTF-16 copies of all the
// inlined movies, and only publish the HTML once the last byte is on disk.
import { createReadStream } from 'node:fs'
import { open, readFile, rename, unlink, readdir } from 'node:fs/promises'
import { join } from 'node:path'

export async function standalone(dir, target) {
  const text = (file) => readFile(join(dir, file), 'utf8')
  const html = await text('index.html')
  const moduleMatch = html.match(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/)
  const styleMatch = html.match(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/)
  if (!moduleMatch || !styleMatch) throw Error('Unexpected Vite output')
  const css = await text(styleMatch[1])
  const logo = 'data:image/svg+xml;base64,' + (await readFile(join(dir, 'prism.svg'))).toString('base64')
  const licenses = (await text('licenses.txt')) + '\n' + (await text('elements-font-OFL.txt'))
  const parts = html
    .replace(styleMatch[0], () => '<style>' + css + '</style>')
    .replaceAll('./prism.svg', logo)
    .replace(
      '</body>',
      () =>
        '<script type="text/plain" id="licenses">' +
        licenses.replace(/<\/script/gi, '<\\/script') +
        '</script>\n</body>',
    )
    .split(moduleMatch[0])
  if (parts.length !== 2) throw Error('Expected one bundled module')
  const assets = await readdir(join(dir, 'assets'))
  if (
    assets.length !== 2 ||
    !assets.every((file) => [moduleMatch[1], styleMatch[1]].includes('assets/' + file))
  ) {
    throw Error('Unexpected external resources in offline build: ' + assets.join(', '))
  }
  const temp = target + '.' + process.pid + '.tmp'
  const handle = await open(temp, 'wx')
  try {
    try {
      await handle.writeFile(parts[0] + '<script type="module">')
      let tail = ''
      const emit = (chunk) => handle.writeFile(chunk.replace(/<\/script/gi, '<\\/script'))
      for await (const chunk of createReadStream(join(dir, moduleMatch[1]), { encoding: 'utf8' })) {
        const source = tail + chunk
        // A tag can straddle adjacent UTF-8 chunks.
        const last = source.lastIndexOf('<')
        const split = last >= 0 && source.length - last < 8 ? last : source.length
        await emit(source.slice(0, split))
        tail = source.slice(split)
      }
      await emit(tail)
      await handle.writeFile('</script>' + parts[1])
      await handle.sync()
      console.log('Offline exhibit', (await handle.stat()).size, 'bytes')
    } finally {
      await handle.close()
    }
    await rename(temp, target)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw error
  }
}
