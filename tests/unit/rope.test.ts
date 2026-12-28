import { expect, test } from 'vitest'
import { ropePath, ropeY } from '@/lib/rope'

test('the resting rope follows its parabola between knots', () => {
  const path = ropePath([20, 35, 80].map((x) => ({ x, y: ropeY(x) })))
  const curves = path.split('C').slice(1)
  let from = [0, 0]

  for (const curve of curves) {
    const [x1, y1, x2, y2, x, y] = curve.split(' ').map(Number)

    const middle = (a: number, b: number, c: number, d: number) =>
      (a + 3 * b + 3 * c + d) / 8

    expect(middle(from[1]!, y1!, y2!, y!)).toBeCloseTo(
      ropeY(middle(from[0]!, x1!, x2!, x!)),
      1,
    )
    from = [x!, y!]
  }

  expect(from).toEqual([100, 0])
})
