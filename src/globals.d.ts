import 'react'
import type { InstallEvent } from '@/components/install'

declare module 'react' {
  interface CSSProperties {
    [custom: `--${string}`]: string | number
  }
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallEvent
  }
}
