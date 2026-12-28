import type { Metadata } from 'next'
import Link from 'next/link'
import { Install } from '@/components/install'
import { Column, Shell } from '@/components/shell'
import { buttonVariants } from '@/components/ui/button'
import { formatMoney } from '@/lib/money'
import { bestPrice } from '@/lib/results'
import { readDevice } from '@/server/device'
import { listPlans } from '@/server/plans'
import { MoveHere } from './move-here'

export const metadata: Metadata = {
  title: 'My plans',
  robots: { index: false, follow: false },
}

const Plans = async () => {
  const device = await readDevice()
  const plans = device ? await listPlans(device) : []

  return (
    <Shell action="none">
      <Column>
        <h1 className="puffy text-title">
          {plans.length ? 'My plans' : 'No plans yet'}
        </h1>
        {plans.length > 0 && (
          <ul>
            {plans.map((plan) => {
              const best = plan.results && bestPrice(plan.results)

              return (
                <li key={plan.slug}>
                  <Link
                    className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-b py-4.5"
                    href={`/p/${plan.slug}`}
                  >
                    <strong className="text-xl leading-tight wrap-anywhere">
                      {plan.title}
                    </strong>
                    {best ? (
                      <span className="bg-yes px-2.5 pt-1.5 pb-[5px] puffy text-[2rem]">
                        {formatMoney(best, plan.currency)}
                      </span>
                    ) : (
                      <span
                        className={
                          plan.results
                            ? 'text-muted-foreground'
                            : 'puffy text-[2rem]'
                        }
                      >
                        {plan.results
                          ? 'No match'
                          : `${plan.answered}/${plan.groupSize}`}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
        <Link className={buttonVariants()} href="/new">
          Start a plan
        </Link>
        <MoveHere />
        {plans.some((plan) => plan.isOrganiser) && <Install />}
      </Column>
    </Shell>
  )
}

export default Plans
