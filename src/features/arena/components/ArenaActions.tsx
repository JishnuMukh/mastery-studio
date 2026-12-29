import { ChevronLeft, ChevronRight, SkipBack } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { Button } from '@/components/ui/Button'
import { Kbd } from '@/components/ui/Kbd'
import { cn } from '@/lib/cn'
import type { Confidence } from '@/types/progress'
import { useArena } from '../model/ArenaSessionProvider'
import { CHIPS, STRIKES } from '../model/session'

/** Wager: naming your confidence is what checks the answer. */
function Stakes({ compact }: { compact?: boolean }) {
  const { response, check } = useArena()
  return (
    <div role="group" aria-label="How sure are you?" className={cn('flex gap-2', compact ? 'flex-1' : 'w-[22rem] min-w-0 shrink')}>
      {([1, 2, 3] as Confidence[]).map((c) => {
        const { label, key, right, wrong } = CHIPS[c]
        return (
          <button
            key={c}
            type="button"
            data-arena-primary
            disabled={response.selected === null}
            aria-keyshortcuts={key}
            onClick={() => check(c)}
            className={cn(
              'flex h-12 flex-col items-center justify-center rounded-md border border-pigment-line bg-pigment-soft px-3 leading-tight transition-[border-color,background-color,transform] hover:border-pigment active:scale-[0.98] disabled:opacity-45',
              'min-w-20 flex-1',
            )}
          >
            <span className="text-[0.8125rem] font-semibold text-ink">{label}</span>
            <span className="text-[0.75rem] text-ink-muted tabular">
              +{right}
              {wrong ? ` or −${-wrong}` : ' or 0'}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Previous / primary action / jump controls. `layout="bar"` is the phone variant. */
export function ArenaActions({ layout = 'inline', className }: { layout?: 'inline' | 'bar'; className?: string }) {
  const { state } = useStudy()
  const { session, response, current, check, next, prev, jumpToFirst, misses } = useArena()
  const fiveAdvances = (current?.options.length ?? 4) < 5
  const knockedOut = session.mode === 'gauntlet' && misses >= STRIKES
  const last = knockedOut || session.index === session.questionIds.length - 1
  const exam = state.mode === 'exam'
  const needsCheck = !exam && !response.checked && !knockedOut

  const primaryLabel = needsCheck ? 'Check answer' : last ? (exam ? 'Finish exam' : knockedOut ? 'See your score' : 'Finish') : 'Next question'
  const primary = needsCheck ? () => check() : next
  const staking = needsCheck && session.mode === 'wager'
  const primaryDisabled = needsCheck && response.selected === null

  const row = useRef<HTMLDivElement>(null)
  // Naming a stake removes the button that was pressed; carry the focus on to the next step.
  useEffect(() => {
    if (!response.checked || session.mode !== 'wager' || document.activeElement !== document.body) return
    const button = row.current?.querySelector<HTMLButtonElement>('[data-arena-primary]')
    if (button?.offsetParent || button?.getClientRects().length) button.focus({ preventScroll: true })
  }, [response.checked])

  if (layout === 'bar') {
    return (
      <div ref={row} className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 flex items-center gap-2 border-t border-line bg-canvas px-3 py-2.5 md:hidden">
        <Button size="icon" aria-label="Previous question" onClick={prev} disabled={session.index === 0}>
          <ChevronLeft aria-hidden />
        </Button>
        {staking ? null : (
          <Button size="icon" aria-label="Jump to question 1" onClick={jumpToFirst} disabled={session.index === 0}>
            <SkipBack aria-hidden />
          </Button>
        )}
        {staking ? (
          <Stakes compact />
        ) : (
          <Button data-arena-primary variant="primary" size="lg" className="flex-1" onClick={primary} disabled={primaryDisabled}>
            {primaryLabel}
            {needsCheck ? null : <ChevronRight aria-hidden />}
          </Button>
        )}
      </div>
    )
  }

  const hint = needsCheck && response.selected === null ? (staking ? 'Pick an answer, then say how sure you are' : `Choose an answer with 1–${current?.options.length ?? 4}`) : null
  return (
    <div ref={row} className={cn('sticky bottom-0 z-10 mt-6 hidden items-center gap-2 border-t border-line bg-canvas py-3 md:flex', className)}>
      <Button onClick={prev} disabled={session.index === 0} aria-keyshortcuts="ArrowLeft">
        <ChevronLeft aria-hidden />
        Previous
      </Button>
      {staking ? null : (
        <Button variant="ghost" onClick={jumpToFirst} disabled={session.index === 0}>
          <SkipBack aria-hidden />
          Jump to Q1
        </Button>
      )}
      <div className="flex-1" />
      {hint ? <span className={cn('mr-2 text-[0.8125rem] text-ink-muted', staking && 'max-w-[15ch] text-right leading-snug max-lg:sr-only')}>{hint}</span> : null}
      {staking ? <Stakes /> : (
      <Button data-arena-primary variant="primary" size="lg" onClick={primary} disabled={primaryDisabled} aria-keyshortcuts={needsCheck ? 'Enter' : fiveAdvances ? '5 ArrowRight' : 'ArrowRight'}>
        {primaryLabel}
        <Kbd className="border-transparent bg-[color-mix(in_oklch,var(--primary-fg)_16%,transparent)] text-primary-fg">{needsCheck ? '↵' : fiveAdvances ? '5' : '→'}</Kbd>
      </Button>
      )}
    </div>
  )
}
