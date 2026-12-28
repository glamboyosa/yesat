type Point = { x: number; y: number }

/** How far the resting rope hangs at its lowest point, in pixels. */
export const SAG = 56

/** The resting rope's height at `x` percent of its width. */
export const ropeY = (x: number) => (SAG * 4 * x * (100 - x)) / 10_000

const slope = (a: Point, b: Point) => (b.y - a.y) / (b.x - a.x)

const round = (value: number) => Math.round(value * 100) / 100

/**
 * A smooth curve through the rope's knots, pinned at both ends. At rest it is
 * exactly the parabola in `ropeY`.
 */
export const ropePath = (knots: Point[]): string => {
  const points = [{ x: 0, y: 0 }, ...knots, { x: 100, y: 0 }]

  const inner = knots.map((knot, index) => {
    const before = points[index]!
    const after = points[index + 2]!

    return (
      (slope(before, knot) * (after.x - knot.x) +
        slope(knot, after) * (knot.x - before.x)) /
      (after.x - before.x)
    )
  })

  const slopes = [
    2 * slope(points[0]!, points[1]!) - inner[0]!,
    ...inner,
    2 * slope(points.at(-2)!, points.at(-1)!) - inner.at(-1)!,
  ]

  return knots.concat(points.at(-1)!).reduce((path, point, index) => {
    const from = points[index]!
    const third = (point.x - from.x) / 3

    return `${path}C${round(from.x + third)} ${round(from.y + slopes[index]! * third)} ${round(point.x - third)} ${round(point.y - slopes[index + 1]! * third)} ${round(point.x)} ${round(point.y)}`
  }, 'M0 0')
}
