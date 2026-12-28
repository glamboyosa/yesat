'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { focusHeading } from './focus'

export type InstallEvent = Event & { prompt: () => Promise<void> }

let waiting: InstallEvent | null = null

const listeners = new Set<() => void>()

const setWaiting = (event: InstallEvent | null) => {
  waiting = event
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)

  return () => listeners.delete(listener)
}

// Browsers send this once per page load, often before anyone reaches a plan.
if (typeof window !== 'undefined')
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    setWaiting(event)
  })

/** Goes in the root layout, so the listener above is loaded on every page. */
export const InstallListener = () => null

/** For organisers only: guests just answer and leave. */
export const Install = () => {
  const event = useSyncExternalStore(
    subscribe,
    () => waiting,
    () => null,
  )

  const [isAppleBrowser, setIsAppleBrowser] = useState(false)

  useEffect(() => {
    // Only Safari on iPhone and iPad defines navigator.standalone, and it has
    // no install prompt, so those people need the steps spelled out.
    setIsAppleBrowser(
      'standalone' in navigator &&
        navigator.standalone === false &&
        navigator.maxTouchPoints > 0,
    )
  }, [])

  if (event)
    return (
      <Button
        variant="link"
        size="text"
        onClick={() => {
          void event.prompt()
          setWaiting(null)
          focusHeading()
        }}
      >
        Install Yes At
      </Button>
    )

  if (isAppleBrowser)
    return (
      <p className="text-muted-foreground">
        Keep your plans on your home screen: tap Share, then Add to Home Screen.
      </p>
    )

  return null
}
