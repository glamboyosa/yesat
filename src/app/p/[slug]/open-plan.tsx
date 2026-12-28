'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import {
  answerAction,
  openResultsAction,
  recoveryLinkAction,
} from '@/app/actions'
import { focusOnMount, useHeadingFocus } from '@/components/focus'
import { FormError } from '@/components/form-error'
import { Install } from '@/components/install'
import { Notify } from '@/components/notify'
import { PriceLadder } from '@/components/price-ladder'
import { ShareButton } from '@/components/share-button'
import { Column } from '@/components/shell'
import { TagString } from '@/components/tag-string'
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MIN_GROUP } from '@/lib/results'
import type { PlanView } from '@/server/plans'

const REFRESH_MS = 8000

const NAMES = new Intl.ListFormat('en')

export const OpenPlan = ({ plan }: { plan: PlanView }) => {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh()
    }, REFRESH_MS)

    return () => clearInterval(timer)
  }, [router])

  const isAnswering = !plan.mine || isEditing
  useHeadingFocus(isAnswering ? 'answer' : 'waiting')

  if (isAnswering)
    return <Answer plan={plan} onSaved={() => setIsEditing(false)} />

  return <Waiting plan={plan} onEdit={() => setIsEditing(true)} />
}

const Answer = ({ plan, onSaved }: { plan: PlanView; onSaved: () => void }) => {
  const [limit, setLimit] = useState(plan.mine?.limit ?? null)

  const [name, setName] = useState(
    plan.mine?.name ?? (plan.isOrganiser ? plan.organiserName : ''),
  )

  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const submit = () => {
    if (isPending || limit === null) return
    setError('')
    startTransition(async () => {
      const outcome = await answerAction(plan.slug, { name, limit })

      if (outcome.ok) onSaved()
      else setError(outcome.error)
    })
  }

  return (
    <Column>
      <div className="grid gap-3">
        <h1 className="puffy text-title">{plan.title}</h1>
        <p className="text-muted-foreground">
          {plan.isOrganiser
            ? 'Your answer first. The link for your group comes next.'
            : `${plan.organiserName} is asking ${plan.groupSize} people.`}
          {` Prices are per person, in ${plan.currency}.`}
          {plan.covers && ` They cover: ${plan.covers}.`}
        </p>
        {plan.names.length > 0 && (
          <p>Already answered: {NAMES.format(plan.names)}.</p>
        )}
      </div>
      <form
        className="grid grid-cols-1 gap-8"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <PriceLadder
          question="What’s the most you’d pay?"
          prices={plan.prices}
          currency={plan.currency}
          limit={limit}
          onChange={setLimit}
        />
        <div className="grid gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input
            id="name"
            required
            maxLength={30}
            autoComplete="given-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="grid gap-3">
          <p>
            The group sees that you answered. Nobody sees your number
            {plan.isOrganiser ? '.' : `, not even ${plan.organiserName}.`}
          </p>
          <FormError>{error}</FormError>
          <Button type="submit" disabled={isPending} focusableWhenDisabled>
            {isPending ? 'Sealing…' : 'Seal my answer'}
          </Button>
        </div>
      </form>
    </Column>
  )
}

const Waiting = ({ plan, onEdit }: { plan: PlanView; onEdit: () => void }) => {
  const missing = plan.groupSize - plan.names.length

  return (
    <Column>
      <div className="grid gap-3">
        <p className="font-bold">{plan.title}</p>
        <h1 className="puffy text-title">
          {plan.names.length} of {plan.groupSize} sealed
        </h1>
      </div>
      <TagString names={plan.names} groupSize={plan.groupSize} />
      <p className="text-muted-foreground">
        Results open for everyone when the last{' '}
        {missing === 1 ? 'person answers' : `${missing} people answer`}.
      </p>
      <div className="grid gap-3">
        <ShareButton
          path={`/p/${plan.slug}`}
          label="Send to the group"
          text={`${plan.title}: tap the most you’d pay. Nobody sees your number.`}
        />
        <Notify slug={plan.slug} endpoint={plan.notifyEndpoint} />
        {plan.isOrganiser && plan.names.length >= MIN_GROUP && (
          <OpenEarly plan={plan} missing={missing} />
        )}
        <Button variant="link" size="text" onClick={onEdit}>
          Change my answer
        </Button>
        {plan.isOrganiser && (
          <>
            <RecoveryLink slug={plan.slug} />
            <Install />
          </>
        )}
      </div>
    </Column>
  )
}

const OpenEarly = ({ plan, missing }: { plan: PlanView; missing: number }) => {
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Open results now
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>
          Open without {missing === 1 ? 'the last person' : `${missing} people`}
          ?
        </AlertDialogTitle>
        <AlertDialogDescription>
          Nobody can answer after this, and it can’t be undone.
        </AlertDialogDescription>
        <FormError>{error}</FormError>
        <Button
          disabled={isPending}
          focusableWhenDisabled
          onClick={() =>
            startTransition(async () => {
              const outcome = await openResultsAction(plan.slug)

              if (!outcome.ok) setError(outcome.error)
            })
          }
        >
          Open results
        </Button>
        <AlertDialogClose render={<Button variant="outline" />}>
          Keep waiting
        </AlertDialogClose>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const RecoveryLink = ({ slug }: { slug: string }) => {
  const [path, setPath] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  if (path)
    return (
      <div className="grid gap-3">
        <p ref={focusOnMount} tabIndex={-1}>
          Send this link to yourself. Open it on your other phone, or paste it
          into My plans in the app. Whoever opens it takes over the plan.
        </p>
        <ShareButton
          path={path}
          label="Save my private link"
          text="My Yes At plan:"
          quiet
        />
      </div>
    )

  return (
    <div>
      <p>
        This plan is saved only here. To open it in another browser, phone or
        the app, use its private link.
      </p>
      <Button
        variant="link"
        size="text"
        disabled={isPending}
        focusableWhenDisabled
        onClick={() =>
          startTransition(async () => {
            const outcome = await recoveryLinkAction(slug)

            if (outcome.ok) setPath(outcome.value)
            else setError(outcome.error)
          })
        }
      >
        Get its private link
      </Button>
      <FormError>{error}</FormError>
    </div>
  )
}
