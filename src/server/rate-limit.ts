import { sql } from 'drizzle-orm'
import { db } from '@/db'
import { UserError } from './errors'

/**
 * Counts one hit in a fixed window and throws once the count passes `limit`.
 * One upsert, so concurrent requests can't read a stale count and slip through.
 */
export const enforceRateLimit = async (
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<void> => {
  const { rows } = await db().execute<{ count: number }>(sql`
    insert into rate_limits (key, count, reset_at)
    values (${key}, 1, now() + ${windowSeconds} * interval '1 second')
    on conflict (key) do update set
      count = case when rate_limits.reset_at <= now() then 1 else rate_limits.count + 1 end,
      reset_at = case when rate_limits.reset_at <= now() then excluded.reset_at else rate_limits.reset_at end
    returning count
  `)

  if (rows[0]!.count > limit)
    throw new UserError(
      'That’s a lot of tries. Wait a few minutes, then try again.',
    )
}
