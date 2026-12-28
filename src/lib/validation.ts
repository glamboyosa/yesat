import { z } from 'zod'
import { CURRENCIES } from './money'
import { MIN_GROUP, NONE } from './results'

export const MAX_GROUP = 30

export const MAX_PRICES = 5

export const MAX_AMOUNT = 100_000_000

/** Postgres can't store some control characters, and none belong in a name. */
const line = z.string().regex(/^\P{Cc}*$/u, 'Remove the unusual characters.')

const name = line
  .trim()
  .min(1, 'Add your name.')
  .max(30, 'Keep your name under 30 characters.')

export const planInput = z.object({
  title: line
    .trim()
    .min(1, 'Say what you’re planning.')
    .max(60, 'Keep the plan’s name under 60 characters.'),
  covers: line.trim().max(120, 'Keep this under 120 characters.'),
  organiserName: name,
  currency: z.enum(CURRENCIES),
  groupSize: z
    .number()
    .int()
    .min(MIN_GROUP, `You need at least ${MIN_GROUP} people.`)
    .max(MAX_GROUP, `Plans hold up to ${MAX_GROUP} people.`),
  prices: z
    .array(
      z
        .number('Prices are whole numbers.')
        .int('Prices are whole numbers.')
        .positive('Prices start at 1.')
        .max(MAX_AMOUNT, 'That price is too high.'),
    )
    .min(1, 'Add at least one price.')
    .max(MAX_PRICES)
    .refine((prices) => new Set(prices).size === prices.length, {
      message: 'Two of your prices are the same.',
    }),
})

export type PlanInput = z.infer<typeof planInput>

export const answerInput = z.object({
  name,
  limit: z.number().int().min(NONE),
})

export type AnswerInput = z.infer<typeof answerInput>

export const sourceInput = z.string().regex(/^[a-z0-9_.-]{1,40}$/i)

/** The server posts to this address, so only real push services are allowed. */
const PUSH_HOSTS =
  /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*(push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com))$/

export const subscriptionInput = z.object({
  endpoint: z
    .url({
      protocol: /^https$/,
      hostname: PUSH_HOSTS,
      error: 'This browser’s notifications aren’t supported.',
    })
    .max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
})

export type SubscriptionInput = z.infer<typeof subscriptionInput>
