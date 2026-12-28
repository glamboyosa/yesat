import { expect, it } from 'vitest'
import { hidePlan, parseSource, sourceFrom } from '@/lib/source'

const from = (query: string) => sourceFrom(new URLSearchParams(query))

it('reads the source and campaign from a link', () => {
  expect(from('utm_source=Instagram&utm_campaign=Launch')).toBe(
    'instagram/launch',
  )
  expect(from('utm_source=x')).toBe('x')
  expect(from('utm_source=x&utm_campaign=a/b')).toBe('x')
})

it.each(['', 'utm_campaign=only', 'utm_source=a%20b', 'utm_source=%0Ax'])(
  'ignores %j',
  (query) => {
    expect(from(query)).toBeNull()
  },
)

it('ignores a cookie it could not have set', () => {
  expect(parseSource('instagram/launch')).toBe('instagram/launch')

  for (const value of [undefined, '', 'a/b/c', 'a b', 'x'.repeat(41)])
    expect(parseSource(value)).toBeNull()
})

it.each([
  ['https://yesat.test/p/abc123', 'https://yesat.test/p/plan'],
  [
    'https://yesat.test/p/abc123?utm_source=x',
    'https://yesat.test/p/plan?utm_source=x',
  ],
  ['https://yesat.test/k/abc123#secret', 'https://yesat.test/k/plan'],
  ['/p/abc123', '/p/plan'],
  ['https://yesat.test/plans', 'https://yesat.test/plans'],
])('reports %s as %s', (url, reported) => {
  expect(hidePlan(url)).toBe(reported)
})
