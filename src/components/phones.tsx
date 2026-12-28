'use client'

import { useState } from 'react'
import { TagString } from './tag-string'

const PHONES = [
  { id: 'guest', label: 'Tolu’s phone' },
  { id: 'organiser', label: 'The organiser’s phone' },
] as const

type Phone = (typeof PHONES)[number]['id']

/** Swaps between two people's screens to show that only a button differs. */
export const Phones = () => {
  const [phone, setPhone] = useState<Phone>('guest')
  const isOrganiser = phone === 'organiser'

  return (
    <section
      className="mx-auto mt-[clamp(88px,14vh,150px)] grid w-full max-w-[1120px] grid-cols-1 items-center gap-10 rounded-[36px] bg-primary px-5 py-10 text-primary-foreground min-[900px]:grid-cols-2 min-[900px]:gap-16 min-[900px]:p-16"
      aria-labelledby="peek"
    >
      <div className="grid justify-items-start gap-6">
        <h2 id="peek" className="puffy text-title">
          The organiser can’t peek
        </h2>
        <p className="max-w-[36ch] text-xl leading-[1.4]">
          They see who has answered, like everyone else. All they get is a
          button to open results early.
        </p>
        <fieldset className="flex flex-wrap gap-2.5">
          <legend className="sr-only">Whose phone to look at</legend>
          {PHONES.map(({ id, label }) => (
            <label
              key={id}
              className="inline-flex min-h-12 items-center rounded-full px-5 puffy text-lg inset-ring-2 inset-ring-primary-foreground/45 transition-[scale,background-color,color] duration-150 ease-out active:scale-[0.97] has-checked:bg-card has-checked:text-card-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-primary-foreground"
            >
              <input
                className="sr-only"
                type="radio"
                name="phone"
                checked={phone === id}
                onChange={() => setPhone(id)}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <div
        className="mx-auto grid w-full max-w-[400px] content-start gap-6 rounded-[32px] bg-background px-4 pt-8 pb-6 text-foreground select-none"
        role="img"
        aria-label={
          isOrganiser
            ? 'The organiser sees that Tolu, Maya and Jess have answered, and a button to open results.'
            : 'Tolu sees that Tolu, Maya and Jess have answered.'
        }
      >
        <p className="puffy text-subtitle">3 of 4 sealed</p>
        {/* A new key hangs the tags again. */}
        <TagString key={phone} names={['Tolu', 'Maya', 'Jess']} groupSize={4} />
        <div className="grid min-h-14">
          {isOrganiser && (
            <span className="chunky grid animate-rise place-items-center rounded-full bg-primary puffy text-xl text-primary-foreground">
              Open results now
            </span>
          )}
        </div>
      </div>
    </section>
  )
}
