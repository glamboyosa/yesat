process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://yesat@127.0.0.1:5477/yesat_test'

process.env.HASH_SECRET = 'test-only'

// These tests empty the tables, so they must never reach a hosted database.
if (
  !['127.0.0.1', 'localhost'].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw new Error('Tests only run against a local database')
