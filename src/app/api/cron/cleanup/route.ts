import { timingSafeEqual } from 'node:crypto'
import { deleteExpired } from '@/server/plans'

export const GET = async (request: Request): Promise<Response> => {
  const secret = process.env.CRON_SECRET

  if (!secret) throw new Error('CRON_SECRET is required')
  const given = Buffer.from(request.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret}`)

  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return new Response('Unauthorized', { status: 401 })

  return Response.json({ deleted: await deleteExpired() })
}
