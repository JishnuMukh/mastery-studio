import { useMemo } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { buildMemory, workload, type MemoryState } from '@/features/rewards/model/memory'
import { shiftDay } from '@/lib/day'
import { useRewards } from '@/features/rewards/RewardsProvider'

const STATES: { id: MemoryState; label: string; hint: string; fill: string }[] = [
  { id: 'solid', label: 'Solid', hint: 'remembered on several separate days', fill: 'var(--pigment)' },
  { id: 'learning', label: 'Learning', hint: 'right lately, still settling', fill: 'color-mix(in oklab, var(--pigment) 48%, var(--surface))' },
  { id: 'slipped', label: 'Slipped', hint: 'wrong the last time', fill: 'var(--danger)' },
  { id: 'new', label: 'Not seen', hint: 'never answered', fill: 'var(--recessed-strong)' },
]
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })

export function MemoryPanel() {
  const { deck, attempts } = useStudy()
  const { today } = useRewards()
  const load = useMemo(() => workload(deck, buildMemory(deck, attempts), Date.now()), [deck, attempts, today])
  const total = Math.max(deck.questions.length, 1)
  const peak = Math.max(...load.forecast, 1)
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div>
        <div className="flex h-3 gap-[2px]" aria-hidden>
          {STATES.filter((s) => load.counts[s.id] > 0).map((s) => (
            <span key={s.id} className="first:rounded-l-[4px] last:rounded-r-[4px]" style={{ width: `${(load.counts[s.id] / total) * 100}%`, background: s.fill }} title={`${s.label}: ${load.counts[s.id]}`} />
          ))}
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          {STATES.map((s) => (
            <div key={s.id} className="flex items-baseline gap-2.5">
              <span className="size-2.5 shrink-0 translate-y-px rounded-[3px]" style={{ background: s.fill }} aria-hidden />
              <dt className="flex-1">
                <span className="font-medium">{s.label}</span> <span className="text-[0.8125rem] text-ink-muted">{s.hint}</span>
              </dt>
              <dd className="font-medium tabular">{load.counts[s.id]}</dd>
            </div>
          ))}
        </dl>
      </div>
      <figure>
        <figcaption className="text-[0.8125rem] text-ink-muted">Due for review</figcaption>
        <ol className="mt-3 grid h-32 grid-cols-7 items-end gap-2">
          {load.forecast.map((n, i) => (
            <li key={i} className="flex h-full flex-col items-center justify-end gap-1.5 text-xs">
              <span className="font-medium tabular">{n || ''}</span>
              <span className="w-full max-w-6 rounded-t-[4px] bg-pigment" style={{ height: n ? `${Math.max((n / peak) * 100, 6)}%` : 1, opacity: n ? 1 : 0.35 }} aria-hidden />
              <span className={i === 0 ? 'font-semibold' : 'text-ink-muted'}>{i === 0 ? 'Now' : weekday.format(new Date(`${shiftDay(today, i)}T12:00`))}</span>
              <span className="sr-only">: {n} due</span>
            </li>
          ))}
        </ol>
      </figure>
    </div>
  )
}
