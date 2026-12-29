import { ArrowRight, BookmarkCheck, CalendarClock, Check, Coins, Gauge, Swords, Target, Wrench, type LucideIcon } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { Button } from '@/components/ui/Button'
import { Menu, MenuContent, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '@/components/ui/DropdownMenu'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { responseFor } from '@/features/arena/model/session'
import { useDeckEditor } from '@/features/decks/DeckEditorProvider'
import { Seal, BlankSeal } from '@/features/rewards/components/Seal'
import { SealPress } from '@/features/rewards/components/SealPress'
import { StreakWeek } from '@/features/rewards/components/StreakWeek'
import { Tomorrow } from '@/features/rewards/components/Tomorrow'
import { TallyMarks } from '@/features/rewards/components/TallyMarks'
import { INK_COLORS, levelFor, nextInkColor, rankFor } from '@/features/rewards/model/ink'
import { buildDailySet, buildMemory, workload } from '@/features/rewards/model/memory'
import { questProgress, questInk, questText, type QuestKind } from '@/features/rewards/model/quests'
import { SEALS, sealById, drawSeal } from '@/features/rewards/model/seals'
import { GOALS, streakInput, streakOf } from '@/features/rewards/model/state'
import { STREAK_MIN, studiedInLast } from '@/features/rewards/model/streak'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { useMastery } from '@/features/mastery/model/useMastery'
import { cn } from '@/lib/cn'
import { daysUntil, formatPercent } from '@/lib/format'
import type { StudyMode } from '@/types/deck'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const dateLine = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
const shortDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' })

/** "4 to fix, 3 due for review and 3 new" */
function describeSet(set: { slipped: number; due: number; fresh: number; early: number }) {
  const parts = [
    set.slipped ? `${set.slipped} you slipped on` : '',
    set.due ? `${set.due} due for review` : '',
    set.fresh ? `${set.fresh} new` : '',
    set.early ? `${set.early} to keep warm` : '',
  ].filter(Boolean)
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '')
}

export function TodayView() {
  const { deck } = useStudy()
  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 pt-6 pb-16 lg:px-10 lg:pt-8">
      <h1 className="sr-only">Today</h1>
      <div className="grid gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,1.65fr)_minmax(17rem,1fr)]">
        <div className="min-w-0 space-y-9">
          <DailyPlate />
          <SealPress primary={false} />
          <Quests />
        </div>
        <div className="grid min-w-0 content-start gap-9 sm:grid-cols-2 lg:grid-cols-1">
          <Streak />
          <LevelBlock />
        </div>
      </div>
      {deck.questions.length ? <MoreWays /> : null}
    </div>
  )
}

/** The day's work on one engraved plate: how far along you are and the one button that matters. */
function DailyPlate() {
  const { deck, attempts } = useStudy()
  const { state, today, setGoal } = useRewards()
  const { session, start } = useArena()
  const { openDeckEditor } = useDeckEditor()
  const navigate = useNavigate()

  const goal = Math.min(state.goal, Math.max(deck.questions.length, 1))
  const done = state.days[today]?.answers ?? 0
  const left = Math.max(goal - done, 0)
  const set = useMemo(() => buildDailySet(deck, attempts, { size: left || state.goal, now: Date.now(), salt: '0' }), [deck, attempts, left, state.goal])
  const pace = useMemo(() => {
    const own = attempts.filter((a) => a.deckId === deck.id).slice(-60).map((a) => a.elapsedMs / 1000).sort((a, b) => a - b)
    return own.length >= 5 ? Math.max(own[Math.floor(own.length / 2)]!, 5) : (deck.targetPaceSec ?? 45)
  }, [attempts, deck])

  const answered = session.questionIds.filter((id) => responseFor(session, id).checked).length
  const resumable = session.mode === 'daily' && !session.completedAt && answered > 0 && answered < session.questionIds.length
  const minutes = Math.max(1, Math.round((set.ids.length * pace) / 60))
  // The engraving changes daily, like a dated note.
  const plate = SEALS[Number(today.replaceAll('-', '')) % SEALS.length]!
  const exam = deck.examDate ? daysUntil(deck.examDate) : null

  const go = () => {
    if (!resumable) start({ mode: 'daily' })
    navigate('/arena')
  }

  const empty = deck.questions.length === 0
  const heading = empty ? 'Add your first questions' : left === 0 ? 'Today is done' : done === 0 ? `${plural(left, 'question')} for today` : `${done} down, ${left} to go`

  return (
    <section aria-labelledby="daily-heading" className="relative isolate overflow-hidden rounded-2xl bg-[var(--plate)] px-5 py-6 text-plate-fg [--plate:var(--pigment)] sm:px-8 sm:py-8 dark:[--plate:var(--pigment-deep)]">
      <Engraving className="absolute top-1/2 -right-44 -z-10 size-[30rem] -translate-y-1/2 opacity-25 [mask-image:linear-gradient(to_right,transparent_38%,black_80%)] sm:-right-24 xl:[mask-image:linear-gradient(to_right,transparent_12%,black_52%)]" id={plate.id} />
      <div className="flex items-start justify-between gap-4 text-[0.8125rem]">
        <p className="font-medium whitespace-nowrap">
          <span className="xl:hidden">{shortDate.format(new Date(`${today}T12:00`))}</span>
          <span className="hidden xl:inline">{dateLine.format(new Date(`${today}T12:00`))}</span>
        </p>
        {exam !== null && exam >= 0 ? (
          <p className="flex items-center gap-1.5 font-medium whitespace-nowrap">
            <CalendarClock className="size-4" aria-hidden />
            {exam === 0 ? 'Exam today' : `${plural(exam, 'day')} to your exam`}
          </p>
        ) : null}
      </div>
      <h2 id="daily-heading" className="mt-7 max-w-[13ch] font-serif text-[2.6rem] leading-[1.02] tracking-[-0.02em] sm:text-[3.6rem]" style={{ fontVariationSettings: '"opsz" 72' }}>
        {heading}
      </h2>
      <p className="mt-3 max-w-[34ch] text-[0.9375rem] leading-relaxed text-[color-mix(in_oklch,var(--plate-fg)_86%,var(--plate))]">
        {empty
          ? `${deck.title} has no questions yet. Write a few or paste a batch, and your first daily set is ready.`
          : set.ids.length === 0
            ? 'You have answered everything in this deck correctly today. Rest is part of remembering.'
            : left === 0
              ? `Another set is there if you want it: ${describeSet(set)}.`
              : `${describeSet(set)[0]!.toUpperCase()}${describeSet(set).slice(1)}. About ${plural(minutes, 'minute')}.`}
      </p>
      {left === 0 && !empty ? <Tomorrow className="mt-3 max-w-[40ch] text-[0.9375rem] font-medium" pace={pace} /> : null}
      {empty ? null : <TallyMarks value={done} goal={goal} className="mt-7" />}
      <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
        {empty ? (
          <PlateButton onClick={() => openDeckEditor('questions')}>Add questions</PlateButton>
        ) : set.ids.length ? (
          <PlateButton onClick={go}>{resumable ? 'Continue your set' : left === 0 ? 'One more set' : done ? 'Keep going' : 'Start'}</PlateButton>
        ) : null}
        {empty ? null : (
          <Menu>
            <MenuTrigger asChild>
              <button type="button" className="rounded-md px-2 py-1.5 pointer-coarse:py-3 text-[0.8125rem] font-medium underline decoration-[color-mix(in_oklch,var(--plate-fg)_45%,transparent)] underline-offset-4 hover:decoration-current focus-visible:outline-plate-fg">
                Daily goal: {state.goal}
              </button>
            </MenuTrigger>
            <MenuContent align="start" className="w-56">
              <MenuLabel>Questions a day</MenuLabel>
              <MenuRadioGroup value={String(state.goal)} onValueChange={(v) => setGoal(Number(v))}>
                {GOALS.map((g) => (
                  <MenuRadioItem key={g} value={String(g)}>
                    {g}
                    <span className="text-xs text-ink-muted">{{ 5: 'Light', 10: 'Steady', 20: 'Serious', 30: 'Exam season' }[g]}</span>
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
        )}
      </div>
    </section>
  )
}

function PlateButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex h-12 items-center gap-3 rounded-lg bg-plate-fg px-6 text-base font-semibold text-[var(--plate)] transition-transform duration-150 focus-visible:outline-plate-fg active:scale-[0.98]"
    >
      {children}
      <ArrowRight className="size-[18px] transition-transform duration-200 ease-out-quart group-hover:translate-x-1" aria-hidden />
    </button>
  )
}

/** A seal's linework, enlarged and printed tone on tone. */
function Engraving({ id, className }: { id: string; className?: string }) {
  const { first, second } = drawSeal(sealById.get(id)!)
  return (
    <svg viewBox="-104 -104 208 208" className={className} fill="none" stroke="var(--plate-fg)" strokeWidth={0.42} aria-hidden>
      {[...first, ...second].map((layer, i) => (
        <g key={i}>
          {layer.rotations.map((r) => (
            <path key={r} d={layer.d} transform={`rotate(${r})`} />
          ))}
        </g>
      ))}
    </svg>
  )
}

const questLink: Partial<Record<QuestKind, string>> = { lab: '/challenges', trap: '/traps' }
const questMode: Partial<Record<QuestKind, StudyMode>> = { fix: 'slips', wager: 'wager', gauntlet: 'gauntlet', exam: 'exam', run: 'practice', topics: 'practice' }

function Quests() {
  const { state, today } = useRewards()
  const { start } = useArena()
  const navigate = useNavigate()
  const { items, done, day } = state.quests
  if (day !== today || !items.length) return null
  const log = state.days[today]
  const open = (kind: QuestKind) => {
    const link = questLink[kind]
    if (!link) start({ mode: questMode[kind] ?? 'daily' })
    navigate(link ?? '/arena')
  }
  return (
    <section aria-labelledby="quests-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="quests-heading" className="text-[0.9375rem] font-semibold">
          Today’s quests
        </h2>
        <p className="text-[0.8125rem] text-ink-muted">{done.length === items.length ? 'All done' : 'Finish all of them to earn a seal'}</p>
      </div>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {items.map((quest, i) => {
          const finished = done.includes(i)
          const progress = finished ? quest.target : questProgress(quest, log)
          return (
            <li key={quest.kind}>
              <button type="button" onClick={() => open(quest.kind)} className="group flex w-full items-center gap-4 py-3.5 text-left">
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border', finished ? 'border-pigment bg-pigment text-pigment-fg' : 'border-line-strong text-transparent')}>
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-[0.9375rem]', finished ? 'text-ink-muted' : 'font-medium text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4')}>
                    {questText(quest)}
                    {finished ? <span className="sr-only"> (done)</span> : null}
                  </span>
                  {!finished && quest.target > 1 ? (
                    <span className="mt-2 flex max-w-72 gap-[3px]" aria-hidden>
                      {Array.from({ length: Math.min(quest.target, 12) }, (_, n) => (
                        <span key={n} className={cn('h-1 flex-1 rounded-full', n < (progress / quest.target) * Math.min(quest.target, 12) ? 'bg-pigment' : 'bg-recessed-strong')} />
                      ))}
                    </span>
                  ) : null}
                </span>
                {!finished && quest.target > 1 ? (
                  <span className="text-[0.8125rem] text-ink-muted tabular">
                    {progress} of {quest.target}
                  </span>
                ) : null}
                <span className={cn('w-14 text-right text-[0.8125rem] font-semibold tabular', finished ? 'text-ink-faint' : 'text-pigment')}>+{questInk(quest)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Streak() {
  const { state, today } = useRewards()
  const { streak, studiedToday } = streakOf(state, Date.now())
  const { studied } = streakInput(state)
  const month = studiedInLast(studied, today, 30)
  const answers = state.days[today]?.answers ?? 0
  const need = Math.max(STREAK_MIN - answers, 1)
  return (
    <section aria-labelledby="streak-heading">
      <h2 id="streak-heading" className="font-serif text-[2rem] leading-none tracking-[-0.015em]" style={{ fontVariationSettings: '"opsz" 48' }}>
        {streak ? `${plural(streak, 'day')} in a row` : 'Start a streak'}
      </h2>
      <p className="mt-2 text-sm text-ink-muted">
        {studiedToday ? 'Today counts.' : `Answer ${need}${answers ? ' more' : ''} to count today.`} {month > 1 ? `You studied on ${month} of the last 30 days.` : null}
      </p>
      <StreakWeek className="mt-4 max-w-80" />
      <p className="mt-3 text-[0.8125rem] text-ink-muted">
        {state.restDays
          ? `${plural(state.restDays, 'rest day')} saved. ${state.restDays === 1 ? 'It covers a day you miss.' : 'Each covers a day you miss.'}`
          : 'No rest days saved. Seven days in a row earns one.'}
      </p>
    </section>
  )
}

function LevelBlock() {
  const { state } = useRewards()
  const { level, progress, toNext } = levelFor(state.ink)
  const color = nextInkColor(level)
  const recent = [...state.seals].reverse().slice(0, 4)
  return (
    <section aria-labelledby="level-heading">
      <h2 id="level-heading" className="font-serif text-[2rem] leading-none tracking-[-0.015em]" style={{ fontVariationSettings: '"opsz" 48' }}>
        {rankFor(level)}, level {level}
      </h2>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-recessed-strong" role="progressbar" aria-label="Progress to the next level" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full origin-left rounded-full bg-pigment transition-transform duration-700 ease-out-quart" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        <span className="font-medium text-ink tabular">{toNext}</span> ink to level {level + 1}
        {color ? `. ${INK_COLORS.find((c) => c.id === color.id)!.name} ink unlocks at level ${color.level}.` : '.'}
      </p>
      <Link to="/collection" className="group mt-5 flex items-center gap-3">
        <span className="flex -space-x-3">
          {recent.map((s) => (
            <Seal key={s.id} design={sealById.get(s.id)!} accent={s.accent} size={48} className="rounded-full ring-2 ring-canvas" />
          ))}
          {recent.length ? null : <BlankSeal size={48} />}
        </span>
        <span className="text-[0.8125rem] text-ink-muted group-hover:text-ink">
          <span className="font-medium text-ink tabular">
            {state.seals.length} of {SEALS.length}
          </span>{' '}
          seals collected
        </span>
      </Link>
    </section>
  )
}

function MoreWays() {
  const { deck, attempts, state: study, topicById } = useStudy()
  const mastery = useMastery()
  const { state } = useRewards()
  const { start } = useArena()
  const navigate = useNavigate()
  const load = useMemo(() => workload(deck, buildMemory(deck, attempts), Date.now()), [deck, attempts])
  const best = state.records.gauntlet[deck.id] ?? 0
  const bookmarks = study.bookmarkedQuestions.filter((id) => deck.questions.some((q) => q.id === id)).length
  // Only worth recommending once there is something to compare it with, and room to improve.
  const topics = (mastery?.topics ?? []).filter((t) => t.answered >= 5).sort((a, b) => a.accuracy - b.accuracy)
  const weakest = topics.length > 1 && topics[0]!.accuracy < (mastery?.targetAccuracy ?? 1) ? topics[0]! : null
  const weakTopic = weakest ? topicById(weakest.topicId) : undefined

  const ways: { mode: StudyMode; topicId?: string; icon: LucideIcon; title: string; body: string; note?: string; off?: boolean }[] = [
    ...(weakest && weakTopic ? [{ mode: 'practice' as const, topicId: weakTopic.id, icon: Target, title: 'Weak spot', body: `${weakTopic.name} is your lowest topic so far.`, note: `${formatPercent(weakest.accuracy)} right` }] : []),
    { mode: 'gauntlet', icon: Swords, title: 'Gauntlet', body: 'Questions get harder. Your third miss ends it.', note: best ? `Your best: ${best}` : 'No run yet' },
    { mode: 'wager', icon: Coins, title: 'Wager', body: 'Say how sure you are before you see the answer. Bluffing costs chips.', note: `${Math.min(10, deck.questions.length)} questions` },
    { mode: 'slips', icon: Wrench, title: 'Fix slips', body: 'Only the questions you last got wrong. Worth the most ink.', note: load.slipped.length ? `${load.slipped.length} waiting` : 'None right now', off: !load.slipped.length },
    { mode: 'exam', icon: Gauge, title: 'Exam', body: 'No feedback until the end, like the real thing.', note: plural(deck.questions.length, 'question') },
    ...(bookmarks ? [{ mode: 'review' as const, icon: BookmarkCheck, title: 'Bookmarks', body: 'The questions you marked to come back to.', note: `${bookmarks} saved` }] : []),
  ]
  return (
    <section aria-labelledby="ways-heading" className="mt-12">
      <h2 id="ways-heading" className="text-[0.9375rem] font-semibold">
        More ways to play
      </h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {ways.map(({ mode, topicId, icon: Icon, title, body, note, off }) => (
          <li key={mode} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-4 sm:flex-nowrap">
            <Icon className={cn('size-5 shrink-0', off ? 'text-ink-faint' : 'text-pigment')} aria-hidden />
            <h3 className={cn('w-32 shrink-0 font-serif text-[1.35rem] leading-none', off && 'text-ink-muted')}>{title}</h3>
            <p className="order-last basis-full pl-10 text-sm text-ink-muted sm:order-none sm:basis-auto sm:flex-1 sm:pl-0">{body}</p>
            <span className="ml-auto text-[0.8125rem] text-ink-muted tabular">{note}</span>
            <Button
              size="sm"
              className="max-md:px-4"
              disabled={off}
              aria-label={`Play ${title}`}
              onClick={() => {
                start({ mode, topicId })
                navigate('/arena')
              }}
            >
              Play
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
