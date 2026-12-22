import { realpathSync, writeFileSync } from 'node:fs'
import { dirname, extname } from 'node:path'
import { z } from 'zod'
import { requirePrivatePath } from '../database/connection.mjs'
import { inbox } from '../database/inbox.mjs'

const [command, argument, output, ...extra] = process.argv.slice(2)
const usage =
  'Usage: node scripts/inbox.mjs list [page] | show <id> | resume <id> <absolute-file.pdf> | delete <id> | purge'
const date = (value) => new Date(Number(value)).toISOString()

async function run() {
  const commands = ['list', 'show', 'resume', 'delete', 'purge']
  if (!commands.includes(command) || extra.length || (command !== 'resume' && output))
    throw new Error(usage)
  if (command === 'list' && argument && !/^[1-9]\d{0,5}$/.test(argument)) throw new Error(usage)
  if (command === 'purge' && argument) throw new Error(usage)
  if (!['list', 'purge'].includes(command) && !z.uuid().safeParse(argument).success) throw new Error(usage)
  if (command === 'resume') {
    if (!output || extname(output).toLowerCase() !== '.pdf') throw new Error(usage)
    requirePrivatePath(output)
    requirePrivatePath(realpathSync(dirname(output)))
  }
  const db = await inbox()
  try {
    await db.purge()
    if (command === 'purge') return console.log('Expired submissions and rate limits removed.')
    if (command === 'list') {
      const records = await db.list((Number(argument || 1) - 1) * 100)
      for (const row of records) console.log(date(row.received), row.kind, row.id)
      if (!records.length) console.log('No submissions on this page.')
      return
    }
    const id = argument.toLowerCase()
    if (command === 'show') {
      const entry = await db.show(id)
      if (entry) return console.log(JSON.stringify({ ...entry, received: date(entry.received) }, null, 2))
    }
    if (command === 'resume') {
      const bytes = await db.resume(id)
      if (bytes) {
        writeFileSync(output, bytes, { mode: 0o600, flag: 'wx' })
        return console.log(
          'Saved. Scan the untrusted PDF before opening and delete the export after review.',
        )
      }
    }
    if (command === 'delete' && (await db.remove(id)))
      return console.log('Submission and any attached PDF removed.')
    console.error('No matching record or attachment.')
    process.exitCode = 1
  } finally {
    await db.close()
  }
}

run().catch((error) => {
  console.error(
    error.message === usage
      ? usage
      : 'Operation failed. Check storage settings, permissions and output path.',
  )
  process.exitCode = 1
})
