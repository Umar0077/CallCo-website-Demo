import { createServer } from 'node:http'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { lstatSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { validate } from '../shared/content-schema.mjs'

const root = new URL('../', import.meta.url)
const siteFile = fileURLToPath(new URL('content/site.json', root))
const assets = new Map([
  ['/', ['content.html', 'text/html']],
  ['/content.css', ['content.css', 'text/css']],
  ['/content-ui.mjs', ['content-ui.mjs', 'text/javascript']],
  ['/content-schema.mjs', ['../shared/content-schema.mjs', 'text/javascript']],
])
const token = randomBytes(32).toString('base64url')
const auth = Buffer.from('Bearer ' + token)
const limit = 512 * 1024
const revision = (bytes) => '"' + createHash('sha256').update(bytes).digest('hex') + '"'

// Keep the revision check and replacement synchronous to serialize saves in this process.
function replaceFile(bytes) {
  const temp = siteFile + '.' + randomBytes(12).toString('hex') + '.tmp'
  try {
    writeFileSync(temp, bytes, { flag: 'wx', flush: true, mode: 0o600 })
    renameSync(temp, siteFile)
  } catch (error) {
    if (error.code !== 'EEXIST') {
      try {
        unlinkSync(temp)
      } catch {
        /* A failed write may leave no file. */
      }
    }
    throw error
  }
}

const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
  const host = '127.0.0.1:' + server.address().port
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  )
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  function reply(status, data) {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(data))
  }
  try {
    if (req.headers.host !== host || req.headersDistinct.host?.length !== 1)
      return reply(403, { message: 'Invalid host.' })
    if (req.method === 'GET' && assets.has(req.url)) {
      const [filename, mime] = assets.get(req.url)
      const asset = readFileSync(new URL(filename, import.meta.url))
      res.writeHead(200, { 'content-type': mime + '; charset=utf-8' })
      return res.end(asset)
    }
    if (req.method !== 'POST' || !['/load', '/save'].includes(req.url))
      return reply(404, { message: 'Unknown route.' })
    const provided = Buffer.from(req.headers.authorization ?? '')
    if (
      req.headers.origin !== 'http://' + host ||
      provided.length !== auth.length ||
      !timingSafeEqual(provided, auth)
    ) {
      return reply(403, { message: 'Reopen the private link from the current terminal session.' })
    }
    if (req.headers['content-type'] !== 'application/json') return reply(415, { message: 'Expected JSON.' })
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > limit) return reply(413, { message: 'Content exceeds 512 KB.' })
      chunks.push(chunk)
    }
    if (!lstatSync(siteFile).isFile()) throw new Error('Expected a regular file.')
    const original = readFileSync(siteFile)
    if (req.url === '/load') {
      const data = JSON.parse(original.toString('utf8'))
      const issue = validate(data)
      if (issue)
        return reply(422, { ...issue, message: 'Check content/site.json before editing. ' + issue.message })
      res.setHeader('ETag', revision(original))
      return reply(200, { data })
    }
    if (req.headers['if-match'] !== revision(original)) {
      return reply(409, {
        message:
          'The file changed in another session. Copy your unsaved edits, then reopen the terminal link.',
      })
    }
    let data
    try {
      data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      return reply(400, { message: 'Invalid JSON.' })
    }
    const issue = validate(data)
    if (issue) return reply(422, issue)
    for (const [index, item] of data.gallery.entries()) {
      // Only validated simple image filenames can reach this fixed directory.
      const file = new URL('public/images/' + item.src.split('/').at(-1), root)
      if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) {
        return reply(422, {
          section: 'gallery',
          field: 'src',
          index,
          message: 'Place this file in public/images before saving.',
        })
      }
    }
    const updated = Buffer.from(JSON.stringify(data, null, 2) + '\n')
    if (updated.length > limit) return reply(413, { message: 'Content exceeds 512 KB.' })
    replaceFile(updated)
    res.setHeader('ETag', revision(updated))
    reply(200, { data })
  } catch {
    reply(500, {
      message:
        'Could not access the project content. Check file permissions and JSON syntax, then try again.',
    })
  }
})
server.listen(0, '127.0.0.1', () => {
  console.log('Open this private link on this computer. Press Ctrl+C when finished.')
  console.log('http://127.0.0.1:' + server.address().port + '/#' + token)
})
