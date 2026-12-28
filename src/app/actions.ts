'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { after } from 'next/server'
import type { z } from 'zod'
import { parseSource, SOURCE_COOKIE } from '@/lib/source'
import {
  answerInput,
  planInput,
  subscriptionInput,
  type AnswerInput,
  type PlanInput,
  type SubscriptionInput,
} from '@/lib/validation'
import { ensureDevice, networkKey } from '@/server/device'
import { errorLabel, UserError } from '@/server/errors'
import {
  answerPlan,
  createPlan,
  createRecoverySecret,
  openResults,
  recoverPlan,
} from '@/server/plans'
import { announceResults, subscribe } from '@/server/push'
import { enforceRateLimit } from '@/server/rate-limit'
import { alertFounder } from '@/server/source-alert'
import { countSource } from '@/server/sources'

export type Outcome<T = null> =
  { ok: true; value: T } | { ok: false; error: string }

const HOUR = 60 * 60

const attempt = async <T>(work: () => Promise<T>): Promise<Outcome<T>> => {
  try {
    return { ok: true, value: await work() }
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message }

    if (!(error instanceof Error)) throw error
    console.error('Action failed:', errorLabel(error))

    return { ok: false, error: 'Something broke on our side. Try again.' }
  }
}

/** Runs once the person has their reply, so a failure here can't undo it. */
const afterReply = (work: () => Promise<void>) =>
  after(async () => {
    try {
      await work()
    } catch (error) {
      if (!(error instanceof Error)) throw error

      console.error('Follow-up failed:', errorLabel(error))
    }
  })

const parse = <T extends z.ZodType>(
  schema: T,
  input: z.input<T>,
): z.infer<T> => {
  const parsed = schema.safeParse(input)

  if (!parsed.success) throw new UserError(parsed.error.issues[0]!.message)

  return parsed.data
}

export const createPlanAction = async (
  input: PlanInput,
): Promise<Outcome<string>> =>
  attempt(async () => {
    const plan = parse(planInput, input)
    const device = await ensureDevice()
    await enforceRateLimit(`create-device:${device}`, 10, HOUR)
    await enforceRateLimit(`create-net:${await networkKey()}`, 30, HOUR)
    const slug = await createPlan(plan, device)
    const source = parseSource((await cookies()).get(SOURCE_COOKIE)?.value)

    if (source)
      afterReply(async () => {
        await countSource(source, 'created')
        await alertFounder(`Yes At plan from ${source}`, [
          `Someone who came from ${source} made a plan.`,
        ])
      })

    return slug
  })

export const answerAction = async (
  slug: string,
  input: AnswerInput,
): Promise<Outcome> =>
  attempt(async () => {
    const answer = parse(answerInput, input)
    const device = await ensureDevice()
    await enforceRateLimit(`answer-device:${device}`, 30, HOUR)
    // A whole group can share one Wi-Fi network, so this one is loose.
    await enforceRateLimit(`answer-net:${await networkKey()}`, 120, HOUR)
    const isOpen = await answerPlan(slug, answer, device)

    if (isOpen) afterReply(() => announceResults(slug, device))
    revalidatePath(`/p/${slug}`)

    return null
  })

export const openResultsAction = async (slug: string): Promise<Outcome> =>
  attempt(async () => {
    await enforceRateLimit(`open-net:${await networkKey()}`, 60, HOUR)
    const device = await ensureDevice()
    await openResults(slug, device)
    afterReply(() => announceResults(slug, device))
    revalidatePath(`/p/${slug}`)

    return null
  })

export const notifyAction = async (
  slug: string,
  input: SubscriptionInput,
): Promise<Outcome> =>
  attempt(async () => {
    const subscription = parse(subscriptionInput, input)
    await enforceRateLimit(`notify-net:${await networkKey()}`, 120, HOUR)
    await subscribe(slug, await ensureDevice(), subscription)

    return null
  })

export const recoveryLinkAction = async (
  slug: string,
): Promise<Outcome<string>> =>
  attempt(async () => {
    await enforceRateLimit(`link-net:${await networkKey()}`, 60, HOUR)
    const secret = await createRecoverySecret(slug, await ensureDevice())

    return `/k/${slug}#${secret}`
  })

export const recoverAction = async (
  slug: string,
  secret: string,
): Promise<Outcome> =>
  attempt(async () => {
    await enforceRateLimit(`recover-net:${await networkKey()}`, 20, HOUR)
    await recoverPlan(slug, secret, await ensureDevice())

    return null
  })
