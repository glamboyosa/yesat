import { sql } from 'drizzle-orm'
import {
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import type { Currency } from '@/lib/money'
import type { PriceResult } from '@/lib/results'

const createdAt = timestamp('created_at', { withTimezone: true })
  .notNull()
  .defaultNow()

export const plans = pgTable(
  'plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    covers: text('covers').notNull(),
    organiserName: text('organiser_name').notNull(),
    currency: text('currency').$type<Currency>().notNull(),
    groupSize: integer('group_size').notNull(),
    organiserDevice: text('organiser_device').notNull(),
    recoveryHash: text('recovery_hash'),
    /** Written once, when the plan closes. Holds bands, never counts. */
    results: jsonb('results').$type<PriceResult[]>(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    createdAt,
  },
  (table) => [index('plans_organiser_device_idx').on(table.organiserDevice)],
)

export const prices = pgTable(
  'prices',
  {
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
  },
  (table) => [primaryKey({ columns: [table.planId, table.amount] })],
)

export const answers = pgTable(
  'answers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    device: text('device').notNull(),
    name: text('name').notNull(),
    /** The private limit. Cleared for every answer when the plan closes. */
    limit: integer('limit_amount'),
    createdAt,
  },
  (table) => [
    uniqueIndex('answers_plan_device_idx').on(table.planId, table.device),
    uniqueIndex('answers_plan_name_idx').on(
      table.planId,
      sql`lower(${table.name})`,
    ),
    index('answers_device_idx').on(table.device),
  ],
)

/** One browser per person per plan, deleted when results open. */
export const pushSubscriptions = pgTable(
  'push_subscriptions',
  {
    planId: uuid('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    device: text('device').notNull(),
    endpoint: text('endpoint').notNull(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
  },
  (table) => [primaryKey({ columns: [table.planId, table.device] })],
)

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  resetAt: timestamp('reset_at', { withTimezone: true }).notNull(),
})

export const dailyCounts = pgTable(
  'daily_counts',
  {
    day: date('day').notNull(),
    kind: text('kind')
      .$type<'created' | 'answered' | 'closed' | 'guest_started'>()
      .notNull(),
    count: integer('count').notNull(),
  },
  (table) => [primaryKey({ columns: [table.day, table.kind] })],
)

/** Visits and new plans per tagged link, such as ?utm_source=newsletter. */
export const sourceCounts = pgTable(
  'source_counts',
  {
    day: date('day').notNull(),
    source: text('source').notNull(),
    kind: text('kind').$type<'visit' | 'created'>().notNull(),
    count: integer('count').notNull(),
  },
  (table) => [primaryKey({ columns: [table.day, table.source, table.kind] })],
)
