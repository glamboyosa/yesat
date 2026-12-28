import type { Metadata, Viewport } from 'next'
import { DynaPuff, Nunito } from 'next/font/google'
import type { ReactNode } from 'react'
import { CountVisit } from '@/components/count-visit'
import { InstallListener } from '@/components/install'
import './globals.css'

const dynaPuff = DynaPuff({
  subsets: ['latin', 'latin-ext'],
  axes: ['wdth'],
  variable: '--font-dynapuff',
})

const nunito = Nunito({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-nunito',
})

const description =
  'List a few prices for a group plan. Everyone privately marks what they can afford, and you see the price that works for all of you.'

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3040',
  ),
  title: {
    default: 'Yes At: find the price everyone can afford',
    template: '%s | Yes At',
  },
  description,
  applicationName: 'Yes At',
  appleWebApp: { capable: true, title: 'Yes At', statusBarStyle: 'default' },
  icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
  openGraph: { siteName: 'Yes At', type: 'website', description },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#ebeef0',
}

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" className={`${dynaPuff.variable} ${nunito.variable}`}>
    <body>
      {children}
      <InstallListener />
      <CountVisit />
    </body>
  </html>
)

export default RootLayout
