# Yes At

A web app that finds a price everyone in a group can afford, without showing anyone's limit. It runs at [yesat.glamboyosa.xyz](https://yesat.glamboyosa.xyz).

1. Someone lists one to five prices for a plan and shares the link.
2. Each person privately taps the most they'd pay. Everyone can see who has answered.
3. When the last person answers, the group sees which prices work for everyone.

There are no accounts. A cookie remembers each browser's plans.

## What people can see

- Nobody sees another person's limit, including the organiser.
- Results are words, not counts: a price works for everyone, for most, or for half or fewer. With three or four answers, it either works for everyone or it doesn't.
- The step that opens results also deletes every limit.
- One person can answer twice from two browsers and learn more than they should.

## Run it locally

You need [Bun](https://bun.sh) 1.2, Node 24 and Postgres.

```bash
bun install
cp .env.example .env.local
```

Fill in `.env.local`. `bunx web-push generate-vapid-keys` prints the two notification keys. Then:

```bash
bun run db:migrate
bun run dev
```

The app opens at http://localhost:3040.

## Checks

```bash
bun run lint
bun run typecheck
bun run test
bun run test:e2e
```

- `lint` runs oxlint with the anti-slop rules in `tools/oxlint/anti-slop`.
- `test` empties the tables of the database in `TEST_DATABASE_URL`, and refuses any that isn't local. Migrate that database first.
- `test:e2e` drives a running app at `PLAYWRIGHT_BASE_URL`, by default the local one. Run `bunx playwright install chromium` first.

## What it stores and sends

- Postgres holds plans, names, limits until results open, and daily totals. Network addresses are kept only as keyed hashes for rate limits. Notification addresses are kept until results open.
- Notifications go through the push service of the person's browser, run by Google, Apple, Mozilla or Microsoft.
- `/api/cron/cleanup` deletes plans 30 days after results open, or after 90 days if they never do. `vercel.json` runs it daily.

Decisions and open work are in [docs/PROGRESS.md](docs/PROGRESS.md).
