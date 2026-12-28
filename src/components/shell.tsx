import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { TagMark } from './tag-mark'

type Props = { children: ReactNode; yes?: boolean; action?: 'new' | 'none' }

const NAV_LINK =
  'inline-flex min-h-11 items-center px-3 font-semibold whitespace-nowrap max-[359px]:px-2'

export const Shell = ({ children, yes = false, action = 'new' }: Props) => (
  <div
    className={cn(
      'flex min-h-dvh flex-col pr-[max(20px,env(safe-area-inset-right))] pb-[calc(32px+env(safe-area-inset-bottom,0px))] pl-[max(20px,env(safe-area-inset-left))]',
      yes && 'flood',
    )}
  >
    <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 pt-[calc(16px+env(safe-area-inset-top,0px))]">
      <Link
        className="inline-flex min-h-11 items-center gap-[9px] puffy text-[1.625rem] whitespace-nowrap max-[359px]:[&_svg]:hidden"
        href="/"
      >
        {yes ? null : <TagMark />}
        Yes At
      </Link>
      <nav aria-label="Main" className="-mr-3 flex gap-1 max-[359px]:-mr-2">
        <Link className={NAV_LINK} href="/plans">
          My plans
        </Link>
        {action === 'new' && (
          <Link className={NAV_LINK} href="/new">
            New plan
          </Link>
        )}
      </nav>
    </header>
    {children}
    <footer className="mx-auto mt-auto flex w-full max-w-[1120px] flex-wrap gap-x-5 gap-y-1 pt-18 text-[0.9375rem] underline underline-offset-[0.2em]">
      <Link className="py-2.5" href="/privacy">
        Privacy
      </Link>
      <a
        className="py-2.5"
        href="https://www.glamboyosa.xyz/"
        target="_blank"
        rel="noopener"
      >
        Made by Osa<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </footer>
  </div>
)

export const Column = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto grid w-full max-w-[480px] grid-cols-1 gap-8 pt-[clamp(28px,6vh,56px)]">
    {children}
  </main>
)
