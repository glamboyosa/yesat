import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { PlanStatus } from '@/components/focus'
import { ShareButton } from '@/components/share-button'
import { Column, Shell } from '@/components/shell'
import { buttonVariants } from '@/components/ui/button'
import { formatMoney } from '@/lib/money'
import {
  bestPrice,
  yesHeadline,
  type Band,
  type PriceResult,
} from '@/lib/results'
import { cn } from '@/lib/utils'
import { readDevice } from '@/server/device'
import { getPlan, type PlanView } from '@/server/plans'
import { OpenPlan } from './open-plan'

type Props = { params: Promise<{ slug: string }> }

const loadPlan = cache(async (slug: string) =>
  getPlan(slug, await readDevice()),
)

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const plan = await loadPlan((await params).slug)

  if (!plan) return { title: 'Plan not found' }
  const description = `Tap the most you’d pay. Nobody sees your number, not even ${plan.organiserName}.`

  return {
    title: plan.title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title: plan.title, description },
  }
}

const BANDS: Record<Band, string> = {
  everyone: 'Works for everyone',
  most: 'Works for most',
  'half-or-fewer': 'Works for half or fewer',
  'not-everyone': 'Doesn’t work for everyone',
}

const NAMES = new Intl.ListFormat('en')

const Results = ({ plan }: { plan: PlanView & { results: PriceResult[] } }) => {
  const best = bestPrice(plan.results)
  const price = best === null ? null : formatMoney(best, plan.currency)
  const headline = yesHeadline(plan.names.length, plan.groupSize)

  return (
    <Shell yes={price !== null}>
      <Column>
        {price === null ? (
          <div className="grid gap-3">
            <p className="font-bold">{plan.title}</p>
            <h1 className="text-headline condensed">
              No price works for everyone
            </h1>
          </div>
        ) : (
          <div className="grid grid-cols-1 justify-items-center text-center">
            <p className="font-bold">{plan.title}</p>
            <h1 className="text-title condensed">
              {headline} <span className="sr-only">{price}</span>
            </h1>
            <div
              className="relative z-1 mt-4 -mb-6.5 h-14 w-0.5 bg-foreground"
              aria-hidden="true"
            />
            <div
              className="swing"
              aria-hidden="true"
              // Long prices shrink so the tag always fits a phone.
              style={{ '--fit': `${130 / price.length}vw` }}
            >
              <div className="tag-shadow">
                <div className="tag-top bg-card px-8.5 pt-15.5 pb-6.5 [--cut:34px] [--hole-top:30px] [--hole:11px]">
                  <span className="block text-[length:min(var(--fit),11rem)] condensed">
                    {price}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        <p>
          {plan.names.length} of {plan.groupSize} answered:{' '}
          {NAMES.format(plan.names)}.
        </p>
        <ul className="border-t-2 border-foreground">
          {plan.results.map((result) => (
            <li
              key={result.amount}
              className={cn(
                'flex items-baseline justify-between gap-4 border-b border-foreground/25 py-3 font-semibold',
                result.amount === best && 'font-extrabold',
              )}
            >
              <span className="text-4xl condensed">
                {formatMoney(result.amount, plan.currency)}
              </span>
              {result.band === 'everyone' && plan.names.length < plan.groupSize
                ? 'Works for all who answered'
                : BANDS[result.band]}
            </li>
          ))}
        </ul>
        <div className="grid gap-3">
          <ShareButton
            path={`/p/${plan.slug}`}
            label="Share the result"
            text={
              price === null
                ? `No price works for everyone yet for ${plan.title}.`
                : `${headline} ${price} for ${plan.title}.`
            }
          />
          <Link className={buttonVariants({ variant: 'outline' })} href="/new">
            {price === null && plan.isOrganiser
              ? 'Try lower prices'
              : 'Start your own plan'}
          </Link>
        </div>
      </Column>
    </Shell>
  )
}

const PlanPage = async ({ params }: Props) => {
  const plan = await loadPlan((await params).slug)

  if (!plan) notFound()
  const { results } = plan

  return (
    <>
      <PlanStatus
        text={
          results
            ? 'Results are open.'
            : `${plan.names.length} of ${plan.groupSize} sealed.`
        }
        view={results ? 'results' : 'open'}
      />
      {results ? (
        <Results plan={{ ...plan, results }} />
      ) : (
        <Shell action="none">
          <OpenPlan plan={plan} />
        </Shell>
      )}
    </>
  )
}

export default PlanPage
