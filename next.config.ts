import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  rewrites: async () => ({
    // LinkedIn can't play a preview video and drops the image beside one.
    beforeFiles: [
      {
        source: '/',
        has: [
          { type: 'header', key: 'user-agent', value: '.*LinkedInBot.*' },
        ],
        destination: '/linkedin',
      },
    ],
    afterFiles: [],
    fallback: [],
  }),
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        // Plan links are the only key to a plan, so they must not leak to other sites.
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ],
    },
  ],
}

export default config
