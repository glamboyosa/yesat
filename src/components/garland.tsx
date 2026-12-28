'use client'

import { useCallback, useEffect, useRef, type PointerEvent } from 'react'
import { ropePath, ropeY, SAG } from '@/lib/rope'
import { cn } from '@/lib/utils'

const TAGS = [
  { text: '$1,500', at: 7, tilt: 3 },
  { text: '$1,200', at: 20, tilt: -4 },
  { text: '$900', at: 35, tilt: 2 },
  { text: '$600', at: 50, tilt: -2 },
  { text: '$450', at: 65, tilt: 4 },
  { text: 'Pull me', at: 80, tilt: -3 },
  { text: '$220', at: 93, tilt: 2 },
]

const YES = 3

const PULL_ME = 5

const POINTS = TAGS.map(({ at }) => ({ x: at, y: ropeY(at) }))

const STEP = 1 / 120

// Gravity over string length, in 1/s². A tag takes about a second to swing.
const GRAVITY = 42

const LENGTH = 110

const MAX_SPIN = 5

const MAX_STRETCH = 150

const MAX_ANGLE = 1.4

const isMotionReduced = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches

const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, value))

/** A tag's knot on the rope, as an offset from rest, and the tag's swing. */
type Tag = {
  x: number
  y: number
  speedX: number
  speedY: number
  angle: number
  spin: number
}

type Grab = {
  index: number
  pointer: number
  /** How far from the knot, and at what angle, the tag was picked up. */
  reach: number
  offset: number
  startX: number
  startY: number
  x: number
  y: number
  hasMoved: boolean
  /** Knots must stay in order along the rope. */
  limitX: number
}

const hang = (): Tag => ({
  x: 0,
  y: 0,
  speedX: 0,
  speedY: 0,
  angle: 0,
  spin: 0,
})

/** The held knot follows the pointer, stretching less the further it goes. */
const follow = (tag: Tag, grab: Grab) => {
  const distance = Math.hypot(grab.x, grab.y) || 1
  const extra = distance - grab.reach

  const stretch =
    Math.sign(extra) *
    MAX_STRETCH *
    (1 - Math.exp(-Math.abs(extra) / MAX_STRETCH))

  const ease = 1 - Math.exp(-20 * STEP)

  const moveX =
    (clamp((grab.x / distance) * stretch, grab.limitX) - tag.x) * ease

  const moveY = ((grab.y / distance) * stretch - tag.y) * ease
  tag.x += moveX
  tag.y += moveY
  tag.speedX = moveX / STEP
  tag.speedY = moveY / STEP

  // Close to the knot, the pointer's direction means nothing.
  if (distance < 24) return
  const target = clamp(Math.atan2(-grab.x, grab.y) - grab.offset, 1.2)
  const turn = (target - tag.angle) * ease
  tag.angle += turn
  tag.spin = clamp(turn / STEP, MAX_SPIN)
}

const advance = (tags: Tag[], grab: Grab | null) => {
  const pulls = tags.map((tag, index) => {
    const left = tags[index - 1]
    const right = tags[index + 1]

    // Each knot is drawn home, and towards its neighbours.
    return {
      x:
        -70 * tag.x -
        150 * (2 * tag.x - (left?.x ?? 0) - (right?.x ?? 0)) -
        9 * tag.speedX,
      y:
        -70 * tag.y -
        150 * (2 * tag.y - (left?.y ?? 0) - (right?.y ?? 0)) -
        9 * tag.speedY,
    }
  })

  for (const [index, tag] of tags.entries()) {
    if (grab?.index === index) {
      follow(tag, grab)
      continue
    }

    const pull = pulls[index]!
    tag.speedX += pull.x * STEP
    tag.speedY += pull.y * STEP
    tag.x += tag.speedX * STEP
    tag.y += tag.speedY * STEP
    tag.spin +=
      (-GRAVITY * Math.sin(tag.angle) +
        (pull.x * Math.cos(tag.angle)) / LENGTH -
        2 * tag.spin) *
      STEP
    tag.angle += tag.spin * STEP

    // A hard shake must not send a tag over the top.
    if (Math.abs(tag.angle) > MAX_ANGLE) {
      tag.angle = clamp(tag.angle, MAX_ANGLE)
      tag.spin *= -0.3
    }
  }
}

const isStill = (tag: Tag) =>
  Math.abs(tag.x) + Math.abs(tag.y) < 0.1 &&
  Math.abs(tag.speedX) + Math.abs(tag.speedY) < 1 &&
  Math.abs(tag.angle) < 0.002 &&
  Math.abs(tag.spin) < 0.01

/** Price tags on a rope. Pull one and the rope gives, then settles. */
export const Garland = () => {
  const box = useRef<HTMLDivElement>(null)
  const rope = useRef<SVGPathElement>(null)
  const elements = useRef<(HTMLDivElement | null)[]>([])
  const tags = useRef<Tag[]>(TAGS.map(hang))
  const grab = useRef<Grab | null>(null)
  const frame = useRef(0)

  const run = useCallback(() => {
    if (frame.current) return
    let last = performance.now()
    let owed = 0

    const draw = (now: number) => {
      owed += Math.min((now - last) / 1000, 0.05)
      last = now

      for (; owed >= STEP; owed -= STEP) advance(tags.current, grab.current)
      const width = box.current?.clientWidth ?? 1

      for (const [index, tag] of tags.current.entries()) {
        const element = elements.current[index]

        if (element)
          element.style.transform = `translate(${tag.x}px, ${tag.y}px) rotate(${tag.angle}rad) rotate(${TAGS[index]!.tilt}deg)`
      }

      rope.current?.setAttribute(
        'd',
        ropePath(
          POINTS.map(({ x, y }, index) => {
            const tag = tags.current[index]!

            return { x: x + (tag.x / width) * 100, y: y + tag.y }
          }),
        ),
      )
      frame.current =
        grab.current || !tags.current.every(isStill)
          ? requestAnimationFrame(draw)
          : 0
    }

    frame.current = requestAnimationFrame(draw)
  }, [])

  useEffect(() => {
    if (!isMotionReduced()) {
      for (const [index, tag] of tags.current.entries())
        tag.spin = index % 2 ? 0.8 : -1
      // A small tug shows that the line gives.
      tags.current[PULL_ME]!.speedY = 420
      run()
    }

    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [run])

  /** The pointer's position measured from where a tag's knot rests. */
  const fromKnot = (index: number, event: PointerEvent) => {
    const area = box.current!.getBoundingClientRect()
    const { x, y } = POINTS[index]!

    return {
      x: event.clientX - area.x - (x / 100) * area.width,
      y: event.clientY - area.y - y,
    }
  }

  const hold = (index: number) => (event: PointerEvent) => {
    // On a Mac, Ctrl-click opens a menu that swallows the release.
    if (grab.current || event.button !== 0 || event.ctrlKey) return
    const { x, y } = fromKnot(index, event)
    const tag = tags.current[index]!
    event.currentTarget.setPointerCapture(event.pointerId)
    grab.current = {
      index,
      pointer: event.pointerId,
      reach: Math.hypot(x - tag.x, y - tag.y),
      offset: Math.atan2(-(x - tag.x), y - tag.y) - tag.angle,
      startX: x,
      startY: y,
      x,
      y,
      hasMoved: false,
      limitX: box.current!.clientWidth * 0.05,
    }
    run()
  }

  const move = (index: number) => (event: PointerEvent) => {
    const held = grab.current

    if (held?.pointer === event.pointerId) {
      Object.assign(held, fromKnot(index, event))
      held.hasMoved ||=
        Math.hypot(held.x - held.startX, held.y - held.startY) > 5

      return
    }

    // Brushing past with a mouse nudges a tag.
    if (held || event.pointerType !== 'mouse' || isMotionReduced()) return
    const tag = tags.current[index]!
    tag.spin = clamp(tag.spin - event.movementX * 0.03, 3)
    run()
  }

  const release = (index: number) => (event: PointerEvent) => {
    const held = grab.current

    if (held?.pointer !== event.pointerId) return
    grab.current = null

    if (isMotionReduced()) {
      tags.current = TAGS.map(hang)

      return
    }

    // A tap swings the tag away from the finger.
    if (!held.hasMoved) tags.current[index]!.spin = held.startX < 0 ? -3.5 : 3.5
  }

  return (
    <div
      ref={box}
      className="relative z-1 -mx-5 h-46 select-none min-[900px]:h-52"
      aria-hidden="true"
    >
      <svg
        className="absolute inset-x-0 top-0 w-full overflow-visible"
        height={SAG}
        viewBox={`0 0 100 ${SAG}`}
        preserveAspectRatio="none"
      >
        <path
          ref={rope}
          d={ropePath(POINTS)}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {TAGS.map((tag, index) => (
        <div
          key={tag.text}
          className={cn(
            'pointer-events-none absolute w-24 -translate-x-1/2 max-[359px]:w-20 min-[900px]:w-27',
            // A phone has room for three.
            index % 2 === 0 && 'max-[899px]:hidden',
          )}
          style={{ left: `${tag.at}%`, top: ropeY(tag.at) }}
        >
          <div
            ref={(element) => {
              elements.current[index] = element
            }}
            className="origin-top will-change-transform"
            style={{ transform: `rotate(${tag.tilt}deg)` }}
          >
            <div className="mx-auto h-7 w-0.5 bg-foreground" />
            <div
              className="tag-shadow pointer-events-auto -mt-3.5 cursor-grab touch-none active:cursor-grabbing"
              onPointerDown={hold(index)}
              onPointerMove={move(index)}
              onPointerUp={release(index)}
              onPointerCancel={release(index)}
            >
              <div
                className={cn(
                  'tag-top grid h-24 place-items-end justify-center bg-card pb-4.5 puffy-tight text-[1.75rem] [--cut:16px] [--hole-top:16px] [--hole:6px] min-[900px]:h-27 min-[900px]:text-[2rem]',
                  index === YES && 'bg-yes',
                  index === PULL_ME &&
                    'bg-primary text-[1.375rem] text-primary-foreground min-[900px]:text-2xl',
                )}
              >
                {tag.text}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
