import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// Integration tests use a real Postgres so row locks and unique constraints
// behave as they do in production.
export default defineConfig({
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
  test: {
    include: ['tests/{unit,integration}/**/*.test.ts'],
    setupFiles: ['tests/support/env.ts'],
    fileParallelism: false,
  },
})
