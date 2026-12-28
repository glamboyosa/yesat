import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { Column, Shell } from '@/components/shell'
import { currencyFor } from '@/lib/money'
import { NewPlanForm } from './form'

export const metadata: Metadata = { title: 'New plan' }

const NewPlan = async () => (
  <Shell action="none">
    <Column>
      <h1 className="text-title condensed">What are you planning?</h1>
      <NewPlanForm
        initialCurrency={currencyFor(
          (await headers()).get('x-vercel-ip-country'),
        )}
      />
    </Column>
  </Shell>
)

export default NewPlan
