import { Radar } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { useMastery } from './model/useMastery'
import { cn } from '@/lib/cn'
import { formatMinutes, formatPercent } from '@/lib/format'
import type { MasterySnapshot, TopicMastery } from '@/types/progress'
import { STREAK_MIN } from '@/features/rewards/model/streak'
import { streakOf } from '@/features/rewards/model/state'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { Calibration } from './components/Calibration'
import { MemoryPanel } from './components/MemoryPanel'
import { RadarChart } from './components/RadarChart'
import { RecentSessions } from './components/RecentSessions'
import { TimeSplit } from './components/TimeSplit'
import { TopicTable } from './components/TopicTable'

function Panel({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  const id = `panel-${title.replace(/\W+/g, '-').toLowerCase()}`
  return (
    <section aria-labelledby={id} className={cn('rounded-xl border border-line bg-surface p-5', className)}>
      <h2 id={id} className="text-[0.8125rem] font-semibold">
        {title}
      </h2>
      {description ? <p className="mt-0.5 text-xs text-ink-muted">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function MasteryView() {
  const { deck, topicById } = useStudy()
  const { start } = useArena()
  const { state: rewards } = useRewards()
  const { streak, studiedToday } = streakOf(rewards, Date.now())
  const navigate = useNavigate()
  const snapshot = useMastery()

  const practise = (topicId: string) => {
    start({ mode: 'practice', topicId })
    navigate(`/arena?topic=${topicId}`)
  }

  if (!snapshot || snapshot.topics.length === 0) {
    return (
      <div className="flex flex-1 flex-col">
        <h1 className="sr-only">Mastery Radar</h1>
        <EmptyState
          className="py-24"
          icon={<Radar />}
          title={`No answers in ${deck.shortTitle} yet`}
          body={
            deck.questions.length
              ? 'Answer a few questions in the Practice Arena. Your accuracy, pace and weakest topics are worked out from the answers saved in this browser.'
              : 'This deck has no questions yet. Add some from the deck menu, then practise them to see your mastery here.'
          }
          action={
            deck.questions.length ? (
              <Button variant="primary" onClick={() => navigate('/arena')}>
                Start practising
              </Button>
            ) : null
          }
        />
      </div>
    )
  }

  const answered = snapshot.topics.reduce((s, t) => s + t.answered, 0)
  const minutes = snapshot.topics.reduce((s, t) => s + t.minutesSpent, 0)
  const pace = Math.round(snapshot.topics.reduce((s, t) => s + t.avgPaceSec * t.answered, 0) / Math.max(answered, 1))
  const ranked = [...snapshot.topics].sort((a, b) => a.accuracy - b.accuracy)
  const weakest = ranked.slice(0, Math.min(2, Math.ceil(ranked.length / 2)))
  const strongest = [...ranked].reverse().filter((t) => !weakest.includes(t)).slice(0, 2)

  return (
    <div className="mx-auto w-full max-w-[76rem] space-y-6 px-4 pt-7 pb-16 lg:px-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.4rem] font-semibold tracking-[-0.02em]">Mastery Radar</h1>
          <p className="mt-0.5 text-sm text-ink-muted">{deck.title}</p>
        </div>
        <p className="text-xs text-ink-muted">
          From {snapshot.answered} {snapshot.answered === 1 ? 'answer' : 'answers'} saved in this browser
        </p>
      </header>

      <section aria-label="Overall mastery" className="grid gap-8 rounded-xl border border-line bg-surface p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:p-8">
        <div className="flex flex-col">
          <p className="text-[0.8125rem] font-medium text-ink-muted">Overall accuracy</p>
          <p className="mt-2 font-serif text-[5.5rem] leading-[0.9] tracking-[-0.03em] tabular" style={{ fontVariationSettings: '"opsz" 72' }}>
            {Math.round(snapshot.overall * 100)}
            <span className="text-[0.5em] text-ink-faint">%</span>
          </p>
          <p className="mt-3 max-w-[34ch] text-sm text-ink-muted">
            Across {answered} {answered === 1 ? 'answer' : 'answers'} in {snapshot.topics.length} of {deck.topics.length} {deck.topics.length === 1 ? 'topic' : 'topics'}. Your target is {formatPercent(snapshot.targetAccuracy)}.
          </p>
          <div className="relative mt-5 h-2 max-w-sm rounded-full bg-recessed-strong" aria-hidden>
            <div className="h-full rounded-full bg-ink" style={{ width: `${snapshot.overall * 100}%` }} />
            <div className="absolute -top-1.5 h-5 w-px bg-ink" style={{ left: `${snapshot.targetAccuracy * 100}%` }} />
          </div>
          <dl className="mt-auto grid grid-cols-3 gap-4 pt-8">
            {[
              ['Average pace', `${pace} s`, `target ${snapshot.targetPaceSec} s`],
              ['Study time', formatMinutes(minutes), `${snapshot.recent.length} study ${snapshot.recent.length === 1 ? 'day' : 'days'}`],
              [
                'Streak',
                `${streak} ${streak === 1 ? 'day' : 'days'}`,
                studiedToday ? 'studied today' : streak ? 'study today to extend it' : `answer ${STREAK_MIN} to start`,
              ],
            ].map(([k, v, sub]) => (
              <div key={k}>
                <dt className="text-xs text-ink-muted">{k}</dt>
                <dd className="mt-0.5 text-[1.0625rem] font-semibold tracking-[-0.01em] tabular">{v}</dd>
                <dd className="text-[0.6875rem] text-ink-faint">{sub}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col justify-center border-line md:border-l md:pl-8">
          {snapshot.topics.length >= 3 ? (
            <RadarChart topics={snapshot.topics} target={snapshot.targetAccuracy} onPick={practise} />
          ) : (
            <CompareBars topics={snapshot.topics} target={snapshot.targetAccuracy} onPick={practise} />
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel title="Memory" description="What has stuck, and what comes back over the next week">
          <MemoryPanel />
        </Panel>
        <Panel title="Calibration" description="How sure you said you were in Wager, against how often you were right">
          <Calibration />
        </Panel>
      </div>

      <section aria-labelledby="by-topic-heading" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 id="by-topic-heading" className="text-[0.8125rem] font-semibold">
            By topic
          </h2>
          <p className="text-xs text-ink-muted">Select a topic to practise it</p>
        </div>
        <TopicTable snapshot={snapshot} onPick={practise} />
        {snapshot.untouchedTopicIds.length ? (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink-muted">
            <span>Not practised yet:</span>
            {snapshot.untouchedTopicIds.map((id) => {
              const topic = topicById(id)
              return topic ? (
                <button
                  key={id}
                  type="button"
                  onClick={() => practise(id)}
                  className={`accent-${topic.accent} inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 font-medium text-ink transition-colors hover:border-line-strong`}
                >
                  <TopicEmblem topic={topic} size={14} plate={false} />
                  {topic.name}
                </button>
              ) : null
            })}
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Focus next" description="Lowest accuracy first">
          <RankList topics={weakest} snapshot={snapshot} onPick={practise} tone="weak" />
        </Panel>
        <Panel title="Strongest" description="Keep these warm with occasional review">
          {strongest.length ? (
            <RankList topics={strongest} snapshot={snapshot} onPick={practise} tone="strong" />
          ) : (
            <p className="text-sm text-ink-muted">Practise a second topic to compare your strongest and weakest areas.</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel title="Recent performance" description="Accuracy per study day">
          <RecentSessions sessions={snapshot.recent} target={snapshot.targetAccuracy} />
        </Panel>
        <Panel title="Time spent per topic" description="Where your study minutes went">
          <TimeSplit topics={snapshot.topics} />
        </Panel>
      </div>
    </div>
  )
}

function RankList({ topics, snapshot, onPick, tone }: { topics: TopicMastery[]; snapshot: MasterySnapshot; onPick: (id: string) => void; tone: 'weak' | 'strong' }) {
  const { topicById } = useStudy()
  return (
    <ul className="divide-y divide-line">
      {topics.map((t) => {
        const topic = topicById(t.topicId)
        if (!topic) return null
        const gap = Math.round((snapshot.targetAccuracy - t.accuracy) * 100)
        const trendDelta = Math.round(((t.trend.at(-1) ?? 0) - (t.trend[0] ?? 0)) * 100)
        const reason =
          tone === 'weak'
            ? gap > 0
              ? `${gap} points below target${t.avgPaceSec > snapshot.targetPaceSec ? `, and slow at ${t.avgPaceSec} s per question` : ''}`
              : 'At target, but lowest in this deck'
            : t.trend.length < 2
              ? `${t.answered} ${t.answered === 1 ? 'answer' : 'answers'} so far`
              : `${trendDelta >= 0 ? 'Up' : 'Down'} ${Math.abs(trendDelta)} points over recent study days`
        return (
          <li key={t.topicId} className={`accent-${topic.accent}`}>
            <button type="button" onClick={() => onPick(t.topicId)} className="group flex w-full items-center gap-3 py-3 text-left first:pt-0">
              <TopicEmblem topic={topic} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{topic.name}</span>
                <span className="block text-xs text-ink-muted">{reason}</span>
              </span>
              <span className="font-mono text-[0.9375rem] font-medium tabular">{formatPercent(t.accuracy)}</span>
              <span className="rounded-md border border-line px-2 py-1 text-xs font-medium text-ink-muted transition-colors group-hover:border-line-strong group-hover:text-ink">Practise</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Fallback for decks with fewer than three topics, where a radar would be degenerate. */
function CompareBars({ topics, target, onPick }: { topics: TopicMastery[]; target: number; onPick: (id: string) => void }) {
  const { topicById } = useStudy()
  return (
    <div className="space-y-5">
      {topics.map((t) => {
        const topic = topicById(t.topicId)
        return (
          <button key={t.topicId} type="button" onClick={() => onPick(t.topicId)} className={`accent-${topic?.accent} group block w-full text-left`}>
            <span className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium">
                {topic ? <TopicEmblem topic={topic} size={22} plate={false} /> : null}
                {topic?.name}
              </span>
              <span className="font-mono tabular">{formatPercent(t.accuracy)}</span>
            </span>
            <span className="relative mt-2 block h-2.5 rounded-full bg-recessed-strong">
              <span className="block h-full rounded-full bg-accent transition-[filter] group-hover:brightness-110" style={{ width: `${t.accuracy * 100}%` }} />
              <span className="absolute -top-1 h-4.5 w-px bg-ink" style={{ left: `${target * 100}%` }} aria-hidden />
            </span>
          </button>
        )
      })}
      <p className="text-xs text-ink-faint">The vertical rule marks your {formatPercent(target)} target. The radar appears once you've practised three or more topics.</p>
    </div>
  )
}
