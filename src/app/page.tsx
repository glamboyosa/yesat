import Link from 'next/link'
import { Demo } from '@/components/demo'
import { Shell } from '@/components/shell'
import { buttonVariants } from '@/components/ui/button'

const FACTS = [
  {
    title: 'What the group sees',
    body: 'Who has answered. Once results open, whether each price works for everyone, for most of you, or for half or fewer.',
  },
  {
    title: 'What the organiser sees',
    body: 'Exactly what the group sees. There is no organiser view of anyone’s answer.',
  },
  {
    title: 'When results open',
    body: 'All at once, after everyone has answered. The organiser can open them early once three people are in. Individual answers are then deleted.',
  },
  {
    title: 'What it can’t hide',
    body: 'In a small group, friends may still guess, and someone who answers twice can work out more. With three or four people we only say whether a price works for everyone.',
  },
]

const Home = () => (
  <Shell>
    <main>
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 gap-14 pt-[clamp(36px,8vh,88px)] min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,440px)] min-[900px]:gap-18">
        <div className="grid grid-cols-1 content-start justify-items-start gap-6.5">
          <h1 className="text-headline condensed">
            Find the price everyone’s a <span className="yes-word">yes</span> at
          </h1>
          <p className="max-w-[34ch] text-xl leading-[1.4]">
            Send your group a few prices. Each person privately taps the most
            they’d pay, and nobody sees anyone’s number.
          </p>
          <Link className={buttonVariants()} href="/new">
            Start a plan
          </Link>
        </div>
        <Demo />
      </div>
      <section
        className="mx-auto mt-[clamp(80px,14vh,140px)] grid w-full max-w-[1120px] grid-cols-1 gap-9 min-[900px]:grid-cols-[1fr_1.6fr] min-[900px]:gap-18"
        aria-labelledby="facts"
      >
        <h2 id="facts" className="text-title condensed">
          Who sees what
        </h2>
        <dl className="border-t-2 border-foreground">
          {FACTS.map((fact) => (
            <div key={fact.title} className="grid gap-1 border-b py-5">
              <dt className="text-xl font-extrabold">{fact.title}</dt>
              <dd className="max-w-[58ch] text-muted-foreground">
                {fact.body}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  </Shell>
)

export default Home
