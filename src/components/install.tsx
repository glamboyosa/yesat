'use client'

import { useSyncExternalStore } from 'react'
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

const noChanges = () => () => {}

/**
 * iPhones have no install prompt, so people follow steps instead. Browsers
 * inside other apps can't add to the home screen. Most of them leave Safari
 * out of their name, and the rest are listed.
 */
const needsSteps = () => {
  const { userAgent, maxTouchPoints } = navigator

  const isApple =
    /iPhone|iPad/.test(userAgent) ||
    // iPads describe themselves as Macs.
    (userAgent.includes('Macintosh') && maxTouchPoints > 1)

  return (
    isApple &&
    userAgent.includes('Safari/') &&
    !/Instagram|FBAN|FBAV|Snapchat|Line\//.test(userAgent) &&
    !window.matchMedia('(display-mode: standalone)').matches
  )
}

const ShareIcon = () => (
  <svg
    className="inline-block size-6 align-[-0.3em]"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3" />
  </svg>
)

/** Shows nothing where Yes At is installed already or can't be. */
export const Install = () => {
  const event = useSyncExternalStore(
    subscribe,
    () => waiting,
    () => null,
  )

  const hasSteps = useSyncExternalStore(noChanges, needsSteps, () => false)

  if (!event && !hasSteps) return null

  return (
    <section
      className="mx-auto grid w-full max-w-[560px] gap-5 rounded-[26px] bg-card p-6"
      aria-labelledby="install"
    >
      <div className="flex items-center gap-4">
        <img
          className="size-14 rounded-[14px]"
          src="/apple-touch-icon.png"
          width={56}
          height={56}
          alt=""
        />
        <h2 id="install" className="puffy text-[1.75rem]">
          Get the Yes At app
        </h2>
      </div>
      {event ? (
        <Button
          onClick={() => {
            void event.prompt()
            setWaiting(null)
            focusHeading({ preventScroll: true })
          }}
        >
          Install it
        </Button>
      ) : (
        <ol className="grid list-decimal gap-2.5 pl-6 text-lg marker:font-bold">
          <li>
            Tap Share <ShareIcon /> in your browser. If it’s hidden, tap •••
            first.
          </li>
          <li>Tap Add to Home Screen.</li>
          {/* Safari copies its plans to the app once. Others may not. */}
          <li>
            Plan missing in the app? Copy its private link here, then tap “Add
            an existing plan” there.
          </li>
        </ol>
      )}
    </section>
  )
}
