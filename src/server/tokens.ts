import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto'

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

/** 14 characters from 32 is 70 bits, too many to guess through a rate limit. */
export const newSlug = (): string =>
  Array.from({ length: 14 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(
    '',
  )

export const newSecret = (): string => randomBytes(32).toString('base64url')

export const hash = (secret: string): string =>
  createHash('sha256').update(secret).digest('hex')

/** Addresses are guessable, so a plain hash could be reversed. */
export const hashAddress = (address: string): string => {
  const secret = process.env.HASH_SECRET

  if (!secret) throw new Error('HASH_SECRET is required')

  return createHmac('sha256', secret).update(address).digest('hex')
}
