import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

const buttonVariants = cva('ui-button', {
  variants: {
    variant: {
      default: 'ui-button-primary',
      secondary: 'ui-button-secondary',
      outline: 'ui-button-outline',
      ghost: 'ui-button-ghost',
      destructive: 'ui-button-destructive',
      link: 'ui-button-link',
    },
    size: {
      default: 'ui-button-default',
      xs: 'ui-button-compact',
      sm: 'ui-button-compact',
      lg: 'ui-button-large',
      icon: 'ui-button-icon',
      'icon-xs': 'ui-button-icon ui-button-icon-compact',
      'icon-sm': 'ui-button-icon ui-button-icon-compact',
      'icon-lg': 'ui-button-icon',
    },
  },
  defaultVariants: { variant: 'default', size: 'default' },
})

type Props = ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & { loading?: boolean }

function Button({ className, variant = 'default', size = 'default', loading = false, disabled, ...props }: Props) {
  return (
    <ButtonPrimitive
      {...props}
      data-slot="button"
      data-loading={loading || undefined}
      aria-busy={loading || props['aria-busy']}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
    />
  )
}

export { Button, buttonVariants }
