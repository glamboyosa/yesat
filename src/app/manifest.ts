import type { MetadataRoute } from 'next'

const manifest = (): MetadataRoute.Manifest => ({
  id: '/plans',
  name: 'Yes At',
  short_name: 'Yes At',
  description: 'Find the price everyone in your group can afford.',
  start_url: '/plans',
  scope: '/',
  display: 'standalone',
  background_color: '#ebeef0',
  theme_color: '#ebeef0',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    {
      src: '/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
})

export default manifest
