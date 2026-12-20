import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Small, honest label for anything showing demonstration data. */
export function SampleNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('inline-flex items-center gap-2 text-xs text-ink-faint', className)}>
      <span className="shrink-0 whitespace-nowrap rounded-[4px] border border-dashed border-line-strong px-1.5 py-px font-medium text-ink-muted">Sample data</span>
      {children}
    </p>
  )
}
