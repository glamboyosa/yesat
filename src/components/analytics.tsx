'use client'

import {
  Analytics as VercelAnalytics,
  type BeforeSend,
} from '@vercel/analytics/next'
import { hidePlan } from '@/lib/source'

const hidePlanLink: BeforeSend = (event) =>
  // A mistyped plan link has no route, so its raw path would be sent as one.
  /\/(p|k)\/[^/?#]+\/[^?#]/.test(event.url)
    ? null
    : { ...event, url: hidePlan(event.url) }

export const Analytics = () => <VercelAnalytics beforeSend={hidePlanLink} />
