import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center text-center transition-[scale,translate,box-shadow,background-color] duration-150 ease-out aria-disabled:cursor-progress',
  {
    variants: {
      variant: {
        default: 'chunky bg-primary text-primary-foreground',
        outline: 'chunky border-2 border-primary bg-card',
        dashed: 'border-2 border-dashed border-input active:scale-[0.97]',
        ghost:
          'hover:bg-primary/8 active:scale-[0.97] aria-disabled:cursor-default aria-disabled:opacity-35',
        link: 'justify-self-start underline underline-offset-[0.2em] active:scale-[0.97]',
      },
      size: {
        default: 'min-h-14 rounded-full px-7 puffy text-xl',
        text: 'min-h-11 font-semibold',
        icon: 'size-12 shrink-0 rounded-full',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type Props = ButtonPrimitive.Props & VariantProps<typeof buttonVariants>

const Button = ({ className, variant, size, ...props }: Props) => (
  <ButtonPrimitive
    data-slot="button"
    className={cn(buttonVariants({ variant, size }), className)}
    {...props}
  />
)

export { Button, buttonVariants }
