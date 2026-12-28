import type { ComponentProps } from 'react'
import { Input as InputPrimitive } from '@base-ui/react/input'
import { cn } from '@/lib/utils'

export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
  <InputPrimitive
    data-slot="input"
    className={cn(
      'field min-h-16 w-full min-w-0 rounded-[22px] border-2 border-primary bg-card px-5 puffy text-xl leading-normal placeholder:text-input',
      className,
    )}
    {...props}
  />
)
