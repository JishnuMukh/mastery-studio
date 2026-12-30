import { cn } from '@/lib/cn'

/** A T whose stem hooks back round to a full stop: yesterday's misses coming back today. */
export function BrandMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={cn('shrink-0', className)} aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--primary)" />
      <path d="M7 8.6h18M16 8.6v10.8a3.9 3.9 0 0 1-7.8 0" fill="none" stroke="var(--primary-fg)" strokeWidth="2.8" />
      <circle cx="8.2" cy="18.6" r="2.3" fill="oklch(0.74 0.12 78)" />
    </svg>
  )
}

/** The name in the reading face, with the lean on what "test" borrows from "yesterday". */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-serif text-[1.25rem] leading-none tracking-[-0.015em]', className)}>
      Test<span className="italic">erday</span>
    </span>
  )
}
