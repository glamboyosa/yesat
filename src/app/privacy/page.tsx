import type { Metadata } from 'next'
import { Column, Shell } from '@/components/shell'

export const metadata: Metadata = { title: 'Privacy' }

const Privacy = () => (
  <Shell>
    <Column>
      <h1 className="text-title condensed">Privacy</h1>
      <div className="grid gap-4 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold">
        <h2>Your number</h2>
        <p>
          No screen shows your limit to anyone else, including the organiser.
          When results open, we work out which prices suit the group and delete
          every individual limit from the live database in the same step. Our
          database host may keep short-term restore history for a while after
          that.
        </p>
        <p>
          We can’t stop friends from guessing. If a price doesn’t work for
          everyone and only one person seems likely, people may draw their own
          conclusions. Someone who answers more than once under different names
          can work out more.
        </p>
        <h2>What we keep</h2>
        <p>
          The plan, its prices, the names people type in and who has answered.
          Anyone with the plan’s link can see those. Plans are deleted 30 days
          after results open, or 90 days after they were made if results never
          open.
        </p>
        <p>
          If you ask for a notification, we keep the address your browser gives
          us for it, and delete it when results open or the plan is deleted.
        </p>
        <h2>Cookies</h2>
        <p>
          One cookie remembers which plans are yours. There are no accounts, ads
          or tracking cookies. To stop abuse, we keep a scrambled form of your
          network address for up to a day or so. We also count how many plans
          are made and answered each day, and how many visits and plans each
          tagged link brings. The tag stays in your browser until you close the
          tab, and we don’t record who used it.
        </p>
      </div>
    </Column>
  </Shell>
)

export default Privacy
