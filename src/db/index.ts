import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const createDb = () => {
  const connectionString = process.env.DATABASE_URL

  if (!connectionString) throw new Error('DATABASE_URL is required')

  return drizzle(new Pool({ connectionString, max: 5 }), { schema })
}

// Next reloads modules in development. One pool per process keeps
// connections from piling up.
declare global {
  var yesatDb: ReturnType<typeof createDb> | undefined
}

export const db = (): ReturnType<typeof createDb> =>
  (globalThis.yesatDb ??= createDb())

export type Db = ReturnType<typeof createDb>

export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
