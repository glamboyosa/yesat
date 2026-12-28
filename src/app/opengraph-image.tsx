import { tagImage, tagImageSize } from '@/server/tag-image'

export const size = tagImageSize

export const contentType = 'image/png'

export const alt = 'Yes At: find the price everyone’s a yes at'

const Image = () =>
  tagImage({
    title: 'Yes At',
    headline: 'Find the price everyone’s a yes at',
    isYes: true,
  })

export default Image
