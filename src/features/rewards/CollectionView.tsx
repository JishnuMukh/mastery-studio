import { Check, Lock, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Dialog, DialogClose, DialogContent } from '@/components/ui/Dialog'
import { daysBetween, shiftDay } from '@/lib/day'
import { cn } from '@/lib/cn'
import { formatLongDate } from '@/lib/format'
import { Seal } from './components/Seal'
import { reasonText, SealPress } from './components/SealPress'
import { INK_COLORS, levelFor, rankFor } from './model/ink'
import { RARE_WITHIN, RARITY_ODDS, rarityLabel, sealById, SEALS, type EarnedSeal, type Rarity } from './model/seals'
import { bestStreakOf, streakInput } from './model/state'
import { studiedInLast } from './model/streak'
import { useRewards } from './RewardsProvider'

const TIERS: Rarity[] = ['gilt', 'rare', 'fine', 'common']

export function CollectionView() {
  const { state } = useRewards()
  const [open, setOpen] = useState<EarnedSeal | null>(null)
  const { level } = levelFor(state.ink)
  const earned = useMemo(() => new Map(state.seals.map((s) => [s.id, s])), [state.seals])
  const opened = open ? sealById.get(open.id) : undefined

  return (
    <div className="mx-auto w-full max-w-[76rem] space-y-12 px-4 pt-7 pb-16 lg:px-10">
      <header>
        <h1 className="font-serif text-[2.6rem] leading-none tracking-[-0.02em] sm:text-[3.2rem]" style={{ fontVariationSettings: '"opsz" 72' }}>
          {state.seals.length} of {SEALS.length} seals
        </h1>
        <p className="mt-3 max-w-[62ch] text-[0.9375rem] text-ink-muted">
          Each one is engraved from a real curve. You earn a seal for your daily goal, for finishing every quest, for each new level and for every seventh day in a row. They take the colour of the topic you were studying.
        </p>
      </header>

      <SealPress className="max-w-2xl" />

      <div className="space-y-9">
        {TIERS.map((tier) => {
          const designs = SEALS.filter((s) => s.rarity === tier)
          const have = designs.filter((d) => earned.has(d.id)).length
          return (
            <section key={tier} aria-labelledby={`tier-${tier}`}>
              <div className="flex items-baseline gap-3 border-b border-line pb-2">
                <h2 id={`tier-${tier}`} className={cn('text-[0.9375rem] font-semibold', (tier === 'gilt' || tier === 'rare') && 'text-gold-ink')}>
                  {rarityLabel[tier]}
                </h2>
                <span className="text-[0.8125rem] text-ink-muted tabular">
                  {have} of {designs.length}
                </span>
              </div>
              <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-x-4 gap-y-6">
                {designs.map((d) => {
                  const mine = earned.get(d.id)
                  return (
                    <li key={d.id} className="text-center">
                      {mine ? (
                        <button type="button" onClick={() => setOpen(mine)} className="group w-full">
                          <Seal design={d} accent={mine.accent} size={96} className="mx-auto transition-transform duration-300 ease-out-quart group-hover:rotate-12" />
                          <span className="mt-2 block text-[0.8125rem] font-medium">{d.name}</span>
                        </button>
                      ) : (
                        <>
                          <Seal design={d} ghost size={96} className="mx-auto" />
                          <span className="sr-only">Not earned yet</span>
                        </>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
        <p className="max-w-[62ch] text-[0.8125rem] text-ink-muted">
          You never get a duplicate, and at least one in every {RARE_WITHIN} is rare or gilt. The odds are {[...TIERS].reverse().map((t) => `${Math.round(RARITY_ODDS[t] * 100)}% ${rarityLabel[t].toLowerCase()}`).join(', ')}. Seals can’t be bought or lost.
        </p>
      </div>

      <InkColors level={level} />
      <StudyRecord />

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent title={opened?.name ?? 'Seal'} hideHeader className="max-w-sm">
          {open && opened ? (
            <div className="flex flex-col items-center px-6 py-8 text-center">
              <DialogClose aria-label="Close" className="absolute top-2 right-2 grid size-11 place-items-center rounded-md text-ink-muted transition-colors hover:bg-recessed hover:text-ink">
                <X className="size-4" aria-hidden />
              </DialogClose>
              <Seal design={opened} accent={open.accent} size={260} />
              <p className="mt-6 font-serif text-[2rem] leading-none">{opened.name}</p>
              <p className="mt-2 text-sm text-ink-muted">
                <span className={cn('font-semibold', opened.rarity === 'rare' || opened.rarity === 'gilt' ? 'text-gold-ink' : 'text-ink')}>{rarityLabel[opened.rarity]}</span>. Pressed {formatLongDate(new Date(open.at).toISOString())} {reasonText[open.reason]}
                {open.topic ? `, while you were studying ${open.topic}` : ''}.
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function InkColors({ level }: { level: number }) {
  const { state, setInkColor } = useRewards()
  const group = useRef<HTMLDivElement>(null)
  const open = INK_COLORS.filter((c) => level >= c.level)
  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = open[(open.findIndex((c) => c.id === state.inkColor) + step + open.length) % open.length]!
    setInkColor(next.id)
    group.current?.querySelector<HTMLElement>(`[data-ink-choice="${next.id}"]`)?.focus()
  }
  return (
    <section aria-labelledby="ink-heading">
      <h2 id="ink-heading" className="text-[0.9375rem] font-semibold">
        Your ink
      </h2>
      <p className="mt-1 text-sm text-ink-muted">Colours the whole studio. Levels unlock more.</p>
      <div ref={group} role="radiogroup" aria-label="Ink colour" onKeyDown={onKeyDown} className="mt-4 flex flex-wrap gap-x-6 gap-y-4">
        {INK_COLORS.map((c) => {
          const unlocked = level >= c.level
          const on = state.inkColor === c.id
          return (
            <button key={c.id} type="button" role="radio" data-ink-choice={c.id} tabIndex={on ? 0 : -1} aria-checked={on} disabled={!unlocked} onClick={() => setInkColor(c.id)} className="flex w-20 flex-col items-center gap-2 text-center disabled:cursor-not-allowed">
              <span className={cn('grid size-12 place-items-center rounded-full border-2', on ? 'border-ink' : 'border-transparent')}>
                <span className={cn('grid size-9 place-items-center rounded-full text-white dark:text-[oklch(0.17_0.01_70)]', !unlocked && 'opacity-35')} style={{ background: c.swatch }}>
                  {on ? <Check className="size-4" strokeWidth={3} aria-hidden /> : !unlocked ? <Lock className="size-4" aria-hidden /> : null}
                </span>
              </span>
              <span className="text-[0.8125rem] leading-tight">
                <span className={cn('block', unlocked ? 'font-medium' : 'text-ink-muted')}>{c.name}</span>
                {unlocked ? null : <span className="text-ink-muted">Level {c.level}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

const WEEKS = 26
const dayName = new Intl.DateTimeFormat(undefined, { weekday: 'long' })
const monthName = new Intl.DateTimeFormat(undefined, { month: 'short' })

/** Half a year of study days, plus the records worth keeping. */
function StudyRecord() {
  const { state, today } = useRewards()
  const { studied } = streakInput(state)
  // The newest weeks matter most, so a narrow screen opens at today.
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [])
  const weekday = (new Date(`${today}T12:00`).getDay() + 6) % 7
  const first = shiftDay(today, -weekday - (WEEKS - 1) * 7)
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => shiftDay(first, w * 7 + d)))
  const total = Object.values(state.days).reduce((n, d) => n + d.answers, 0)
  const bestGauntlet = Math.max(0, ...Object.values(state.records.gauntlet))
  const { level } = levelFor(state.ink)

  const facts: [string, string][] = [
    ['Rank', `${rankFor(level)}, level ${level}`],
    ['Ink earned', state.ink.toLocaleString()],
    ['Longest streak', `${bestStreakOf(state)} days`],
    ['Longest run of right answers', String(state.records.run)],
    ['Best Gauntlet', bestGauntlet ? String(bestGauntlet) : 'Not played'],
    ['Nemeses beaten', String(state.records.nemeses)],
  ]
  return (
    <section aria-labelledby="record-heading">
      <h2 id="record-heading" className="text-[0.9375rem] font-semibold">
        Your record
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        {studiedInLast(studied, today, 30)} of the last 30 days, {total.toLocaleString()} questions in all.
      </p>
      <div className="mt-5 grid gap-10 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div ref={scroller} className="-mx-4 overflow-x-auto px-4 scrollbar-none lg:mx-0 lg:px-0">
          <table className="border-separate border-spacing-[3px]" aria-label="Questions answered each day, last 26 weeks">
            <thead>
              <tr>
                {weeks.map((week, i) => {
                  const d = new Date(`${week[0]}T12:00`)
                  const show = i === 0 || d.getMonth() !== new Date(`${weeks[i - 1]![0]}T12:00`).getMonth()
                  return (
                    <th key={week[0]} scope="col" className="relative h-4 w-3.5 p-0 text-left text-[0.6875rem] font-normal text-ink-muted">
                      {show ? <span className="absolute left-0 whitespace-nowrap">{monthName.format(d)}</span> : null}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 7 }, (_, row) => (
                <tr key={row}>
                  <th scope="row" className="sr-only">{dayName.format(new Date(`${weeks[0]![row]}T12:00`))}</th>
                  {weeks.map((week) => {
                    const day = week[row]!
                    if (daysBetween(day, today) < 0) return <td key={day} />
                    const n = state.days[day]?.answers ?? 0
                    const strength = n === 0 ? 0 : n < 5 ? 0.3 : n < 10 ? 0.55 : n < 20 ? 0.78 : 1
                    const rested = state.rested.includes(day)
                    return (
                      <td key={day} title={`${formatLongDate(day)}: ${n ? `${n} questions` : rested ? 'rest day' : 'no study'}`} className="p-0">
                        <span
                          className={cn('block size-3.5 rounded-[3px]', !n && (rested ? 'border border-pigment-line bg-pigment-soft' : 'bg-recessed-strong'))}
                          role="img"
                          aria-label={`${formatLongDate(day)}: ${n ? `${n} questions` : rested ? 'rest day' : 'no study'}`}
                          style={n ? { background: `color-mix(in oklab, var(--pigment) ${strength * 100}%, var(--recessed-strong))` } : undefined}
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="grid content-start gap-x-8 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-sm">
              <dt className="text-ink-muted">{k}</dt>
              <dd className="font-medium tabular">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
