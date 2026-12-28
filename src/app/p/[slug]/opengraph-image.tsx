import { formatMoney } from '@/lib/money'
import { bestPrice, yesHeadline } from '@/lib/results'
import { getPlan } from '@/server/plans'
import { tagImage, tagImageSize } from '@/server/tag-image'

export const size = tagImageSize

export const contentType = 'image/png'

export const alt = 'A price tag for this plan'

const Image = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const plan = await getPlan((await params).slug, null)
  const best = plan?.results ? bestPrice(plan.results) : null

  return tagImage({
    title: plan?.title ?? 'Yes At',
    headline:
      plan && best !== null
        ? `${yesHeadline(plan.names.length, plan.groupSize)} ${formatMoney(best, plan.currency)}`
        : 'What’s the most you’d pay?',
    isYes: best !== null,
  })
}

export default Image
