import { ChevronLeft, ChevronRight, SkipBack } from 'lucide-react'
import { useStudy } from '@/app/providers/StudyProvider'
import { Button } from '@/components/ui/Button'
import { Kbd } from '@/components/ui/Kbd'
import { cn } from '@/lib/cn'
import { useArena } from '../model/ArenaSessionProvider'

/** Previous / primary action / jump controls. `layout="bar"` is the phone variant. */
export function ArenaActions({ layout = 'inline', className }: { layout?: 'inline' | 'bar'; className?: string }) {
  const { state } = useStudy()
  const { session, response, current, check, next, prev, jumpToFirst } = useArena()
  const fiveAdvances = (current?.options.length ?? 4) < 5
  const last = session.index === session.questionIds.length - 1
  const exam = state.mode === 'exam'
  const needsCheck = !exam && !response.checked

  const primaryLabel = needsCheck ? 'Check answer' : last ? (exam ? 'Finish exam' : 'Finish session') : 'Next question'
  const primary = needsCheck ? check : next
  const primaryDisabled = needsCheck && response.selected === null

  if (layout === 'bar') {
    return (
      <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 flex items-center gap-2 border-t border-line bg-canvas px-3 py-2.5 md:hidden">
        <Button size="icon" aria-label="Previous question" onClick={prev} disabled={session.index === 0}>
          <ChevronLeft aria-hidden />
        </Button>
        <Button size="icon" aria-label="Jump to question 1" onClick={jumpToFirst} disabled={session.index === 0}>
          <SkipBack aria-hidden />
        </Button>
        <Button data-arena-primary variant="primary" size="lg" className="flex-1" onClick={primary} disabled={primaryDisabled}>
          {primaryLabel}
          {needsCheck ? null : <ChevronRight aria-hidden />}
        </Button>
      </div>
    )
  }

  return (
    <div className={cn('sticky bottom-0 z-10 mt-6 hidden items-center gap-2 border-t border-line bg-canvas py-3 md:flex', className)}>
      <Button onClick={prev} disabled={session.index === 0} aria-keyshortcuts="ArrowLeft">
        <ChevronLeft aria-hidden />
        Previous
      </Button>
      <Button variant="ghost" onClick={jumpToFirst} disabled={session.index === 0}>
        <SkipBack aria-hidden />
        Jump to Q1
      </Button>
      <div className="flex-1" />
      {needsCheck && response.selected === null ? <span className="mr-2 text-[13px] text-ink-faint">Choose an answer with 1–{current?.options.length ?? 4}</span> : null}
      <Button data-arena-primary variant="primary" size="lg" onClick={primary} disabled={primaryDisabled} aria-keyshortcuts={needsCheck ? 'Enter' : fiveAdvances ? '5 ArrowRight' : 'ArrowRight'}>
        {primaryLabel}
        <Kbd className="border-transparent bg-[color-mix(in_oklch,var(--primary-fg)_16%,transparent)] text-primary-fg">{needsCheck ? '↵' : fiveAdvances ? '5' : '→'}</Kbd>
      </Button>
    </div>
  )
}
