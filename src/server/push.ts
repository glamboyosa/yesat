import { and, eq, exists } from 'drizzle-orm'
import { sendNotification, type PushSubscription } from 'web-push'
import { db } from '@/db'
import { answers, plans, pushSubscriptions } from '@/db/schema'
import { errorLabel, UserError } from './errors'

type Send = (subscription: PushSubscription, payload: string) => Promise<void>

const DAY = 60 * 60 * 24

const sendPush: Send = async (subscription, payload) => {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY

  if (!publicKey || !privateKey) throw new Error('VAPID keys are required')

  await sendNotification(subscription, payload, {
    // Push services ask for a way to reach whoever sends these.
    vapidDetails: {
      subject: 'https://yesat.glamboyosa.xyz',
      publicKey,
      privateKey,
    },
    TTL: DAY,
    timeout: 5000,
  })
}

/** Remembers a browser to tell when results open. Only people in the plan. */
export const subscribe = async (
  slug: string,
  device: string,
  { endpoint, keys }: PushSubscription,
): Promise<void> => {
  await db().transaction(async (tx) => {
    const [plan] = await tx
      .select({ id: plans.id, closedAt: plans.closedAt })
      .from(plans)
      .where(
        and(
          eq(plans.slug, slug),
          exists(
            tx
              .select()
              .from(answers)
              .where(
                and(eq(answers.planId, plans.id), eq(answers.device, device)),
              ),
          ),
        ),
      )
      // Closing takes the same lock, so nobody signs up just after the send.
      .for('update')

    if (!plan) throw new UserError('Answer first, then we can tell you.')

    if (plan.closedAt) throw new UserError('Results are already open.')
    const values = { endpoint, ...keys }
    await tx
      .insert(pushSubscriptions)
      .values({ planId: plan.id, device, ...values })
      .onConflictDoUpdate({
        target: [pushSubscriptions.planId, pushSubscriptions.device],
        set: values,
      })
    // A browser has one address at a time, so its other plans need this one too.
    await tx
      .update(pushSubscriptions)
      .set(values)
      .where(eq(pushSubscriptions.device, device))
  })
}

/**
 * Tells everyone who asked that results are open, except the person whose tap
 * opened them. Subscriptions are deleted first, so each is used at most once.
 */
export const announceResults = async (
  slug: string,
  openedBy: string,
  send: Send = sendPush,
): Promise<void> => {
  const [plan] = await db()
    .select({ id: plans.id, title: plans.title })
    .from(plans)
    .where(eq(plans.slug, slug))

  if (!plan) return

  const waiting = await db()
    .delete(pushSubscriptions)
    .where(eq(pushSubscriptions.planId, plan.id))
    .returning()

  const payload = JSON.stringify({
    title: plan.title,
    body: 'Results are open.',
    path: `/p/${slug}`,
  })

  const outcomes = await Promise.allSettled(
    waiting
      .filter((row) => row.device !== openedBy)
      .map(({ endpoint, p256dh, auth }) =>
        send({ endpoint, keys: { p256dh, auth } }, payload),
      ),
  )

  for (const outcome of outcomes)
    if (outcome.status === 'rejected')
      console.error('Push failed:', errorLabel(outcome.reason))
}
