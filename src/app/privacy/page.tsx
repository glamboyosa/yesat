import type { Metadata } from 'next'
import { Column, Shell } from '@/components/shell'

export const metadata: Metadata = { title: 'Privacy' }

const Privacy = () => (
  <Shell>
    <Column>
      <h1 className="puffy text-title">Privacy</h1>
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
          One cookie remembers which plans are yours. If you arrive from a link
          we tagged, such as one in a post, a second cookie remembers the tag
          for 30 days. It lets us count the visits and plans each link brings.
          There are no accounts or ads.
        </p>
        <h2>What we measure</h2>
        <p>
          We count how many plans are made and answered each day. When someone
          opens a tagged link or makes a plan after opening one, we may get an
          email with the tag. For a visit it also gives the page, the country
          and the site the link was on. It never includes your name or your
          plan.
        </p>
        <p>
          Vercel, our host, counts page views without cookies, along with the
          site each visitor came from, their country and their kind of device.
          We remove the private part of a plan’s link from those counts. To stop
          abuse, we keep a scrambled form of your network address for up to a
          day or so.
        </p>
      </div>
    </Column>
  </Shell>
)

export default Privacy
