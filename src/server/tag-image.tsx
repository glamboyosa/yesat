import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

const INK = '#0d0f11'

const YES = '#1fe06a'

export const tagImageSize = { width: 1200, height: 630 }

type Props = { title: string; headline: string; isYes: boolean }

/** The price tag shown when a link is shared. */
export const tagImage = async ({
  title,
  headline,
  isYes,
}: Props): Promise<ImageResponse> => {
  // Three lines fit. Long headlines and wrapped titles need smaller type.
  const isLong = headline.length > 33 || title.length > 38

  // DynaPuff has no dotted Yoruba letters, so Nunito covers those.
  const [dynaPuff, nunito] = await Promise.all(
    ['dynapuff-bold.ttf', 'nunito-black.ttf'].map((file) =>
      readFile(join(process.cwd(), 'assets', file)),
    ),
  )

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: isYes ? YES : '#ebeef0',
        color: INK,
        fontFamily: 'DynaPuff, Nunito',
      }}
    >
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: 1040,
          height: 460,
        }}
      >
        <svg
          width="1040"
          height="460"
          viewBox="0 0 1040 460"
          style={{ position: 'absolute' }}
        >
          <path
            fill="#fff"
            fillRule="evenodd"
            d="M80 0H1040V460H80L0 380V80zM104 202a28 28 0 1 0 0 56 28 28 0 0 0 0-56z"
          />
        </svg>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 26,
            padding: '0 56px 0 190px',
            width: '100%',
            height: '100%',
          }}
        >
          <div style={{ fontSize: 42, lineHeight: 1, opacity: 0.65 }}>
            {title}
          </div>
          <div
            style={{
              fontSize: isLong ? 86 : 112,
              lineHeight: 0.98,
              letterSpacing: -1,
            }}
          >
            {headline}
          </div>
        </div>
      </div>
    </div>,
    {
      ...tagImageSize,
      fonts: [
        { name: 'DynaPuff', data: dynaPuff!, weight: 700 },
        { name: 'Nunito', data: nunito!, weight: 700 },
      ],
    },
  )
}
