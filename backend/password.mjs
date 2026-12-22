// Shared by the authentication service and the private account provisioning CLI.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

/** @returns {Promise<Buffer>} */
function derive(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2 },
      (err, result) => err ? reject(err) : resolve(result))
  })
}

/** @param {string} password */
export async function passwordHash(password) {
  const salt = randomBytes(24).toString('hex')
  return salt + ':' + (await derive(password, salt)).toString('hex')
}

/**
 * @param {string} password
 * @param {string} digest
 */
export async function matches(password, digest) {
  const [salt, hash] = digest.split(':')
  return timingSafeEqual(await derive(password, salt), Buffer.from(hash, 'hex'))
}
