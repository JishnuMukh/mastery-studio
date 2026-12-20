import type { Difficulty } from '@/types/deck'
import { cn } from '@/lib/cn'

const levels: Record<Difficulty, number> = { foundational: 1, intermediate: 2, advanced: 3 }
const labels: Record<Difficulty, string> = { foundational: 'Foundational', intermediate: 'Intermediate', advanced: 'Advanced' }

export function DifficultyMark({ difficulty, showLabel = true, className }: { difficulty: Difficulty; showLabel?: boolean; className?: string }) {
  const level = levels[difficulty]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs text-ink-muted', className)} title={`${labels[difficulty]} difficulty`}>
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn('w-[3px] rounded-[1px]', n <= level ? 'bg-ink-muted' : 'bg-line-strong')} style={{ height: 4 + n * 2.5 }} />
        ))}
      </span>
      {showLabel ? labels[difficulty] : <span className="sr-only">{labels[difficulty]}</span>}
    </span>
  )
}
