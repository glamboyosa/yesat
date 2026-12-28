'use client'

import { useSyncExternalStore, useState, useTransition } from 'react'
import { notifyAction } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { focusOnMount } from './focus'
import { FormError } from './form-error'

const canNotify = () =>
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window

const isAllowed = () => canNotify() && Notification.permission === 'granted'

const noChanges = () => () => {}

/** iPhones only offer this once Yes At is on the home screen. */
export const Notify = ({ slug, isOn }: { slug: string; isOn: boolean }) => {
  const isSupported = useSyncExternalStore(noChanges, canNotify, () => false)
  // Someone can block notifications in their browser after asking for one.
  const isStillAllowed = useSyncExternalStore(noChanges, isAllowed, () => true)
  const [wasTurnedOn, setWasTurnedOn] = useState(false)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  if (wasTurnedOn || (isOn && isStillAllowed))
    return (
      <p ref={wasTurnedOn ? focusOnMount : undefined} tabIndex={-1}>
        We’ll notify you when results open.
      </p>
    )

  if (!isSupported) return null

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

      if (outcome.ok) setWasTurnedOn(true)
      else setError(outcome.error)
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
