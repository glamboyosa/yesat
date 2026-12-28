'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { recoverAction } from '@/app/actions'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'

/**
 * The secret sits after the #, which browsers never send to a server. It also
 * needs a tap, so a chat app fetching a preview can't use the link up.
 */
export const Recover = ({ slug }: { slug: string }) => {
  const router = useRouter()
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  return (
    <div className="grid gap-3">
      <FormError>{error}</FormError>
      <Button
        disabled={isPending}
        focusableWhenDisabled
        onClick={() => {
          startTransition(async () => {
            const outcome = await recoverAction(
              slug,
              window.location.hash.slice(1),
            )

            if (outcome.ok) router.replace(`/p/${slug}`)
            else setError(outcome.error)
          })
        }}
      >
        Move it here
      </Button>
    </div>
  )
}
