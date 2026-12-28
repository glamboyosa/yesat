import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center text-center transition-[scale,background-color] duration-150 ease-out active:scale-[0.97] aria-disabled:cursor-progress',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/85',
        outline: 'inset-ring-2 inset-ring-primary hover:bg-primary/7',
        dashed: 'border-2 border-dashed border-input',
        ghost:
          'hover:bg-primary/8 aria-disabled:cursor-default aria-disabled:opacity-35',
        link: 'justify-self-start underline underline-offset-[0.2em]',
      },
      size: {
        default: 'min-h-14 rounded-md px-6.5 text-lg font-bold',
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
