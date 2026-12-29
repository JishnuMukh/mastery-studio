import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger'
type Size = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm'

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-primary-fg hover:bg-primary-hover',
  secondary:
    'border border-line bg-surface text-ink shadow-[0_1px_0_var(--line)] hover:border-line-strong hover:bg-surface-raised',
  ghost: 'text-ink-muted hover:bg-recessed hover:text-ink',
  accent: 'bg-accent text-white hover:brightness-110 dark:text-[oklch(0.18_0.01_266)]',
  danger: 'border border-danger-line bg-danger-soft text-danger hover:border-danger',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 pointer-coarse:min-h-11 px-2.5 text-[0.8125rem] gap-1.5',
  md: 'h-9 pointer-coarse:min-h-11 px-3.5 text-sm gap-2',
  lg: 'h-11 px-5 text-[0.9375rem] gap-2',
  icon: 'size-9 pointer-coarse:size-11',
  'icon-sm': 'size-8 pointer-coarse:size-11',
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant
  size?: Size
}

export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-md font-medium whitespace-nowrap',
        'transition-[background-color,border-color,color,transform,filter] duration-150 ease-out',
        'active:translate-y-px active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45',
        '[&_svg]:size-4 [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
