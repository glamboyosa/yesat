import { eq, sql } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db'
import {
  answers,
  dailyCounts,
  plans,
  pushSubscriptions,
  sourceCounts,
} from '@/db/schema'
import { answerInput, type PlanInput } from '@/lib/validation'
import { errorLabel } from '@/server/errors'
import {
  answerPlan,
  createPlan,
  createRecoverySecret,
  deleteExpired,
  getPlan,
  listPlans,
  openResults,
  recoverPlan,
} from '@/server/plans'
import { announceResults, subscribe } from '@/server/push'
import { enforceRateLimit } from '@/server/rate-limit'
import { countSource } from '@/server/sources'

const input: PlanInput = {
  title: 'Test trip',
  covers: 'House',
  organiserName: 'Ana',
  currency: 'USD',
  groupSize: 3,
  prices: [300, 900, 600],
}

const make = (over: Partial<PlanInput> = {}) =>
  createPlan({ ...input, ...over }, 'ana')

const limitsOf = async () =>
  (await db().select({ limit: answers.limit }).from(answers)).map(
    (a) => a.limit,
  )

beforeEach(async () => {
  await db().execute(
    sql`truncate plans, rate_limits, daily_counts, source_counts cascade`,
  )
})

describe('privacy', () => {
  it('shows the group and organiser only who answered while a plan is open', async () => {
    const slug = await make()
    await answerPlan(slug, { name: 'Ben', limit: 300 }, 'ben')

    for (const viewer of ['ana', 'stranger', null]) {
      const view = await getPlan(slug, viewer)
      expect(view).toMatchObject({ names: ['Ben'], mine: null, results: null })
    }

    expect((await getPlan(slug, 'ben'))!.mine).toEqual({
      name: 'Ben',
      limit: 300,
    })
    expect(JSON.stringify(await listPlans('ana'))).not.toContain('300')
  })

  it('wipes every limit and stores only bands when the last person answers', async () => {
    const slug = await make()
    await answerPlan(slug, { name: 'Ana', limit: 900 }, 'ana')
    await answerPlan(slug, { name: 'Ben', limit: 600 }, 'ben')
    expect((await getPlan(slug, 'ana'))!.results).toBeNull()
    await answerPlan(slug, { name: 'Cal', limit: 600 }, 'cal')

    expect(await limitsOf()).toEqual([null, null, null])
    expect((await getPlan(slug, null))!.results).toEqual([
      { amount: 900, band: 'not-everyone' },
      { amount: 600, band: 'everyone' },
      { amount: 300, band: 'everyone' },
    ])
  })

  it('refuses new answers and edits after results open', async () => {
    const slug = await make({ groupSize: 4 })

    for (const name of ['Ana', 'Ben', 'Cal'])
      await answerPlan(slug, { name, limit: 600 }, name)
    await openResults(slug, 'ana')
    await expect(
      answerPlan(slug, { name: 'Ben', limit: 0 }, 'Ben'),
    ).rejects.toThrow('already open')
    await expect(
      answerPlan(slug, { name: 'Dee', limit: 0 }, 'dee'),
    ).rejects.toThrow('already open')
  })

  it('lets only the organiser open early, and only with three answers', async () => {
    const slug = await make({ groupSize: 5 })
    await answerPlan(slug, { name: 'Ana', limit: 900 }, 'ana')
    await answerPlan(slug, { name: 'Ben', limit: 900 }, 'ben')
    await expect(openResults(slug, 'ana')).rejects.toThrow('at least 3')
    await answerPlan(slug, { name: 'Cal', limit: 0 }, 'cal')
    await expect(openResults(slug, 'ben')).rejects.toThrow('Only the organiser')
    await openResults(slug, 'ana')
    expect((await getPlan(slug, null))!.results![0]!.band).toBe('not-everyone')
  })
})

describe('logs', () => {
  it('never carries a name or limit out of a failed query', async () => {
    const slug = await make()

    const error = await answerPlan(
      slug,
      { name: 'Ben\0', limit: 300 },
      'ben',
    ).then(
      () => new Error('Expected a failure'),
      (caught: Error) => caught,
    )

    expect(String(error)).toContain('300')
    expect(errorLabel(error)).toMatch(/^\w+ 22021$/)
    expect(answerInput.safeParse({ name: 'Ben\0', limit: 300 }).success).toBe(
      false,
    )
  })
})

describe('my plans', () => {
  it('lists plans a device started or answered, with how many have answered', async () => {
    const slug = await make()
    await make()
    await answerPlan(slug, { name: 'Ben', limit: 300 }, 'ben')
    await answerPlan(slug, { name: 'Cal', limit: 300 }, 'cal')
    expect(await listPlans('ben')).toMatchObject([
      { slug, answered: 2, isOrganiser: false },
    ])
    expect(
      (await listPlans('ana')).map((plan) => plan.answered).toSorted(),
    ).toEqual([0, 2])
    expect(await listPlans('stranger')).toEqual([])
  })
})

describe('answers', () => {
  it('replaces an earlier answer from the same device', async () => {
    const slug = await make()
    await answerPlan(slug, { name: 'Ben', limit: 300 }, 'ben')
    await answerPlan(slug, { name: 'Benji', limit: 900 }, 'ben')
    const view = await getPlan(slug, 'ben')
    expect(view!.names).toEqual(['Benji'])
    expect(view!.mine!.limit).toBe(900)
  })

  it('rejects a price that is not in the plan and a name already used', async () => {
    const slug = await make()
    await expect(
      answerPlan(slug, { name: 'Ben', limit: 450 }, 'ben'),
    ).rejects.toThrow('Pick one of the prices')
    await answerPlan(slug, { name: 'Ben', limit: 300 }, 'ben')
    await expect(
      answerPlan(slug, { name: 'ben', limit: 300 }, 'cal'),
    ).rejects.toThrow('add an initial')
  })

  it('closes once and never overfills when people answer at the same moment', async () => {
    const slug = await make({ groupSize: 4 })

    const outcomes = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) =>
        answerPlan(slug, { name: `P${i}`, limit: 600 }, `device-${i}`),
      ),
    )

    expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(4)
    expect((await getPlan(slug, null))!.names).toHaveLength(4)

    const [closed] = await db()
      .select()
      .from(dailyCounts)
      .where(eq(dailyCounts.kind, 'closed'))

    expect(closed!.count).toBe(1)
  })
})

describe('recovery', () => {
  it('moves the plan and answer once, and stops the old device', async () => {
    const slug = await make()
    await answerPlan(slug, { name: 'Ana', limit: 600 }, 'ana')
    const first = await createRecoverySecret(slug, 'ana')
    const secret = await createRecoverySecret(slug, 'ana')
    await expect(recoverPlan(slug, first, 'new')).rejects.toThrow('replaced')
    await recoverPlan(slug, secret, 'new')

    expect(await getPlan(slug, 'new')).toMatchObject({
      isOrganiser: true,
      mine: { name: 'Ana', limit: 600 },
    })
    expect((await getPlan(slug, 'ana'))!.isOrganiser).toBe(false)
    await expect(recoverPlan(slug, secret, 'thief')).rejects.toThrow('used')
  })

  it('keeps both answers when the new device had already answered', async () => {
    const slug = await make()
    await answerPlan(slug, { name: 'Ana', limit: 600 }, 'ana')
    await answerPlan(slug, { name: 'Ana 2', limit: 300 }, 'new')
    await recoverPlan(slug, await createRecoverySecret(slug, 'ana'), 'new')
    expect(await getPlan(slug, 'new')).toMatchObject({
      isOrganiser: true,
      names: ['Ana', 'Ana 2'],
      mine: { name: 'Ana 2', limit: 300 },
    })
  })

  it('is refused to anyone but the organiser', async () => {
    const slug = await make()
    await expect(createRecoverySecret(slug, 'ben')).rejects.toThrow('Only')
  })
})

describe('upkeep', () => {
  it('counts a guest who goes on to start a plan, once', async () => {
    const slug = await make()
    await answerPlan(slug, { name: 'Ben', limit: 300 }, 'ben')
    await createPlan(input, 'ben')
    await createPlan(input, 'ben')

    const [row] = await db()
      .select()
      .from(dailyCounts)
      .where(eq(dailyCounts.kind, 'guest_started'))

    expect(row!.count).toBe(1)
  })

  it('deletes closed plans after 30 days and abandoned ones after 90', async () => {
    const age = async (created: number, closed: number | null) => {
      const slug = await make()
      await db()
        .update(plans)
        .set({
          createdAt: sql`now() - ${created} * interval '1 day'`,
          closedAt:
            closed === null ? null : sql`now() - ${closed} * interval '1 day'`,
        })
        .where(eq(plans.slug, slug))

      return slug
    }

    await age(40, 31)
    await age(91, null)
    const kept = [await age(40, 29), await age(89, null)]
    expect(await deleteExpired()).toBe(2)
    const left = await db().select({ slug: plans.slug }).from(plans)
    expect(left.map((plan) => plan.slug).toSorted()).toEqual(kept.toSorted())
  })

  it('blocks a key past its limit', async () => {
    await enforceRateLimit('k', 2, 60)
    await enforceRateLimit('k', 2, 60)
    await expect(enforceRateLimit('k', 2, 60)).rejects.toThrow('a lot of tries')
  })
})

describe('notifications', () => {
  const browser = (name: string) => ({
    endpoint: `https://fcm.googleapis.com/${name}`,
    keys: { p256dh: 'key', auth: 'auth' },
  })

  it('tells everyone who asked, once, except whoever opened results', async () => {
    const slug = await make()

    for (const name of ['ana', 'ben']) {
      await answerPlan(slug, { name, limit: 600 }, name)
      await subscribe(slug, name, browser(name))
    }

    expect((await getPlan(slug, 'ben'))!.notifyEndpoint).toBe(
      browser('ben').endpoint,
    )
    expect((await getPlan(slug, 'cal'))!.notifyEndpoint).toBeNull()

    expect(await answerPlan(slug, { name: 'Cal', limit: 300 }, 'cal')).toBe(
      true,
    )
    const sent: string[] = []

    const send = async (to: { endpoint: string }, payload: string) => {
      sent.push(`${to.endpoint} ${payload}`)

      if (to.endpoint.endsWith('ana')) throw new Error('Gone')
    }

    await announceResults(slug, 'cal', send)
    await announceResults(slug, 'cal', send)

    expect(sent).toHaveLength(2)
    expect(sent.join()).toContain(`/p/${slug}`)
    // A lock screen is not private, so the price stays out of the message.
    expect(sent.join()).not.toMatch(/300|600/)
    expect(await db().select().from(pushSubscriptions)).toEqual([])
  })

  it('refuses people who have not answered, and plans already open', async () => {
    const slug = await make()
    await expect(subscribe(slug, 'eve', browser('eve'))).rejects.toThrow(
      'Answer first',
    )

    for (const name of ['ana', 'ben', 'cal'])
      await answerPlan(slug, { name, limit: 600 }, name)
    await expect(subscribe(slug, 'ben', browser('ben'))).rejects.toThrow(
      'already open',
    )
  })

  it('cleans up requests left behind when a send fails midway', async () => {
    const slug = await make()

    for (const name of ['ana', 'ben', 'cal']) {
      await answerPlan(slug, { name, limit: 600 }, name)

      if (name === 'ben') await subscribe(slug, name, browser(name))
    }

    await deleteExpired()
    expect(await db().select().from(pushSubscriptions)).toEqual([])
    expect(await getPlan(slug, 'ben')).not.toBeNull()
  })

  it('uses a browser’s newest address for all its plans, and nobody else’s', async () => {
    const first = await make()
    const second = await make()

    for (const slug of [first, second])
      for (const name of ['ana', 'ben'])
        await answerPlan(slug, { name, limit: 600 }, name)
    await subscribe(first, 'ana', browser('old'))
    await subscribe(first, 'ben', browser('ben'))
    await subscribe(second, 'ana', browser('new'))

    const addressOf = async (name: string) =>
      (await getPlan(first, name))!.notifyEndpoint

    expect(await addressOf('ana')).toBe(browser('new').endpoint)
    expect(await addressOf('ben')).toBe(browser('ben').endpoint)
  })

  it('stops telling a phone the plan has moved away from', async () => {
    const slug = await make()
    await answerPlan(slug, { name: 'Ana', limit: 600 }, 'ana')
    await subscribe(slug, 'ana', browser('ana'))
    await recoverPlan(slug, await createRecoverySecret(slug, 'ana'), 'new')
    expect(await db().select().from(pushSubscriptions)).toEqual([])
  })
})

describe('link tags', () => {
  it('adds up visits and new plans separately', async () => {
    await countSource('newsletter', 'visit')
    await countSource('newsletter', 'visit')
    await countSource('newsletter', 'created')
    const rows = await db().select().from(sourceCounts)
    expect(rows.map((row) => [row.kind, row.count]).toSorted()).toEqual([
      ['created', 1],
      ['visit', 2],
    ])
  })
})
