import { Bookmark } from 'lucide-react'
import { motion } from 'motion/react'
import { useStudy } from '@/app/providers/StudyProvider'
import { Button } from '@/components/ui/Button'
import { Tip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'
import { pad2 } from '@/lib/format'
import { useArena } from '../model/ArenaSessionProvider'
import { ChipCount, RunMeter, Strikes } from './RunMeter'
import { ProgressRuler } from './ProgressRuler'
import { QuestionTimer } from './QuestionTimer'

/** Sticky instrument row: position, ruler, timer and bookmark. */
export function SessionStrip() {
  const { state, toggleQuestionBookmark } = useStudy()
  const { session, current } = useArena()
  const total = session.questionIds.length
  const done = session.completedAt !== null
  const bookmarked = current ? state.bookmarkedQuestions.includes(current.id) : false

  return (
    <div className="sticky top-14 z-10 border-b border-line bg-canvas">
      <div className="mx-auto flex h-14 max-w-[76rem] items-center gap-2.5 px-4 sm:gap-6 lg:px-10">
        <p className="shrink-0 font-mono text-sm tabular" aria-live="polite">
          {done ? (
            <span className="font-sans font-medium">Session complete</span>
          ) : (
            <>
              <span className="sr-only">Question </span>
              <span className="font-semibold text-ink">{pad2(session.index + 1)}</span>
              {session.mode === 'gauntlet' ? null : <span className="text-ink-faint"> / {pad2(total)}</span>}
            </>
          )}
        </p>
        <ProgressRuler className={cn('flex-1', session.mode === 'gauntlet' && 'invisible sm:visible')} />
        {session.mode === 'gauntlet' ? <Strikes /> : session.mode === 'wager' ? <ChipCount /> : null}
        {done ? null : <RunMeter />}
        {done ? null : (
          <>
        <div className="hidden sm:block">
          <QuestionTimer />
        </div>
        <Tip label={bookmarked ? 'Remove bookmark (B)' : 'Bookmark question (B)'}>
          <Button
            variant="ghost"
            size="icon"
            disabled={!current}
            aria-pressed={bookmarked}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
            aria-keyshortcuts="B"
            onClick={() => current && toggleQuestionBookmark(current.id)}
            className={cn(bookmarked && 'text-ink')}
          >
            <motion.span key={String(bookmarked)} initial={bookmarked ? { scale: 0.6 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} className="grid">
              <Bookmark className={cn(bookmarked && 'fill-current')} aria-hidden />
            </motion.span>
          </Button>
        </Tip>
          </>
        )}
      </div>
    </div>
  )
}
