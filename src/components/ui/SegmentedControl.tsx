import { motion } from 'motion/react'
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface SegmentOption<T extends string> {
  value: T
  label: ReactNode
  /** Accessible name when the label is visual only. */
  ariaLabel?: string
  title?: string
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  size?: 'sm' | 'md'
  /** Fill the available width with equal segments. */
  stretch?: boolean
  className?: string
}

/**
 * Radio-group semantics with roving focus. Arrow keys move the choice,
 * so the control is marked `data-keys-local` to keep global shortcuts out.
 */
export function SegmentedControl<T extends string>({ options, value, onChange, label, size = 'md', stretch, className }: SegmentedControlProps<T>) {
  const id = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!delta) return
    event.preventDefault()
    const current = options.findIndex((o) => o.value === value)
    const next = current < 0 ? 0 : (current + delta + options.length) % options.length
    const option = options[next]
    if (!option) return
    onChange(option.value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-keys-local
      onKeyDown={onKeyDown}
      className={cn('relative inline-flex items-center gap-0.5 rounded-lg border border-line bg-recessed p-0.5', stretch && 'flex w-full', className)}
    >
      {options.map((option, i) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            title={option.title}
            // With nothing selected the first option keeps the group reachable by Tab.
            tabIndex={selected || (i === 0 && !options.some((o) => o.value === value)) ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex min-w-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors duration-150',
              stretch && 'flex-1',
              size === 'sm' ? 'h-7 px-2.5 text-[0.8125rem] pointer-coarse:h-10' : 'h-8 px-3 text-[0.8125rem] pointer-coarse:h-10',
              selected ? 'text-ink' : 'text-ink-muted hover:text-ink',
            )}
          >
            {selected ? (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-md border border-line bg-surface-raised shadow-[0_1px_2px_oklch(0.2_0.01_70/0.06)]"
                transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.7 }}
              />
            ) : null}
            <span className="relative z-10 inline-flex min-w-0 items-center gap-1.5">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
