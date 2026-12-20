import type { ChallengeStatus } from '@/types/progress'
import { cn } from '@/lib/cn'

export const statusLabel: Record<ChallengeStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  'needs-work': 'Needs work',
  partial: 'Partly there',
  solid: 'Solid',
}

/** Small drawn status glyph; colour plus shape so it never relies on colour alone. */
export function ChallengeStatusIcon({ status, className }: { status: ChallengeStatus; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cn('size-4 shrink-0', className)} role="img" aria-label={statusLabel[status]}>
      {status === 'not-started' ? <circle cx="8" cy="8" r="6" fill="none" stroke="var(--line-strong)" strokeWidth="1.5" /> : null}
      {status === 'in-progress' ? (
        <>
          <circle cx="8" cy="8" r="6" fill="none" stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="2.4 2.2" />
          <path d="M8 4.5a3.5 3.5 0 0 1 0 7Z" fill="var(--ink-muted)" />
        </>
      ) : null}
      {status === 'needs-work' ? (
        <>
          <circle cx="8" cy="8" r="6" fill="none" stroke="var(--danger)" strokeWidth="1.5" />
          <path d="M8 5v3.5" stroke="var(--danger)" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="8" cy="11" r="0.9" fill="var(--danger)" />
        </>
      ) : null}
      {status === 'partial' ? (
        <>
          <circle cx="8" cy="8" r="6" fill="none" stroke="var(--caution)" strokeWidth="1.5" />
          <path d="M8 2a6 6 0 0 1 0 12Z" fill="var(--caution)" />
        </>
      ) : null}
      {status === 'solid' ? (
        <>
          <circle cx="8" cy="8" r="6.75" fill="var(--success)" />
          <path d="m5.2 8.2 1.9 1.9 3.7-4" fill="none" stroke="var(--surface)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}
    </svg>
  )
}
