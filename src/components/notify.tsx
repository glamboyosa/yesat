'use client'

import { useEffect, useState, useSyncExternalStore, useTransition } from 'react'
import { notifyAction } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { focusOnMount } from './focus'
import { FormError } from './form-error'

const canNotify = () =>
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

const noChanges = () => () => {}

/** iPhones only offer this once Yes At is on the home screen. */
export const Notify = ({
  slug,
  endpoint,
}: {
  slug: string
  endpoint: string | null
}) => {
  const isSupported = useSyncExternalStore(noChanges, canNotify, () => false)
  const [justSaved, setJustSaved] = useState<string | null>(null)
  // The address this browser answers to now. Undefined until it is checked.
  const [current, setCurrent] = useState<string | null>()
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  // Blocking notifications kills the saved address, and allowing them again
  // makes a new one. Settings are changed elsewhere, so this looks again on
  // return, and on every render because the plan refreshes every few seconds.
  useEffect(() => {
    if (!canNotify()) return

    const look = async () => {
      if (document.visibilityState !== 'visible') return
      const registration = await navigator.serviceWorker.getRegistration()
      const subscription = await registration?.pushManager.getSubscription()

      setCurrent(
        Notification.permission === 'granted' && subscription
          ? subscription.endpoint
          : null,
      )
    }

    void look()
    document.addEventListener('visibilitychange', look)

    return () => document.removeEventListener('visibilitychange', look)
  })

  if (!isSupported || (endpoint && current === undefined)) return null

  if (current && (current === endpoint || current === justSaved))
    return (
      <p ref={justSaved ? focusOnMount : undefined} tabIndex={-1}>
        We’ll notify you when results open.
      </p>
    )

  const turnOn = async () => {
    if ((await Notification.requestPermission()) !== 'granted') {
      setError(
        'Notifications are off for Yes At. Turn them on in your browser’s settings.',
      )

      return
    }

    try {
      await navigator.serviceWorker.register('/sw.js')
      const { pushManager } = await navigator.serviceWorker.ready

      const subscription = await pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.NEXT_PUBLIC_VAPID_KEY,
      })

      const { keys } = subscription.toJSON()

      const outcome = await notifyAction(slug, {
        endpoint: subscription.endpoint,
        keys: { p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' },
      })

      if (outcome.ok) {
        setJustSaved(subscription.endpoint)
        setCurrent(subscription.endpoint)
      } else setError(outcome.error)
    } catch {
      setError('Your browser couldn’t turn on notifications.')
    }
  }

  return (
    <>
      <Button
        variant="outline"
        disabled={isPending}
        focusableWhenDisabled
        onClick={() => {
          setError('')
          startTransition(turnOn)
        }}
      >
        Notify me when results open
      </Button>
      <FormError>{error}</FormError>
    </>
  )
}
