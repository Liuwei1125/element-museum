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

// Some landmarks have <2 seconds left. A software WebGL frame and a
// Playwright round trip can outlast the clip, turning Pause into Replay.
// Sample playback and operate the real Pause control on the playing event.
export async function playAndPauseFilm(page, video, button) {
  const sample = await video.evaluateHandle((v) => {
    const result = {}
    v.addEventListener(
      'playing',
      () => {
        result.state = [v.paused, v.muted, v.playbackRate]
        document.querySelector('[data-mx="film"]').click()
      },
      { once: true },
    )
    return result
  })
  await button.click()
  await page.waitForFunction((result) => !!result.state, sample)
  const state = await sample.evaluate((result) => result.state)
  await sample.dispose()
  return state
}
