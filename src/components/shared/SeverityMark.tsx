import type { TrapSeverity } from '@/types/deck'
import { cn } from '@/lib/cn'

const meta: Record<TrapSeverity, { level: number; label: string; tone: string }> = {
  critical: { level: 3, label: 'Critical', tone: 'bg-danger' },
  high: { level: 2, label: 'High', tone: 'bg-caution' },
  moderate: { level: 1, label: 'Moderate', tone: 'bg-ink-faint' },
}

export function SeverityMark({ severity, className }: { severity: TrapSeverity; className?: string }) {
  const m = meta[severity]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted', className)}>
      <span className="flex gap-[3px]" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn('size-[7px] rotate-45 rounded-[1.5px]', n <= m.level ? m.tone : 'bg-line-strong')} />
        ))}
      </span>
      {m.label}
    </span>
  )
}

export const severityRank: Record<TrapSeverity, number> = { critical: 0, high: 1, moderate: 2 }
