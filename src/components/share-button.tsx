'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

type Props = { path: string; text: string; label: string; quiet?: boolean }

export const ShareButton = ({ path, text, label, quiet = false }: Props) => {
  const [status, setStatus] = useState('')

  const share = async () => {
    const url = new URL(path, window.location.origin).href

    if ('share' in navigator) {
      try {
        await navigator.share({ text, url })

        return
      } catch (error) {
        // Closing the share sheet is a choice. Anything else falls back to copying.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(`${text} ${url}`)
      setStatus('Copied')
      setTimeout(() => setStatus(''), 2000)
    } catch {
      setStatus(url)
    }
  }

  return (
    <>
      <Button variant={quiet ? 'outline' : 'default'} onClick={share}>
        {status === 'Copied' ? 'Copied' : label}
      </Button>
      <span
        role="status"
        className={status.startsWith('http') ? 'wrap-anywhere' : 'sr-only'}
      >
        {status}
      </span>
    </>
  )
}
