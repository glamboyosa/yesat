import type { ComponentProps } from 'react'
import { Input as InputPrimitive } from '@base-ui/react/input'
import { cn } from '@/lib/utils'

export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
  <InputPrimitive
    data-slot="input"
    className={cn(
      'min-h-14 w-full min-w-0 rounded-md border-[1.5px] border-input bg-card px-4 text-lg placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-offset-0',
      className,
    )}
    {...props}
  />
)
