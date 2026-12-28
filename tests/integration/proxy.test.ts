import { AsyncLocalStorage } from 'node:async_hooks'
import { sql } from 'drizzle-orm'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '@/db'
import { sourceCounts } from '@/db/schema'
import { config, proxy } from '@/proxy'

// Next's matcher helper expects this global from its own runtime.
Object.assign(globalThis, { AsyncLocalStorage })

const BROWSER =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'

const sent = vi.fn<(body: string) => void>()

beforeEach(async () => {
  await db().execute(sql`truncate rate_limits, source_counts`)
  sent.mockClear()
  vi.stubEnv('RESEND_API_KEY', 'test')
  vi.stubEnv('ALERT_EMAIL', 'founder@example.test')
  vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
    sent(init.body)

    return new Response('{}')
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const visit = async (path: string, headers: Record<string, string> = {}) => {
  const pending: Promise<unknown>[] = []

  const request = new NextRequest(`https://yesat.test${path}`, {
    headers: { 'user-agent': BROWSER, ...headers },
  })

  const response = proxy(request, {
    waitUntil: (work) => pending.push(work),
  })

  await Promise.all(pending)

  return response.cookies.get('yesat_ref')
}

const counted = async () =>
  (await db().select().from(sourceCounts)).map((row) => [row.source, row.count])

it('remembers, counts and reports the first tagged link', async () => {
  const cookie = await visit('/p/secret-slug?utm_source=Remi', {
    referer: 'https://t.co/abc',
    'x-vercel-ip-country': 'NG',
  })

  expect(cookie).toMatchObject({ value: 'remi', httpOnly: true })
  expect(await counted()).toEqual([['remi', 1]])
  expect(sent).toHaveBeenCalledOnce()
  const email = sent.mock.calls[0]![0]
  expect(email).toContain('Page: /p/plan')
  expect(email).toContain('Came from: t.co')
  expect(email).toContain('Country: NG')
  expect(email).not.toContain('secret-slug')
})

it.each([
  ['someone who already has a source', { cookie: 'yesat_ref=fromage' }],
  ['a WhatsApp preview', { 'user-agent': 'WhatsApp/2.23.20.0' }],
  ['a Facebook preview', { 'user-agent': 'facebookexternalhit/1.1' }],
  ['a request without a browser name', { 'user-agent': '' }],
])('leaves out %s', async (_who, headers) => {
  expect(await visit('/?utm_source=remi', headers)).toBeUndefined()
  expect(await counted()).toEqual([])
  expect(sent).not.toHaveBeenCalled()
})

it('counts every visit but emails at most five an hour from one network', async () => {
  for (let i = 0; i < 7; i++) await visit('/?utm_source=remi')
  expect(await counted()).toEqual([['remi', 7]])
  expect(sent).toHaveBeenCalledTimes(5)
})

it('counts without emailing until alerts are set up', async () => {
  vi.stubEnv('RESEND_API_KEY', '')
  await visit('/?utm_source=remi', { referer: 'not a url' })
  expect(await counted()).toEqual([['remi', 1]])
  expect(sent).not.toHaveBeenCalled()
})

it('runs only on pages opened from a tagged link', async () => {
  const { unstable_doesMiddlewareMatch } =
    await import('next/experimental/testing/server')

  const runs = (url: string) => unstable_doesMiddlewareMatch({ config, url })
  expect(runs('/?utm_source=x')).toBe(true)
  expect(runs('/p/abc?utm_source=x')).toBe(true)
  expect(runs('/')).toBe(false)
  expect(runs('/_next/static/a.js?utm_source=x')).toBe(false)
})
