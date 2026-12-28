import type { Metadata } from 'next'

export { default } from '../page'

/** The home page without its preview video. See the rewrite in next.config. */
export const metadata: Metadata = { alternates: { canonical: '/' } }
