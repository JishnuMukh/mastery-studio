import { Check, Minus, RotateCcw, SkipBack, X } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatClock, formatPercent, pad2 } from '@/lib/format'
import { useArena } from '../model/ArenaSessionProvider'
import { markFor, responseFor, summarize } from '../model/session'

/** End-of-session report with per-topic breakdown and a review list. */
export function SessionSummary() {
  const { deck } = useStudy()
  const { session, questions, questionMap, goTo, jumpToFirst, restart } = useArena()
  const summary = summarize(session, questionMap, session.completedAt ?? Date.now())
  const skipped = summary.total - summary.answered

  const byTopic = deck.topics
    .map((t) => {
      const qs = questions.filter((q) => q.topicId === t.id)
      const answered = qs.filter((q) => responseFor(session, q.id).checked)
      const correct = answered.filter((q) => responseFor(session, q.id).selected === q.answerIndex)
      return { topic: t, total: qs.length, answered: answered.length, correct: correct.length }
    })
    .filter((r) => r.total > 0)

  return (
    <motion.section
      aria-labelledby="summary-heading"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
    >
      <p className="text-[13px] font-medium text-ink-muted">Session complete</p>
      <h2 id="summary-heading" className="mt-2 font-serif text-[4.5rem] leading-none tracking-[-0.02em] tabular" style={{ fontVariationSettings: '"opsz" 72' }}>
        {summary.correct}
        <span className="text-ink-faint">/{summary.total}</span>
        <span className="sr-only"> correct</span>
      </h2>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
        {[
          ['Accuracy', summary.answered ? formatPercent(summary.accuracy) : '—'],
          ['Total time', formatClock(summary.totalMs)],
          ['Average pace', summary.total ? `${Math.round(summary.totalMs / 1000 / summary.total)} s` : '—'],
          ['Skipped', String(skipped)],
        ].map(([k, v]) => (
          <div key={k} className="bg-surface px-4 py-3">
            <dt className="text-xs text-ink-muted">{k}</dt>
            <dd className="mt-0.5 font-mono text-lg font-medium tabular">{v}</dd>
          </div>
        ))}
      </dl>

      {byTopic.length > 1 ? (
        <section className="mt-9" aria-labelledby="by-topic">
          <h3 id="by-topic" className="text-[13px] font-semibold">
            By topic
          </h3>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {byTopic.map(({ topic, total, correct }) => (
              <li key={topic.id} className={cn('flex items-center gap-3 py-3', `accent-${topic.accent}`)}>
                <TopicEmblem topic={topic} size={28} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{topic.name}</span>
                <span className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-recessed-strong sm:block" aria-hidden>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(correct / total) * 100}%` }} />
                </span>
                <span className="w-12 text-right font-mono text-sm tabular">
                  {correct}/{total}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-9" aria-labelledby="review-list">
        <h3 id="review-list" className="text-[13px] font-semibold">
          Review answers
        </h3>
        <ol className="mt-3 divide-y divide-line border-y border-line">
          {session.questionIds.map((id, i) => {
            const q = questionMap.get(id)
            const r = responseFor(session, id)
            const mark = markFor(r, q)
            return (
              <li key={id}>
                <button type="button" onClick={() => goTo(i)} className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-recessed/60">
                  <span className="w-7 font-mono text-xs text-ink-faint tabular">{pad2(i + 1)}</span>
                  <span
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3',
                      mark === 'correct' ? 'bg-success-soft text-success' : mark === 'incorrect' ? 'bg-danger-soft text-danger' : 'bg-recessed text-ink-faint',
                    )}
                  >
                    {mark === 'correct' ? <Check aria-label="Correct" /> : mark === 'incorrect' ? <X aria-label="Incorrect" /> : <Minus aria-label="Skipped" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">{q?.prompt}</span>
                  <span className="hidden font-mono text-xs text-ink-faint tabular sm:inline">{formatClock(r.elapsedMs)}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </section>

      <div className="mt-8 flex flex-wrap gap-2">
        <Button variant="primary" size="lg" onClick={jumpToFirst}>
          <SkipBack aria-hidden />
          Review from Q1
        </Button>
        <Button size="lg" onClick={restart}>
          <RotateCcw aria-hidden />
          Restart session
        </Button>
        <Link to="/mastery" className="inline-flex h-11 items-center rounded-md px-4 text-[15px] font-medium text-ink-muted transition-colors hover:bg-recessed hover:text-ink">
          Open Mastery Radar
        </Link>
      </div>
    </motion.section>
  )
}
