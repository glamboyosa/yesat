'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/money'
import { bestPrice, summarise } from '@/lib/results'
import { cn } from '@/lib/utils'
import { focusOnMount } from './focus'
import { PriceLadder } from './price-ladder'
import { TagString } from './tag-string'

const PRICES = [1200, 900, 600, 350]

const FRIENDS = [1200, 900, 900, 600]

const NAMES = ['Tolu', 'Maya', 'Jess', 'Inês']

const FRAME =
  'grid w-full max-w-[440px] grid-cols-1 content-start gap-4.5 min-[900px]:justify-self-end'

export const Demo = () => {
  const [limit, setLimit] = useState<number | null>(null)
  const [view, setView] = useState<'first' | 'result' | 'again'>('first')

  if (view === 'result' && limit !== null) {
    const best = bestPrice(summarise(PRICES, [...FRIENDS, limit]))

    return (
      <section className={FRAME} aria-label="Try it">
        <TagString names={[...NAMES, 'You']} groupSize={5} />
        <div
          ref={focusOnMount}
          tabIndex={-1}
          className={cn(
            'grid animate-rise gap-5.5 rounded-[10px] px-6 pt-7 pb-6.5',
            best ? 'bg-yes' : 'bg-card',
          )}
        >
          <p className="text-subtitle condensed">
            {best ? 'Everyone’s a yes at' : 'No price works for everyone'}
          </p>
          {best && (
            <p className="text-[clamp(5rem,24vw,8rem)] condensed">
              {formatMoney(best, 'USD')}
            </p>
          )}
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setView('again')
            setLimit(null)
          }}
        >
          Try another answer
        </Button>
      </section>
    )
  }

  return (
    <section className={FRAME} aria-label="Try it">
      <form
        ref={view === 'again' ? focusOnMount : undefined}
        tabIndex={-1}
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          setView('result')
        }}
      >
        <PriceLadder
          question="Maya’s 30th in Lisbon. What’s the most you’d pay?"
          prices={PRICES}
          currency="USD"
          limit={limit}
          onChange={setLimit}
        />
        <Button type="submit">Seal my answer</Button>
      </form>
    </section>
  )
}
