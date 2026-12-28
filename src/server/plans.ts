import { and, count, desc, eq, isNull, ne, or, sql } from 'drizzle-orm'
import { db, type Tx } from '@/db'
import {
  answers,
  dailyCounts,
  plans,
  prices,
  pushSubscriptions,
} from '@/db/schema'
import type { Currency } from '@/lib/money'
import { MIN_GROUP, NONE, summarise, type PriceResult } from '@/lib/results'
import type { AnswerInput, PlanInput } from '@/lib/validation'
import { UserError } from './errors'
import { hash, newSecret, newSlug } from './tokens'

export type PlanView = {
  slug: string
  title: string
  covers: string
  organiserName: string
  currency: Currency
  groupSize: number
  prices: number[]
  names: string[]
  isOrganiser: boolean
  /** The viewer's own answer. The limit is null once the plan has closed. */
  mine: { name: string; limit: number | null } | null
  results: PriceResult[] | null
  /** Where the viewer asked to be told that results are open. */
  notifyEndpoint: string | null
}

export type PlanSummary = {
  slug: string
  title: string
  groupSize: number
  answered: number
  isOrganiser: boolean
  currency: Currency
  results: PriceResult[] | null
}

type Kind = typeof dailyCounts.$inferInsert.kind

const tally = async (tx: Tx, kind: Kind) => {
  await tx
    .insert(dailyCounts)
    .values({ day: sql`current_date`, kind, count: 1 })
    .onConflictDoUpdate({
      target: [dailyCounts.day, dailyCounts.kind],
      set: { count: sql`${dailyCounts.count} + 1` },
    })
}

export const createPlan = async (
  input: PlanInput,
  device: string,
): Promise<string> => {
  const slug = newSlug()
  await db().transaction(async (tx) => {
    const [started] = await tx
      .select({ count: count() })
      .from(plans)
      .where(eq(plans.organiserDevice, device))

    const [answered] = await tx
      .select({ count: count() })
      .from(answers)
      .innerJoin(plans, eq(plans.id, answers.planId))
      .where(and(eq(answers.device, device), ne(plans.organiserDevice, device)))

    const { prices: amounts, ...details } = input

    const [plan] = await tx
      .insert(plans)
      .values({ ...details, slug, organiserDevice: device })
      .returning({ id: plans.id })

    await tx
      .insert(prices)
      .values(amounts.map((amount) => ({ planId: plan!.id, amount })))

    await tally(tx, 'created')

    if (started!.count === 0 && answered!.count > 0)
      await tally(tx, 'guest_started')
  })

  return slug
}

/** Locks the plan, so answers and closing happen one at a time. */
const lockOpenPlan = async (tx: Tx, slug: string) => {
  const [plan] = await tx
    .select()
    .from(plans)
    .where(eq(plans.slug, slug))
    .for('update')

  if (!plan) throw new UserError('This plan doesn’t exist any more.')

  if (plan.closedAt) throw new UserError('Results are already open.')

  return plan
}

/** Saves the bands and wipes every private limit in the same transaction. */
const close = async (tx: Tx, planId: string) => {
  const amounts = await tx
    .select({ amount: prices.amount })
    .from(prices)
    .where(eq(prices.planId, planId))

  const limits = await tx
    .select({ limit: answers.limit })
    .from(answers)
    .where(eq(answers.planId, planId))

  await tx
    .update(plans)
    .set({
      closedAt: sql`now()`,
      results: summarise(
        amounts.map((row) => row.amount),
        limits.map((row) => row.limit ?? NONE),
      ),
    })
    .where(eq(plans.id, planId))
  await tx
    .update(answers)
    .set({ limit: null })
    .where(eq(answers.planId, planId))
  await tally(tx, 'closed')
}

/** Resolves to true when this answer was the last one and opened results. */
export const answerPlan = async (
  slug: string,
  input: AnswerInput,
  device: string,
): Promise<boolean> =>
  db().transaction(async (tx) => {
    const plan = await lockOpenPlan(tx, slug)

    if (input.limit !== NONE) {
      const [price] = await tx
        .select()
        .from(prices)
        .where(and(eq(prices.planId, plan.id), eq(prices.amount, input.limit)))

      if (!price) throw new UserError('Pick one of the prices.')
    }

    const existing = await tx
      .select({ device: answers.device, name: answers.name })
      .from(answers)
      .where(eq(answers.planId, plan.id))

    const isNew = !existing.some((answer) => answer.device === device)

    if (isNew && existing.length >= plan.groupSize)
      throw new UserError('Everyone in this group has already answered.')

    if (
      existing.some(
        (answer) =>
          answer.device !== device &&
          answer.name.toLowerCase() === input.name.toLowerCase(),
      )
    )
      throw new UserError(
        `Someone called ${input.name} has already answered. If it wasn’t you, add an initial.`,
      )

    await tx
      .insert(answers)
      .values({ planId: plan.id, device, name: input.name, limit: input.limit })
      .onConflictDoUpdate({
        target: [answers.planId, answers.device],
        set: { name: input.name, limit: input.limit },
      })

    if (isNew) await tally(tx, 'answered')
    const isLast = isNew && existing.length + 1 === plan.groupSize

    if (isLast) await close(tx, plan.id)

    return isLast
  })

export const openResults = async (
  slug: string,
  device: string,
): Promise<void> => {
  await db().transaction(async (tx) => {
    const plan = await lockOpenPlan(tx, slug)

    if (plan.organiserDevice !== device)
      throw new UserError('Only the organiser can open the results.')

    const [answered] = await tx
      .select({ count: count() })
      .from(answers)
      .where(eq(answers.planId, plan.id))

    if (answered!.count < MIN_GROUP)
      throw new UserError(`Results need at least ${MIN_GROUP} answers.`)
    await close(tx, plan.id)
  })
}

export const getPlan = async (
  slug: string,
  device: string | null,
): Promise<PlanView | null> => {
  // One statement, so a plan that closes mid-read is never seen half closed.
  const [row] = await db()
    .select({
      plan: plans,
      prices: sql<
        number[]
      >`array(select p.amount from ${prices} p where p.plan_id = ${plans}.id order by p.amount desc)`,
      names: sql<
        string[]
      >`array(select a.name from ${answers} a where a.plan_id = ${plans}.id order by a.created_at)`,
      mine: sql<
        PlanView['mine']
      >`(select json_build_object('name', a.name, 'limit', a.limit_amount) from ${answers} a where a.plan_id = ${plans}.id and a.device = ${device})`,
      notifyEndpoint: sql<
        string | null
      >`(select s.endpoint from ${pushSubscriptions} s where s.plan_id = ${plans}.id and s.device = ${device})`,
    })
    .from(plans)
    .where(eq(plans.slug, slug))

  if (!row) return null
  const { plan } = row

  return {
    slug: plan.slug,
    title: plan.title,
    covers: plan.covers,
    organiserName: plan.organiserName,
    currency: plan.currency,
    groupSize: plan.groupSize,
    prices: row.prices,
    names: row.names,
    isOrganiser: plan.organiserDevice === device,
    mine: row.mine,
    results: plan.results,
    notifyEndpoint: row.notifyEndpoint,
  }
}

export const listPlans = async (device: string): Promise<PlanSummary[]> => {
  const rows = await db()
    .select({
      slug: plans.slug,
      title: plans.title,
      groupSize: plans.groupSize,
      currency: plans.currency,
      results: plans.results,
      organiserDevice: plans.organiserDevice,
      answered: sql<number>`(select count(*)::int from ${answers} a where a.plan_id = ${plans}.id)`,
    })
    .from(plans)
    .where(
      or(
        eq(plans.organiserDevice, device),
        sql`exists (select 1 from ${answers} a where a.plan_id = ${plans}.id and a.device = ${device})`,
      ),
    )
    .orderBy(desc(plans.createdAt))

  return rows.map(({ organiserDevice, ...plan }) => ({
    ...plan,
    isOrganiser: organiserDevice === device,
  }))
}

/** Replaces any earlier link, so only the newest one works. */
export const createRecoverySecret = async (
  slug: string,
  device: string,
): Promise<string> => {
  const secret = newSecret()

  const updated = await db()
    .update(plans)
    .set({ recoveryHash: hash(secret) })
    .where(and(eq(plans.slug, slug), eq(plans.organiserDevice, device)))
    .returning({ id: plans.id })

  if (updated.length === 0)
    throw new UserError('Only the organiser can make a recovery link.')

  return secret
}

/** Hands the plan, and the organiser's own answer, to a new device. */
export const recoverPlan = async (
  slug: string,
  secret: string,
  device: string,
): Promise<void> => {
  await db().transaction(async (tx) => {
    const [plan] = await tx
      .select()
      .from(plans)
      .where(and(eq(plans.slug, slug), eq(plans.recoveryHash, hash(secret))))
      .for('update')

    if (!plan)
      throw new UserError('This recovery link has been used or replaced.')
    await tx
      .update(plans)
      .set({ organiserDevice: device, recoveryHash: null })
      .where(eq(plans.id, plan.id))

    if (plan.organiserDevice === device) return
    await tx
      .delete(pushSubscriptions)
      .where(
        and(
          eq(pushSubscriptions.planId, plan.id),
          eq(pushSubscriptions.device, plan.organiserDevice),
        ),
      )

    const [already] = await tx
      .select({ id: answers.id })
      .from(answers)
      .where(and(eq(answers.planId, plan.id), eq(answers.device, device)))

    if (!already)
      await tx
        .update(answers)
        .set({ device })
        .where(
          and(
            eq(answers.planId, plan.id),
            eq(answers.device, plan.organiserDevice),
          ),
        )
  })
}

/** Closed plans go after 30 days, and plans nobody closed after 90. */
export const deleteExpired = async (): Promise<number> => {
  const deleted = await db()
    .delete(plans)
    .where(
      or(
        sql`${plans.closedAt} < now() - interval '30 days'`,
        and(
          isNull(plans.closedAt),
          sql`${plans.createdAt} < now() - interval '90 days'`,
        ),
      ),
    )
    .returning({ id: plans.id })

  // Normally gone once results open. This catches a send that failed midway.
  await db().execute(
    sql`delete from push_subscriptions s using plans p where p.id = s.plan_id and p.closed_at is not null`,
  )
  await db().execute(sql`delete from rate_limits where reset_at < now()`)

  return deleted.length
}
