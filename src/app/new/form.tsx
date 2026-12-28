'use client'

import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { createPlanAction } from '@/app/actions'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  CURRENCIES,
  currencySymbol,
  toWholeDigits,
  type Currency,
} from '@/lib/money'
import { MIN_GROUP } from '@/lib/results'
import { readSource } from '@/lib/source'
import { MAX_GROUP, MAX_PRICES } from '@/lib/validation'

const group = (text: string) => {
  const digits = toWholeDigits(text)

  return digits && Number(digits).toLocaleString('en')
}

export const NewPlanForm = ({
  initialCurrency,
}: {
  initialCurrency: Currency
}) => {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [covers, setCovers] = useState('')
  const [organiserName, setOrganiserName] = useState('')
  const [currency, setCurrency] = useState(initialCurrency)
  const [groupSize, setGroupSize] = useState(6)

  const [prices, setPrices] = useState([
    { id: 0, text: '', isAdded: false },
    { id: 1, text: '', isAdded: false },
    { id: 2, text: '', isAdded: false },
  ])

  const priceList = useRef<HTMLFieldSetElement>(null)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  const setText = (id: number, text: string) =>
    // Leaving one price for another updates both at once.
    setPrices((latest) =>
      latest.map((price) => (price.id === id ? { ...price, text } : price)),
    )

  const submit = () => {
    if (isPending) return
    setError('')
    startTransition(async () => {
      const outcome = await createPlanAction(
        {
          title,
          covers,
          organiserName,
          currency,
          groupSize,
          prices: prices
            .map((price) => toWholeDigits(price.text))
            .filter(Boolean)
            .map(Number),
        },
        readSource(),
      )

      if (outcome.ok) router.push(`/p/${outcome.value}`)
      else setError(outcome.error)
    })
  }

  return (
    <form
      className="grid grid-cols-1 gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="title">Plan</Label>
        <Input
          id="title"
          required
          maxLength={60}
          placeholder="Maya’s 30th in Lisbon"
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>

      <fieldset
        ref={priceList}
        tabIndex={-1}
        aria-labelledby="prices"
        className="grid min-w-0 grid-cols-1 gap-3"
      >
        <div className="flex items-center justify-between gap-4">
          <span id="prices" className="font-bold">
            Possible prices per person
          </span>
          <select
            className="min-h-11 rounded-md px-2 font-bold"
            aria-label="Currency"
            value={currency}
            onChange={(event) => {
              const next = CURRENCIES.find(
                (code) => code === event.target.value,
              )

              if (next) setCurrency(next)
            }}
          >
            {CURRENCIES.map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </div>
        {prices.map((price, index) => (
          <div
            key={price.id}
            className="tag-shadow @container rounded-lg has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-ring"
          >
            <div
              className="tag gap-1 pr-2"
              // A long price that scrolled out of view would read as a smaller one.
              style={{
                '--fit': `${110 / (price.text.length + 1)}cqw`,
              }}
            >
              <span
                className="puffy-tight text-[length:min(4rem,14vw,var(--fit))]"
                aria-hidden="true"
              >
                {currencySymbol(currency)}
              </span>
              <input
                className="h-20 min-w-0 flex-1 puffy-tight text-[length:min(4rem,14vw,var(--fit))] outline-none placeholder:text-input"
                inputMode="decimal"
                autoComplete="off"
                // Someone who adds a price is about to type it.
                autoFocus={price.isAdded}
                aria-label={`Price ${index + 1}`}
                placeholder={['900', '600', '350'][index] ?? '200'}
                value={price.text}
                onFocus={(event) => {
                  const input = event.currentTarget
                  flushSync(() => setText(price.id, toWholeDigits(price.text)))
                  // New text drops the selection that tabbing in made, and
                  // typing would then add digits to the old price.
                  input.select()
                }}
                onBlur={() => setText(price.id, group(price.text))}
                onChange={(event) =>
                  setText(price.id, event.target.value.replace(/[^\d.,]/g, ''))
                }
              />
              {prices.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove price ${index + 1}`}
                  onClick={() => {
                    setPrices(prices.filter((other) => other.id !== price.id))
                    priceList.current?.focus()
                  }}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 3l12 12M15 3L3 15"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    />
                  </svg>
                </Button>
              )}
            </div>
          </div>
        ))}
        {prices.length < MAX_PRICES && (
          <Button
            variant="dashed"
            className="min-h-16"
            onClick={() =>
              setPrices([
                ...prices,
                {
                  id: Math.max(...prices.map((price) => price.id)) + 1,
                  text: '',
                  isAdded: true,
                },
              ])
            }
          >
            Add another option
          </Button>
        )}
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor="covers">What the price covers</Label>
        <Input
          id="covers"
          maxLength={120}
          placeholder="Flights, house and food"
          autoComplete="off"
          value={covers}
          onChange={(event) => setCovers(event.target.value)}
        />
      </div>

      <div
        className="flex items-center justify-between gap-4"
        role="group"
        aria-labelledby="group-size"
      >
        <span id="group-size" className="font-bold">
          People, including you
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="One fewer"
            focusableWhenDisabled
            disabled={groupSize <= MIN_GROUP}
            onClick={() => setGroupSize(groupSize - 1)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 10h14" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </Button>
          <output className="min-w-[2ch] text-center puffy text-[2.5rem]">
            {groupSize}
          </output>
          <Button
            variant="ghost"
            size="icon"
            aria-label="One more"
            focusableWhenDisabled
            disabled={groupSize >= MAX_GROUP}
            onClick={() => setGroupSize(groupSize + 1)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M3 10h14M10 3v14"
                stroke="currentColor"
                strokeWidth="2.5"
              />
            </svg>
          </Button>
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="organiser">Your name</Label>
        <Input
          id="organiser"
          required
          maxLength={30}
          autoComplete="given-name"
          value={organiserName}
          onChange={(event) => setOrganiserName(event.target.value)}
        />
      </div>

      <div className="grid gap-3">
        <FormError>{error}</FormError>
        <Button type="submit" disabled={isPending} focusableWhenDisabled>
          {isPending ? 'Making your plan…' : 'Make the plan'}
        </Button>
      </div>
    </form>
  )
}
