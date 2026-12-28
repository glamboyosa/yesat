import type { Metadata } from 'next'
import { Column, Shell } from '@/components/shell'
import { Recover } from './recover'

export const metadata: Metadata = {
  title: 'Move a plan',
  robots: { index: false, follow: false },
}

const RecoverPage = async ({
  params,
}: {
  params: Promise<{ slug: string }>
}) => (
  <Shell action="none">
    <Column>
      <h1 className="text-title condensed">Run this plan from here?</h1>
      <p>The phone or browser you used before will stop being the organiser.</p>
      <Recover slug={(await params).slug} />
    </Column>
  </Shell>
)

export default RecoverPage
