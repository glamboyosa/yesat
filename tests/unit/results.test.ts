import { describe, expect, it } from 'vitest'
import { bestPrice, NONE, summarise } from '@/lib/results'

describe('summarise', () => {
  it('orders prices from high to low and counts a limit as yes to lower prices', () => {
    expect(summarise([350, 900, 600], [900, 600, 600])).toEqual([
      { amount: 900, band: 'not-everyone' },
      { amount: 600, band: 'everyone' },
      { amount: 350, band: 'everyone' },
    ])
  })

  it.each([3, 4])('never names a majority with %i answers', (size) => {
    const limits = [NONE, ...Array.from({ length: size - 1 }, () => 100)]
    expect(summarise([100], limits)[0]!.band).toBe('not-everyone')
  })

  it.each([
    [[100, 100, 100, 100, 100], 'everyone'],
    [[100, 100, 100, 100, NONE], 'most'],
    [[100, 100, 100, NONE, NONE], 'most'],
    [[100, 100, NONE, NONE, NONE], 'half-or-fewer'],
    [[NONE, NONE, NONE, NONE, NONE], 'half-or-fewer'],
    [[100, 100, 100, NONE, NONE, NONE], 'half-or-fewer'],
  ])('bands %j as %s', (limits, band) => {
    expect(summarise([100], limits)[0]!.band).toBe(band)
  })

  it('finds no best price when one person can afford none', () => {
    expect(bestPrice(summarise([200, 100], [200, 200, NONE]))).toBeNull()
  })
})
