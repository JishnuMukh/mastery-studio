import { ArrowRight, Check, ClipboardCopy, Minus, RotateCcw, Trophy, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useCountUp } from '@/features/rewards/components/InkCounter'
import { Tomorrow } from '@/features/rewards/components/Tomorrow'
import { SealPress } from '@/features/rewards/components/SealPress'
import { describeEvent } from '@/features/rewards/describe'
import { kindLabel, levelFor, rankFor, type AwardKind } from '@/features/rewards/model/ink'
import { streakOf, type RewardEvent } from '@/features/rewards/model/state'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { cn } from '@/lib/cn'
import { formatClock, formatPercent, pad2 } from '@/lib/format'
import { modeMeta } from '../model/modes'
import { useArena } from '../model/ArenaSessionProvider'
import { markFor, responseFor, summarize } from '../model/session'

const KIND_ORDER: AwardKind[] = ['nemesis', 'fixed', 'remembered', 'new', 'won-back', 'early', 'repeat', 'miss']

/** End of a session: what you scored, what it earned, and the best next step. */
export function SessionSummary() {
  const { deck } = useStudy()
  const { state } = useRewards()
  const { session, questions, questionMap, goTo, restart, start, score, chips, ledger } = useArena()
  const navigate = useNavigate()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const at = document.activeElement
    if (!at || at === document.body) heading.current?.focus({ preventScroll: true })
  }, [])
  const notify = useToast()
  const summary = summarize(session, questionMap, session.completedAt ?? Date.now())
  const skipped = summary.total - summary.answered
  const gauntlet = session.mode === 'gauntlet'
  const wager = session.mode === 'wager'
  // A gauntlet that ended early never showed its last questions, so they are not part of the result.
  const shownIds = gauntlet ? session.questionIds.filter((id) => responseFor(session, id).checked) : session.questionIds
  const missedIds = shownIds.filter((id) => markFor(responseFor(session, id), questionMap.get(id)) === 'incorrect')

  const byTopic = deck.topics
    .map((t) => {
      const qs = questions.filter((q) => q.topicId === t.id && shownIds.includes(q.id))
      const correct = qs.filter((q) => responseFor(session, q.id).checked && responseFor(session, q.id).selected === q.answerIndex)
      return { topic: t, total: qs.length, correct: correct.length }
    })
    .filter((r) => r.total > 0)

  async function copyResult() {
    const squares = shownIds.map((id) => ({ correct: '🟦', incorrect: '🟧', selected: '⬜', unanswered: '⬜' })[markFor(responseFor(session, id), questionMap.get(id))]).join('')
    const text = `${deck.title}: ${modeMeta[session.mode].label}\n${summary.correct}/${shownIds.length}\n${squares.match(/.{1,10}/gu)?.join('\n') ?? ''}`
    try {
      await navigator.clipboard.writeText(text)
      notify('Result copied')
    } catch {
      notify('Copying is blocked in this browser', 'info')
    }
  }

  const winBack = () => start({ mode: 'slips', questionIds: missedIds })
  const best = state.records.gauntlet[deck.id] ?? 0
  const againLabel = { daily: 'One more set', practice: 'Start over', exam: 'Take it again', review: 'Go again', slips: 'Go again', wager: 'New round', gauntlet: 'Run it again' }[session.mode]
  const sealWaiting = state.pending.length > 0

  return (
    <motion.section aria-labelledby="summary-heading" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.25, 1, 0.5, 1] }}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h2 id="summary-heading" ref={heading} tabIndex={-1} className="outline-none font-serif text-[5rem] leading-[0.85] tracking-[-0.03em] tabular sm:text-[6rem]" style={{ fontVariationSettings: '"opsz" 72' }}>
          {gauntlet ? score : wager ? `${chips > 0 ? '+' : chips < 0 ? '−' : ''}${Math.abs(chips)}` : summary.correct}
          {wager ? <span className="ml-3 text-[2rem] tracking-[-0.01em] text-ink-muted" aria-hidden>{Math.abs(chips) === 1 ? 'chip' : 'chips'}</span> : null}
          {gauntlet || wager ? null : <span className="text-ink-faint">/{summary.total}</span>}
          <span className="sr-only">{gauntlet ? ' answered correctly before the third miss' : wager ? ' chips' : ' correct'}</span>
        </h2>
        <p className="max-w-[30ch] pb-1 font-serif text-[1.3rem] leading-snug text-ink-muted italic">{verdict({ mode: session.mode, correct: summary.correct, answered: summary.answered, best, score, chips, skipped, events: ledger.events })}</p>
      </div>

      <Earnings />

      <SealPress className="mt-6" />

      <div className="mt-7 flex flex-wrap gap-2">
        {missedIds.length ? (
          <Button variant={sealWaiting ? 'secondary' : 'primary'} size="lg" onClick={winBack} data-finish-primary={sealWaiting ? undefined : ''}>
            Win back {missedIds.length} {missedIds.length === 1 ? 'miss' : 'misses'}
            <ArrowRight aria-hidden />
          </Button>
        ) : null}
        <Button variant={!missedIds.length && !sealWaiting ? 'primary' : 'secondary'} size="lg" onClick={restart} data-finish-primary={!missedIds.length && !sealWaiting ? '' : undefined}>
          <RotateCcw aria-hidden />
          {againLabel}
        </Button>
        <Button variant="ghost" size="lg" onClick={() => navigate('/today')}>
          Back to Today
        </Button>
        <Button variant="ghost" size="lg" onClick={() => void copyResult()}>
          <ClipboardCopy aria-hidden />
          Copy result
        </Button>
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-x-8 border-t border-line sm:grid-cols-4">
        {[
          ['Accuracy', summary.answered ? formatPercent(summary.accuracy) : '–'],
          ['Total time', formatClock(summary.totalMs)],
          ['Average pace', summary.answered ? `${Math.round(summary.totalMs / 1000 / summary.answered)} s` : '–'],
          gauntlet ? ['Your best', String(best)] : ['Skipped', String(skipped)],
        ].map(([k, v]) => (
          <div key={k} className="border-b border-line py-3">
            <dt className="text-[0.8125rem] text-ink-muted">{k}</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular">{v}</dd>
          </div>
        ))}
      </dl>

      {byTopic.length > 1 ? (
        <section className="mt-9" aria-labelledby="by-topic">
          <h3 id="by-topic" className="text-[0.9375rem] font-semibold">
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
                <span className="w-12 text-right text-sm tabular">
                  {correct}/{total}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-9" aria-labelledby="review-list">
        <h3 id="review-list" className="text-[0.9375rem] font-semibold">
          Review answers
        </h3>
        <ol className="mt-3 divide-y divide-line border-y border-line">
          {shownIds.map((id) => {
            const i = session.questionIds.indexOf(id)
            const q = questionMap.get(id)
            const r = responseFor(session, id)
            const mark = markFor(r, q)
            return (
              <li key={id}>
                <button type="button" onClick={() => goTo(i)} className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-recessed/60">
                  <span className="w-7 text-[0.8125rem] text-ink-muted tabular">{pad2(i + 1)}</span>
                  <span
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3',
                      mark === 'correct' ? 'bg-success-soft text-success' : mark === 'incorrect' ? 'bg-danger-soft text-danger' : 'bg-recessed text-ink-faint',
                    )}
                  >
                    {mark === 'correct' ? <Check aria-label="Correct" /> : mark === 'incorrect' ? <X aria-label="Incorrect" /> : <Minus aria-label="Skipped" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">{q?.prompt}</span>
                  <MarginNote id={id} />
                </button>
              </li>
            )
          })}
        </ol>
      </section>
    </motion.section>
  )
}

function verdict({ mode, correct, answered, best, score, chips, skipped, events }: { mode: string; skipped: number; correct: number; answered: number; best: number; score: number; chips: number; events: RewardEvent[] }) {
  if (!answered) return 'Nothing answered this time.'
  if (mode === 'gauntlet') {
    const record = events.find((e) => e.type === 'record' && e.of === 'gauntlet')
    if (record?.type === 'record') return record.first ? 'Your first run. Now there is a mark to beat.' : 'Your best run on this deck.'
    if (!best) return 'Three quick misses. It starts easier than it ends, so go again.'
    return score === best ? `Level with your best, ${best}.` : `Your best is ${best}. Close the gap.`
  }
  if (mode === 'wager') return chips > 0 ? `${correct} of ${answered} right, and ${chips} ${chips === 1 ? 'chip' : 'chips'} up.` : chips === 0 ? `${correct} of ${answered} right, and you broke even.` : `${correct} of ${answered} right, but ${-chips} chips down. Claim less when you are unsure.`
  if (mode === 'exam' && skipped) return `${skipped} left blank. Answer every one next time to see where you really stand.`
  if (correct === answered) return answered > 1 ? 'Every answer right.' : 'Right first time.'
  const rate = correct / answered
  if (rate >= 0.8) return 'Strong. The misses are worth a second look.'
  if (rate >= 0.5) return 'More right than wrong, and now you know where the gaps are.'
  return 'A hard one. These come back tomorrow, and they pay double when you fix them.'
}

/** A remark in the margin for answers with a history worth noting. */
function MarginNote({ id }: { id: string }) {
  const { ledger } = useArena()
  const award = ledger.awards.find((a) => a.questionId === id)
  const note = award && ({ nemesis: 'Nemesis beaten', fixed: 'Fixed', remembered: 'Remembered', 'won-back': 'Won back' } as Partial<Record<AwardKind, string>>)[award.kind]
  return note ? <span className={cn('hidden shrink-0 font-serif text-[0.9375rem] italic sm:inline', award.kind === 'nemesis' ? 'text-gold-ink' : 'text-pigment')}>{note}</span> : null
}

/** The ink receipt: one line per kind of answer, then the total running into the level bar. */
function Earnings() {
  const { deck } = useStudy()
  const { ledger } = useArena()
  const { state, today } = useRewards()
  const day = state.days[today]
  const left = day?.goalMet ? 0 : Math.max(Math.min(state.goal, deck.questions.length) - (day?.answers ?? 0), 0)
  const reduced = useReducedMotion()

  const lines = useMemo(() => {
    const rows = KIND_ORDER.map((kind) => {
      const list = ledger.awards.filter((a) => a.kind === kind)
      return { label: kindLabel[kind], count: list.length, ink: list.reduce((n, a) => n + a.base, 0) }
    }).filter((r) => r.ink > 0)
    const bonus = ledger.awards.reduce((n, a) => n + a.bonus, 0)
    if (bonus) rows.push({ label: 'Run bonus', count: 0, ink: bonus })
    for (const e of ledger.events) {
      if (e.type === 'bonus') rows.push({ label: e.label, count: 0, ink: e.ink })
      if (e.type === 'quest') rows.push({ label: 'Quest finished', count: 0, ink: e.ink })
    }
    return rows
  }, [ledger])
  const total = lines.reduce((n, l) => n + l.ink, 0)
  const shown = useCountUp(total, { from: 0, duration: 0.8, delay: 0.25 })
  const { level, progress, toNext } = levelFor(state.ink)
  const before = levelFor(Math.max(0, state.ink - total))
  const news = ledger.events.filter((e) => ['level', 'streak', 'rest-day', 'record', 'goal', 'quests'].includes(e.type) && !(e.type === 'record' && e.first))
  const { streak } = streakOf(state, Date.now())
  if (!total && !news.length) return null

  return (
    <section aria-labelledby="earned-heading" className="mt-8 grid gap-x-10 gap-y-6 border-y border-line py-6 sm:grid-cols-2">
      <div>
        <h3 id="earned-heading" className="flex items-baseline gap-2 font-serif text-[2.4rem] leading-none tracking-[-0.02em] text-pigment tabular" aria-label={`${total} ink earned`}>
          +{shown} <span className="text-[1.1rem] tracking-normal text-ink-muted">ink</span>
        </h3>
        <dl className="mt-4 space-y-1.5 text-sm">
          {lines.map((l, i) => (
            <motion.div key={`${l.label}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + Math.min(i, 6) * 0.07, duration: 0.25 }} className="flex justify-between gap-4">
              <dt className="text-ink-muted">
                {l.label}
                {l.count > 1 ? <span className="tabular"> × {l.count}</span> : null}
              </dt>
              <dd className="font-medium tabular">+{l.ink}</dd>
            </motion.div>
          ))}
        </dl>
      </div>
      <div>
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold">
            {rankFor(level)}, level {level}
          </span>
          <span className="text-ink-muted tabular">{toNext} ink to go</span>
        </div>
        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-recessed-strong" aria-hidden>
          <motion.div
            className="h-full origin-left rounded-full bg-pigment"
            initial={{ scaleX: before.level === level ? before.progress : 0 }}
            animate={{ scaleX: progress }}
            transition={reduced ? { duration: 0 } : { delay: 0.35, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
        <ul className="mt-4 space-y-1.5 text-sm">
          {news.map((e, i) => (
            <li key={i} className={cn('flex gap-2', e.type === 'level' || e.type === 'record' ? 'font-semibold text-gold-ink' : 'text-ink')}>
              {e.type === 'level' || e.type === 'record' ? <Trophy className="mt-0.5 size-4 shrink-0" aria-hidden /> : <Check className="mt-0.5 size-4 shrink-0 text-pigment" aria-hidden />}
              {describeEvent(e)}
            </li>
          ))}
          {news.some((e) => e.type === 'streak') || !streak ? null : (
            <li className="flex gap-2 text-ink-muted">
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
              {streak}-day streak
            </li>
          )}
          {left ? (
            <li className="flex gap-2 font-medium">
              <ArrowRight className="mt-0.5 size-4 shrink-0 text-pigment" aria-hidden />
              {left} more to reach today’s goal and earn a seal
            </li>
          ) : null}
        </ul>
        {left ? null : <Tomorrow className="mt-4 text-sm text-ink-muted" />}
      </div>
    </section>
  )
}
