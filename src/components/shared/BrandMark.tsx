import { cn } from '@/lib/cn'

/** Quadrant mark: two axes and an arc, an instrument for measuring progress. */
export function BrandMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={cn('shrink-0', className)} aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--primary)" />
      <path d="M8 24V8h16" fill="none" stroke="var(--primary-fg)" strokeWidth="2.4" />
      <path d="M8 24A16 16 0 0 1 24 8" fill="none" stroke="oklch(0.74 0.12 78)" strokeWidth="2.4" />
      <circle cx="24" cy="24" r="2.6" fill="var(--primary-fg)" />
    </svg>
  )
}
