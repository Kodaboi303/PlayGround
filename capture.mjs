import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
if (!url || !output) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.')
try {
  const parsed = new URL(url)
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('CAPTURE_URL must use HTTP or HTTPS.')
} catch (error) {
  console.error(`Invalid CAPTURE_URL: ${error.message}`)
  process.exit(1)
}

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
let chromium
try {
  ;({ chromium } = require('playwright'))
} catch (error) {
  console.error(`Browser automation is unavailable: ${error.message}`)
  process.exit(75)
}
let config
try {
  const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json')
  config = JSON.parse(readFileSync(configPath, 'utf8'))
  if (process.platform === 'linux') process.env.DISPLAY ||= `:${readFileSync(join(runtime, 'display'), 'utf8').trim()}`
} catch (error) {
  console.error(`Browser configuration is unavailable: ${error.message}`)
  process.exit(75)
}

let browser
let code = 0
try {
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: name === 'mobile', hasTouch: name === 'mobile' })
    page.setDefaultTimeout(20000)
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    if (!response) throw Object.assign(new Error(`Navigation returned no response for ${url}`), { exitCode: 75 })
    if (!response.ok()) {
      const temporary = [408, 425, 429, 500, 502, 503, 504].includes(response.status())
      throw Object.assign(new Error(`Preview returned HTTP ${response.status()} at ${url}`), { exitCode: temporary ? 75 : 1 })
    }
    await page.locator('body').waitFor({ state: 'visible', timeout: 15000 })
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {})
    await page.evaluate(() => document.fonts?.ready)
    const rendered = await page.evaluate(() => {
      const body = document.body
      if (!body || body.innerText.trim().length > 0) return true
      return [...document.querySelectorAll('canvas, img, video, svg')].some(el => {
        const rect = el.getBoundingClientRect()
        return rect.width > 1 && rect.height > 1
      })
    })
    if (!rendered) throw new Error(`${name} view rendered an empty page`)
    if (pageErrors.length) throw new Error(`${name} view raised page errors: ${pageErrors.join('; ')}`)
    if (process.env.CAPTURE_READY_SELECTOR) {
      await page.locator(process.env.CAPTURE_READY_SELECTOR).waitFor({ state: 'visible', timeout: 15000 })
    }
    await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 })
    console.log(`Saved ${join(output, `final-${name}.png`)} (${width}x${height})`)
    await page.close()
  }
} catch (error) {
  console.error(error)
  code = error.exitCode || (error.name === 'TimeoutError' || error.message.includes('net::') ? 75 : 1)
} finally {
  if (browser) {
    try { await browser.close() }
    catch (error) { console.error(`Could not close capture browser: ${error.message}`); if (!code) code = 75 }
  }
}
process.exitCode = code
