'use client'

import { formatMoney, type Currency } from '@/lib/money'
import { NONE } from '@/lib/results'

type Props = {
  question: string
  prices: number[]
  currency: Currency
  limit: number | null
  onChange: (limit: number) => void
}

/** Saying yes to a price says yes to every price below it. */
export const PriceLadder = ({
  question,
  prices,
  currency,
  limit,
  onChange,
}: Props) => (
  <fieldset className="grid min-w-0 grid-cols-1 gap-2.5">
    <legend className="mb-4.5 puffy text-subtitle">{question}</legend>
    {prices.map((amount, index) => {
      const chosen = prices.indexOf(limit ?? -1)
      const price = formatMoney(amount, currency)
      const cheaper = limit !== null && amount < limit
      const max = prices.length === 1 ? 'Yes' : 'My max'

      return (
        <label
          key={amount}
          className="rung @container block rounded-lg transition-transform duration-150 ease-out active:scale-[0.98] has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-ring"
          data-yes={limit !== null && amount <= limit}
          data-cheaper={cheaper}
          style={{
            '--step': Math.max(0, index - chosen),
            // Long prices shrink so the stamp still fits beside them.
            '--fit': `${116 / price.length}cqw`,
          }}
        >
          <input
            className="sr-only"
            type="radio"
            name="limit"
            required
            checked={limit === amount}
            onChange={() => onChange(amount)}
          />
          <span className="tag-shadow">
            <span className="tag justify-between gap-3 pr-5">
              <span className="puffy-tight text-[length:min(4rem,14vw,var(--fit))]">
                {price}
              </span>
              <span
                className="stamp w-min text-center puffy text-2xl"
                aria-hidden="true"
              >
                {cheaper ? 'Also fine' : max}
              </span>
            </span>
          </span>
        </label>
      )
    })}
    <label className="flex min-h-14 items-center gap-3 rounded-lg px-4.5 font-semibold">
      <input
        className="size-5.5 accent-primary"
        type="radio"
        name="limit"
        checked={limit === NONE}
        onChange={() => onChange(NONE)}
      />
      {prices.length === 1
        ? 'This doesn’t work for me'
        : 'None of these work for me'}
    </label>
  </fieldset>
)
