import 'server-only'
import { cookies, headers } from 'next/headers'
import { hash, hashAddress, newSecret } from './tokens'

const COOKIE = 'yesat_device'

const YEAR = 60 * 60 * 24 * 365

/** The database only ever sees the hash, so a leak can't be replayed. */
export const readDevice = async (): Promise<string | null> => {
  const secret = (await cookies()).get(COOKIE)?.value

  return secret ? hash(secret) : null
}

export const ensureDevice = async (): Promise<string> => {
  const jar = await cookies()
  const secret = jar.get(COOKIE)?.value ?? newSecret()
  jar.set(COOKIE, secret, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: YEAR,
  })

  return hash(secret)
}

export const networkKey = async (): Promise<string> => {
  const forwarded = (await headers()).get('x-forwarded-for')

  return hashAddress(forwarded?.split(',')[0]?.trim() || 'unknown')
}
