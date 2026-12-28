import type { Metadata } from 'next'
import Link from 'next/link'
import { Demo } from '@/components/demo'
import { Garland } from '@/components/garland'
import { Install } from '@/components/install'
import { Phones } from '@/components/phones'
import { Shell } from '@/components/shell'
import { buttonVariants } from '@/components/ui/button'

const video = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3040'}/share.mp4`

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: {
    siteName: 'Yes At',
    type: 'website',
    url: '/',
    videos: [
      {
        url: video,
        secureUrl: video,
        type: 'video/mp4',
        width: 1200,
        height: 630,
      },
    ],
  },
}

const QUESTIONS = [
  {
    question: 'Will anyone see my number?',
    answer:
      'No. The group only sees that you’ve answered. When results open, every individual answer is deleted.',
  },
  {
    question: 'What do we see at the end?',
    answer:
      'Whether each price works for everyone, for most of you, or for half or fewer. With three or four people, we only say whether it works for everyone.',
  },
  {
    question: 'Could my friends still guess?',
    answer:
      'Sometimes. If a price fails in a small group, people may have a hunch about who. Someone who answers twice under different names can also work out more than they should, so look out for names you don’t know.',
  },
  {
    question: 'When do results open?',
    answer:
      'As soon as everyone has answered. The organiser can open them early once three people are in.',
  },
  {
    question: 'Can I change my mind?',
    answer: 'Yes, as often as you like until results open.',
  },
  {
    question: 'Do my friends need an account?',
    answer: 'No. They open the link, type a name and tap a price.',
  },
  {
    question: 'Is there an app?',
    answer:
      'Yes. It installs from your browser, on iPhone, Android or a computer, with no app store. You don’t need it to answer a friend’s plan.',
  },
  {
    question: 'Does Yes At collect the money?',
    answer:
      'No. It finds the price, and it’s free. Paying is up to your group.',
  },
  {
    question: 'How big can the group be?',
    answer: 'Anywhere from 3 to 30 people.',
  },
]

const Home = () => (
  <Shell>
    <main>
      <Garland />
      <div className="mx-auto grid max-w-[940px] justify-items-center gap-7 pt-6 text-center">
        <h1 className="puffy text-headline">
          Find the price everyone’s a <span className="yes-word">yes</span> at
        </h1>
        <p className="max-w-[36ch] text-xl leading-[1.4] text-balance">
          Send your group a few prices. Each person privately taps the most
          they’d pay, and nobody sees anyone’s number.
        </p>
        <Link className={buttonVariants()} href="/new">
          Start a plan
        </Link>
      </div>
      <Demo />
      <Phones />
      <div className="mt-[clamp(88px,14vh,150px)] empty:hidden">
        <Install />
      </div>
      <section
        className="mx-auto mt-[clamp(88px,14vh,150px)] grid w-full max-w-[760px] grid-cols-1 gap-9"
        aria-labelledby="questions"
      >
        <h2 id="questions" className="text-center puffy text-title">
          Fair questions
        </h2>
        <div className="grid gap-3">
          {QUESTIONS.map(({ question, answer }) => (
            <details
              key={question}
              className="faq group rounded-[26px] bg-card transition-[rotate] duration-200 ease-out hover:not-open:odd:rotate-[-0.8deg] hover:not-open:even:rotate-[0.8deg]"
            >
              <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-4 rounded-[26px] py-3.5 pr-4 pl-6 puffy text-[1.375rem] select-none [&::-webkit-details-marker]:hidden">
                {question}
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-background transition-[rotate,background-color,color] duration-250 ease-out group-open:rotate-[135deg] group-open:bg-primary group-open:text-primary-foreground"
                  aria-hidden="true"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16">
                    <path
                      d="M8 2v12M2 8h12"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </summary>
              <p className="max-w-[56ch] pr-6 pb-6 pl-6 text-lg">{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="mx-auto mt-[clamp(88px,14vh,150px)] grid w-full max-w-[1120px] justify-items-center gap-8 rounded-[36px] bg-card px-6 py-16 text-center min-[900px]:py-24">
        <h2 className="puffy text-title">What’s your group planning?</h2>
        <Link className={buttonVariants()} href="/new">
          Start a plan
        </Link>
      </section>
    </main>
  </Shell>
)

export default Home
