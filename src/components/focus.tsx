'use client'

import { useEffect, useRef } from 'react'

/** A stable ref, so it runs once when the element appears. */
export const focusOnMount = (element: HTMLElement | null) => element?.focus()

export const focusHeading = (options?: FocusOptions) => {
  const heading = document.querySelector('h1')

  if (!heading) return
  heading.tabIndex = -1
  heading.focus(options)
}

/**
 * Moves focus to the page's heading each time `view` changes, because the
 * control that had focus went away with the old view. Skips the first render.
 */
export const useHeadingFocus = (view: string) => {
  const last = useRef(view)
  useEffect(() => {
    if (last.current === view) return
    last.current = view
    focusHeading()
  }, [view])
}

/** Announces a plan's progress, and stays mounted when its results replace it. */
export const PlanStatus = ({ text, view }: { text: string; view: string }) => {
  useHeadingFocus(view)

  return (
    <p role="status" className="sr-only">
      {text}
    </p>
  )
}
