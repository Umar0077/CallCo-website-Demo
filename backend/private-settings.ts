import 'server-only'
import { lstat, readFile, realpath } from 'node:fs/promises'
import { requirePrivatePath } from '@/database/connection.mjs'

export async function setting(name: string) {
  const value = process.env[name]?.trim()
  if (value) return value
  const file = process.env[name + '_FILE']
  if (!file) return ''
  requirePrivatePath(file)
  requirePrivatePath(await realpath(file))
  const stat = await lstat(file)
  if (!stat.isFile() || stat.size > 4096 || (process.platform !== 'win32' && (stat.mode & 0o077)))
    throw new Error('Invalid private configuration file.')
  return (await readFile(file, 'utf8')).trim()
}
