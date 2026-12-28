import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Label = ({ className, ...props }: ComponentProps<'label'>) => (
  <label data-slot="label" className={cn('font-bold', className)} {...props} />
)
