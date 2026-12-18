import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:3082/')
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('Render from a local preview.')
const check = process.argv.includes('--check')
await mkdir('.local', { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 900))
  })
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('callco-intro', 'seen')
    // This offline renderer needs a single real frame even on software GL.
    // Simulate a capable device only inside the Playwright rendering context.
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 })
    Object.defineProperty(navigator, 'deviceMemory', { value: 8 })
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, settings) {
      if (name !== 'webgl2') return get.call(this, name, settings)
      const gl = get.call(this, name, {
        ...settings,
        failIfMajorPerformanceCaveat: false,
        preserveDrawingBuffer: true,
      })
      if (!gl) return null
      const param = gl.getParameter.bind(gl)
      const renderer = gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER
      gl.getParameter = (p) => (p === renderer ? 'Offline poster render' : param(p))
      return gl
    }
  })
  await page.goto(base.href, { timeout: 90000 })
  await page.locator('.core canvas').waitFor({ timeout: 12000 })
  const png = await page.locator('.core canvas').evaluate((c) => c.toDataURL())
  const image = sharp(Buffer.from(png.split(',')[1], 'base64'))
  if ((await image.stats()).channels[3].max === 0) throw Error('Empty WebGL render')
  const file = check ? '.local/headset-check.webp' : 'public/images/core.webp'
  const info = await image.webp({ quality: 94 }).toFile(file)
  console.log(file, info.width, info.height)
} finally {
  await browser.close()
}
