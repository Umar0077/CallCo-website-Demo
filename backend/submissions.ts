import 'server-only'
import { isIP } from 'node:net'
import { join } from 'node:path'
import { Worker } from 'node:worker_threads'
import { z } from 'zod'
import { getSite } from './cms'
import { setting } from './private-settings'
import { applicationPositions, applicationSchema, contactSchema, MAX_RESUME_BYTES } from '@/shared/forms'
import { inbox } from '@/database/inbox.mjs'

type Kind = 'contact' | 'apply'
const bodyLimit = MAX_RESUME_BYTES + 64 * 1024
const responseHeaders = { 'Cache-Control': 'no-store' }

function fail(status: number, error: string, fields?: Record<string, string>, delay?: number) {
  const headers = new Headers(responseHeaders)
  if (delay) headers.set('Retry-After', String(delay))
  return Response.json({ ok: false, error, fields }, { status, headers })
}

function limited(seconds: number) {
  return fail(429, 'Too many attempts. Please wait a few minutes before trying again.', undefined, seconds)
}

function sameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const fetchSite = request.headers.get('sec-fetch-site')
  if (!origin || (fetchSite && fetchSite !== 'same-origin')) return false
  if (process.env.SITE_URL) return origin === new URL(process.env.SITE_URL).origin
  const url = new URL(request.url)
  return origin === url.protocol + '//' + (request.headers.get('host') || url.host)
}

// Do not rely exclusively on Content-Length. Count bytes before parsing even on chunked requests.
async function readForm(request: Request, type: string, max: number) {
  const reader = request.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > max) {
        await reader.cancel().catch(() => {})
        return 'oversize'
      }
      chunks.push(value)
    }
    return await new Response(Buffer.concat(chunks), { headers: { 'Content-Type': type } }).formData()
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

let workers = 0
async function isResume(bytes: Buffer) {
  if (
    !/^%PDF-(1\.\d|2\.0)\s/.test(bytes.subarray(0, 12).toString('latin1')) ||
    !/%%EOF\s*$/.test(bytes.subarray(-1024).toString('latin1'))
  )
    return false
  // Parse untrusted PDFs off the request thread with a bounded heap and timeout.
  if (workers >= 3) throw new Error('PDF processing busy')
  const worker = new Worker(join(process.cwd(), 'backend/check-pdf.mjs'), {
    workerData: bytes,
    resourceLimits: { maxOldGenerationSizeMb: 96, maxYoungGenerationSizeMb: 16 },
    stdout: true,
    stderr: true,
    env: {},
    execArgv: [],
  })
  workers++
  const timeout = setTimeout(() => {
    void worker.terminate()
  }, 5000)
  try {
    return await new Promise<boolean>((resolve, reject) => {
      worker.once('message', (result) => resolve(result === true))
      worker.once('error', reject)
      worker.once('exit', () => resolve(false))
    })
  } finally {
    clearTimeout(timeout)
    await worker.terminate()
    workers--
  }
}

async function currentApplicationSchema() {
  const { jobs, interests } = await getSite()
  return applicationSchema(applicationPositions(jobs, interests))
}

// The Web3Forms access key is a public form ID used by the browser after a new contact is saved.
async function contactFormId() {
  try {
    const value = await setting('WEB3FORMS_ACCESS_KEY')
    if (!value) return undefined
    return z.guid().parse(value)
  } catch {
    // The private inbox remains available even when notifications are misconfigured.
    console.warn('[CallCo] Web3Forms configuration is unavailable.')
    return undefined
  }
}

export async function submit(kind: Kind, request: Request) {
  let stage = 'configuration'
  try {
    if (!sameOrigin(request)) return fail(403, 'Please submit the form from this website.')
    const type = request.headers.get('content-type') || ''
    if (!/^multipart\/form-data\s*;/i.test(type)) return fail(415, 'Send the form as multipart data.')
    const max = kind === 'apply' ? bodyLimit : 64 * 1024
    const tooLarge = () =>
      fail(413, kind === 'apply' ? 'Choose a PDF up to 3 MB.' : 'Please shorten your message.')
    if (Number(request.headers.get('content-length')) > max) return tooLarge()

    // Enable only behind an ingress that overwrites X-Real-IP and blocks direct access.
    const proxy = process.env.CALLCO_TRUST_PROXY === '1'
    const ip = proxy ? request.headers.get('x-real-ip') || '' : 'shared'
    if (proxy && !isIP(ip)) throw new Error('No trusted IP')
    stage = 'rate limiting'
    const db = await inbox()
    await db.purge()
    const delay = await db.throttle('client:' + ip, proxy ? 15 : 60)
    if (delay) return limited(delay)

    stage = 'validation'
    const form = await readForm(request, type, max)
    if (form === 'oversize') return tooLarge()
    if (!form || form.get('website')) return fail(400, 'Please check the form and try again.')
    const values = Object.fromEntries(form)
    if (Object.keys(values).length !== Array.from(form.keys()).length)
      return fail(400, 'Please send each field once.')
    const { requestId, consent, website, ...details } = values
    const id = z.uuid().safeParse(requestId)
    if (!id.success) return fail(400, 'Missing request identifier. Reload the page and try again.')
    const schema = kind === 'contact' ? contactSchema : await currentApplicationSchema()
    const parsed = schema.safeParse({ ...details, consent: consent === 'true' })
    if (!parsed.success) {
      const fields: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string' && !fields[key]) fields[key] = issue.message
      }
      return fail(422, 'Check the highlighted fields and try again.', fields)
    }

    const data = parsed.data
    const retry = await db.throttle('email:' + data.email.toLowerCase(), 6)
    if (retry) return limited(retry)
    let resume: Buffer | null = null
    if ('resume' in data) {
      stage = 'file processing'
      resume = Buffer.from(await data.resume.arrayBuffer())
      if (!(await isResume(resume))) {
        const error = 'Choose a valid, unprotected PDF without scripts or attachments.'
        return fail(422, error, { resume: error })
      }
    }

    stage = 'database write'
    // Save only the validated fields and binary bytes. Discard original filenames and transport metadata.
    const saved = await db.save(id.data.toLowerCase(), kind, { ...data, resume: undefined }, resume)
    if (!saved) return fail(409, 'This submission has changed. Start a new submission to send the changes.')
    const web3formsAccessKey = kind === 'contact' && saved.created ? await contactFormId() : undefined
    return Response.json({ ok: true, web3formsAccessKey }, { headers: responseHeaders })
  } catch {
    console.error('[CallCo]', kind, 'submission failed during', stage)
    return fail(503, 'We couldn’t confirm receipt. Please try again shortly or contact us directly.')
  }
}
