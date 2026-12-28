'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/money'
import { bestPrice, summarise } from '@/lib/results'
import { cn } from '@/lib/utils'
import { Confetti } from './confetti'
import { focusOnMount } from './focus'
import { PriceLadder } from './price-ladder'
import { TagString } from './tag-string'

const PRICES = [1200, 900, 600, 350]

const FRIENDS = [1200, 900, 900, 600]

const NAMES = ['Tolu', 'Maya', 'Jess', 'Inês']

export const Demo = () => {
  const [limit, setLimit] = useState<number | null>(null)
  const [view, setView] = useState<'first' | 'result' | 'again'>('first')
  const isSealed = view === 'result' && limit !== null

  const best = isSealed
    ? bestPrice(summarise(PRICES, [...FRIENDS, limit]))
    : null

  return (
    <section
      className="mx-auto mt-[clamp(72px,12vh,130px)] grid w-full max-w-[1120px] grid-cols-1 gap-10 min-[900px]:grid-cols-2 min-[900px]:gap-18"
      aria-labelledby="try"
    >
      <div className="grid content-start gap-7 min-[900px]:content-center">
        <h2 id="try" className="puffy text-title">
          {isSealed ? 'Everyone’s in' : 'Everyone’s waiting on you'}
        </h2>
        <TagString
          names={isSealed ? [...NAMES, 'You'] : NAMES}
          groupSize={NAMES.length + 1}
        />
      </div>
      {isSealed ? (
        // As tall as the form it replaces, so the page doesn’t jump.
        <div className="flex min-h-[604px] flex-col gap-4.5">
          <div
            ref={focusOnMount}
            tabIndex={-1}
            className={cn(
              'relative isolate grid flex-1 animate-rise content-center gap-5.5 rounded-[32px] px-7 pt-9 pb-9',
              best ? 'bg-yes' : 'bg-card',
            )}
          >
            <p className="puffy text-subtitle">
              {best ? 'Everyone’s a yes at' : 'No price works for everyone'}
            </p>
            {best && (
              <>
                <p className="puffy-tight text-[clamp(5rem,27vw,10rem)]">
                  {formatMoney(best, 'USD')}
                </p>
                <Confetti />
              </>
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
        </div>
      ) : (
        <form
          ref={view === 'again' ? focusOnMount : undefined}
          tabIndex={-1}
          className="grid content-start gap-3"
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
      )}
    </section>
  )
}
