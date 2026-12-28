'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { recoverAction } from '@/app/actions'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const PRIVATE_LINK = /\/k\/([a-z0-9]+)#([\w-]+)/

/**
 * An installed iPhone app has no address bar, and links open in Safari
 * instead, so pasting is the only way to bring a plan into it.
 */
export const MoveHere = () => {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  if (!isOpen)
    return (
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        Add an existing plan
      </Button>
    )

  const move = () => {
    if (isPending) return
    const [, slug, secret] = PRIVATE_LINK.exec(text) ?? []

    if (!slug || !secret) {
      setError(
        'That isn’t a private link. Open the plan where you made it and tap “Get its private link”.',
      )

      return
    }

    setError('')
    startTransition(async () => {
      const outcome = await recoverAction(slug, secret)

      if (outcome.ok) router.push(`/p/${slug}`)
      else setError(outcome.error)
    })
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        move()
      }}
    >
      <Label htmlFor="private-link">Paste the plan’s private link</Label>
      <Input
        id="private-link"
        autoFocus
        required
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <p>The phone or browser you used before will stop being the organiser.</p>
      <FormError>{error}</FormError>
      <Button type="submit" disabled={isPending} focusableWhenDisabled>
        Add this plan
      </Button>
    </form>
  )
}
