import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const offline = pathToFileURL(resolve(import.meta.dirname, '../offline/Element-Museum.html'))
export function museumUrl(hash, lang = 'en') {
  const url = new URL(process.env.MW_URL || offline)
  url.searchParams.set('lang', lang)
  url.hash = hash
  return url
}
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
export const launchMuseumBrowser = () =>
  chromium.launch({
    ...(executablePath
      ? { executablePath }
      : { channel: existsSync(chromium.executablePath()) ? 'chromium' : 'chrome' }),
    args: [
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
      '--mute-audio',
      process.platform === 'darwin' ? '--disable-crashpad-for-testing' : '--use-angle=swiftshader',
    ],
  })
