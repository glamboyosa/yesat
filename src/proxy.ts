import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from 'next/server'
import {
  hidePlan,
  SOURCE_COOKIE,
  SOURCE_MAX_AGE,
  sourceFrom,
} from '@/lib/source'
import { errorLabel, UserError } from '@/server/errors'
import { enforceRateLimit } from '@/server/rate-limit'
import { alertFounder } from '@/server/source-alert'
import { countSource } from '@/server/sources'
import { hashAddress } from '@/server/tokens'

const HOUR = 60 * 60

// Apps that preview a link fetch it without cookies, so each would look like
// a new visitor.
const NOT_A_PERSON =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|embedly|headless|curl|wget|python|node-fetch|axios|go-http/i

const recordVisit = async (request: NextRequest, source: string) => {
  const { headers, nextUrl } = request

  const network = hashAddress(
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown',
  )

  const referrer = headers.get('referer')
  const country = headers.get('x-vercel-ip-country')
  await enforceRateLimit(`visit-net:${network}`, 60, HOUR)
  await countSource(source, 'visit')
  // Capped so a script can't flood the inbox.
  await enforceRateLimit(`visit-alert-net:${network}`, 5, HOUR)
  await enforceRateLimit('visit-alert-all', 50, HOUR)
  await alertFounder(`Yes At visit from ${source}`, [
    `Someone opened a link tagged ${source}.`,
    `Page: ${hidePlan(nextUrl.pathname)}`,
    ...(referrer && URL.canParse(referrer)
      ? [`Came from: ${new URL(referrer).host}`]
      : []),
    ...(country ? [`Country: ${country}`] : []),
  ])
}

/** Remembers the first tagged link a browser arrives from, and counts it. */
export const proxy = (
  request: NextRequest,
  event: Pick<NextFetchEvent, 'waitUntil'>,
): NextResponse => {
  const response = NextResponse.next()
  const source = sourceFrom(request.nextUrl.searchParams)
  const userAgent = request.headers.get('user-agent') ?? ''

  if (
    !source ||
    request.method !== 'GET' ||
    request.cookies.has(SOURCE_COOKIE) ||
    !userAgent ||
    NOT_A_PERSON.test(userAgent)
  )
    return response

  response.cookies.set(SOURCE_COOKIE, source, {
    httpOnly: true,
    sameSite: 'lax',
    secure: request.nextUrl.protocol === 'https:',
    path: '/',
    maxAge: SOURCE_MAX_AGE,
  })
  event.waitUntil(
    recordVisit(request, source).catch((error: Error) => {
      if (error instanceof UserError) return
      console.error('Visit follow-up failed:', errorLabel(error))
    }),
  )

  return response
}

export const config = {
  matcher: [
    {
      source: '/((?!api/|_next/).*)',
      has: [{ type: 'query', key: 'utm_source' }],
    },
  ],
}
