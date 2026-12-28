import { sql } from 'drizzle-orm'
import { db } from '@/db'
import { sourceCounts } from '@/db/schema'

/** Counts what a tagged link led to. Nothing about the visitor is kept. */
export const countSource = async (
  source: string,
  kind: typeof sourceCounts.$inferInsert.kind,
): Promise<void> => {
  await db()
    .insert(sourceCounts)
    .values({ day: sql`current_date`, source, kind, count: 1 })
    .onConflictDoUpdate({
      target: [sourceCounts.day, sourceCounts.source, sourceCounts.kind],
      set: { count: sql`${sourceCounts.count} + 1` },
    })
}
