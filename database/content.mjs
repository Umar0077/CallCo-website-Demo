import { optionalWebsite, requireWebsite } from './connection.mjs'

/**
 * @param {string} name
 * @returns {Promise<{revision: number, body: string} | undefined>}
 */
export async function readDocument(name) {
  const db = await optionalWebsite()
  if (!db) return undefined
  const [row] = await db.query('SELECT revision,body FROM documents WHERE name=?', [name])
  return row && { revision: Number(row.revision), body: String(row.body) }
}

/**
 * An atomic revision check prevents older tabs from overwriting newer content.
 * @param {string} name
 * @param {number} revision
 * @param {string} body
 */
export async function writeDocument(name, revision, body) {
  const db = await requireWebsite()
  const rows = revision === 0
    ? await db.query(
        'INSERT INTO documents(name,revision,body) VALUES (?,1,?) ON CONFLICT(name) DO NOTHING RETURNING revision',
        [name, body],
      )
    : await db.query(
        'UPDATE documents SET body=?, revision=revision+1 WHERE name=? AND revision=? RETURNING revision',
        [body, name, revision],
      )
  return rows.length === 1
}

/** @param {string} path */
export async function hasImage(path) {
  const db = await requireWebsite()
  return (await db.query('SELECT 1 FROM images WHERE path=?', [path])).length === 1
}

/**
 * @param {string} path
 * @param {Uint8Array} data
 */
export async function saveImage(path, data) {
  const db = await requireWebsite()
  await db.query('INSERT INTO images(path,data) VALUES (?,?) ON CONFLICT(path) DO NOTHING', [path, data])
}

/**
 * @param {string} path
 * @returns {Promise<Uint8Array | undefined>}
 */
export async function readImage(path) {
  const db = await optionalWebsite()
  if (!db) return undefined
  const [row] = await db.query('SELECT data FROM images WHERE path=?', [path])
  return row?.data instanceof Uint8Array ? row.data : undefined
}
