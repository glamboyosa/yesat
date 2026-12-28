import { expect, it } from 'vitest'
import { formatMoney, toWholeDigits } from '@/lib/money'

it.each([
  ['600.50', '600'],
  ['600,5', '600'],
  ['1,200', '1200'],
  ['1.200', '1200'],
  ['1,200.50', '1200'],
  ['$1 200 000', '1200000'],
  ['1000000000', '1000000000'],
  ['', ''],
])('reads %s as %s', (typed, whole) => {
  expect(toWholeDigits(typed)).toBe(whole)
})

it('tells dollars apart', () => {
  expect(formatMoney(900, 'USD')).toBe('$900')
  expect(formatMoney(900, 'CAD')).toBe('CA$900')
  expect(formatMoney(900, 'AUD')).toBe('A$900')
  expect(formatMoney(1200000, 'NGN')).toBe('₦1,200,000')
})
