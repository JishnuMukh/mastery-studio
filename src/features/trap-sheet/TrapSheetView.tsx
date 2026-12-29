import { ListFilter, ShieldCheck, ShieldAlert } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { useDeckEditor } from '@/features/decks/DeckEditorProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { severityRank } from '@/components/shared/SeverityMark'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cn } from '@/lib/cn'
import type { TrapSeverity } from '@/types/deck'
import { Nemeses } from './components/Nemeses'
import { TrapEntry } from './components/TrapEntry'

type Show = 'all' | 'review' | 'saved'
type SeverityFilter = 'all' | TrapSeverity

export function TrapSheetView() {
  const { deck, state } = useStudy()
  const { openDeckEditor } = useDeckEditor()
  const { hash } = useLocation()
  const [params, setParams] = useSearchParams()
  const [quick, setQuick] = useState(false)
  const topic = params.get('topic') ?? 'all'
  const severity = (params.get('severity') as SeverityFilter | null) ?? 'all'
  const show = (params.get('show') as Show | null) ?? 'all'
  const highlight = hash.slice(1)

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)))
    setParams(next, { replace: true })
  }

  const traps = useMemo(
    () =>
      deck.traps
        .filter((t) => (topic === 'all' || t.topicId === topic) && (severity === 'all' || t.severity === severity))
        .filter((t) => (show === 'review' ? !state.reviewedTraps.includes(t.id) : show === 'saved' ? state.bookmarkedTraps.includes(t.id) : true))
        .sort((a, b) => severityRank[a.severity] - severityRank[b.severity]),
    [deck, topic, severity, show, state.reviewedTraps, state.bookmarkedTraps],
  )

  useEffect(() => {
    if (!highlight) return
    const el = document.getElementById(highlight)
    el?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [highlight])

  const reviewed = deck.traps.filter((t) => state.reviewedTraps.includes(t.id)).length
  const total = deck.traps.length

  if (total === 0) {
    return (
      <div className="flex flex-1 flex-col">
        <h1 className="sr-only">Trap Sheet</h1>
        <Nemeses className="mx-auto w-full max-w-[58rem] px-4 pt-7 lg:px-10" />
        <EmptyState
          className="py-24"
          icon={<ShieldAlert />}
          title={`${deck.shortTitle} has no traps yet`}
          body="A trap is a mistake that costs marks: what people wrongly believe, and what is actually true. Collect the ones you fall for here and review them before the exam."
          action={
            <>
              <Button variant="primary" onClick={() => openDeckEditor('traps')}>
                Add a trap
              </Button>
              <Button onClick={() => openDeckEditor('import')}>Paste from text</Button>
            </>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[58rem] px-4 pt-7 pb-16 lg:px-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[1.4rem] font-semibold tracking-[-0.02em]">Trap Sheet</h1>
          <p className="mt-0.5 max-w-[52ch] text-sm text-ink-muted">The misconceptions that cost marks in {deck.title}, most severe first. Read the correction, then mark each one reviewed.</p>
        </div>
        <div className="w-44" aria-label={`${reviewed} of ${total} traps reviewed`}>
          <p className="flex justify-between text-xs text-ink-muted">
            Reviewed
            <span className="font-medium text-ink tabular">
              {reviewed}/{total}
            </span>
          </p>
          <div className="mt-1.5 flex gap-[2px]" aria-hidden>
            {deck.traps.map((t) => (
              <span key={t.id} className={cn('h-1.5 flex-1 rounded-[2px] transition-colors', state.reviewedTraps.includes(t.id) ? 'bg-success' : 'bg-recessed-strong')} />
            ))}
          </div>
        </div>
      </header>

      <Nemeses className="mt-7" />

      <div className="sticky top-14 z-10 -mx-4 mt-6 space-y-2.5 border-b border-line bg-canvas px-4 py-3 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by topic">
          {[{ id: 'all', label: 'All topics' }, ...deck.topics.map((t) => ({ id: t.id, label: t.shortName }))].map((t) => {
            const tp = deck.topics.find((x) => x.id === t.id)
            const on = topic === t.id
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => update({ topic: t.id === 'all' ? null : t.id })}
                className={cn(
                  'inline-flex h-7 max-w-full pointer-coarse:h-11 pointer-coarse:px-3.5 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors',
                  on ? 'border-ink bg-ink text-canvas' : 'border-line text-ink-muted hover:border-line-strong hover:text-ink',
                )}
              >
                {tp ? <TopicEmblem topic={tp} size={13} plate={false} className={on ? 'text-canvas' : undefined} /> : null}
                <span className="truncate">{t.label}</span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<SeverityFilter>
            size="sm"
            label="Filter by severity"
            value={severity}
            onChange={(v) => update({ severity: v === 'all' ? null : v })}
            options={[
              { value: 'all', label: 'Any severity' },
              { value: 'critical', label: 'Critical' },
              { value: 'high', label: 'High' },
              { value: 'moderate', label: 'Moderate' },
            ]}
          />
          <SegmentedControl<Show>
            size="sm"
            label="Show"
            value={show}
            onChange={(v) => update({ show: v === 'all' ? null : v })}
            options={[
              { value: 'all', label: 'All' },
              { value: 'review', label: 'To review' },
              { value: 'saved', label: 'Bookmarked' },
            ]}
          />
          <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-[0.8125rem] text-ink-muted select-none">
            <input type="checkbox" checked={quick} onChange={(e) => setQuick(e.target.checked)} className="peer sr-only" />
            <span className="relative h-5 w-9 rounded-full bg-recessed-strong transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-surface-raised after:shadow-sm after:transition-transform peer-checked:after:translate-x-4" aria-hidden />
            Quick revise
          </label>
        </div>
      </div>

      {traps.length ? (
        <ol className="mt-2 divide-y divide-line">
          {traps.map((t) => (
            <TrapEntry key={t.id} trap={t} compact={quick} highlighted={t.id === highlight} />
          ))}
        </ol>
      ) : deck.traps.length && show === 'review' ? (
        <EmptyState className="py-20" icon={<ShieldCheck />} title="Everything here is reviewed" body="Nice work. Clear the filters to revisit any trap, or keep practising to surface new ones." action={<Button size="sm" onClick={() => update({ show: null })}>Show all traps</Button>} />
      ) : (
        <EmptyState
          className="py-20"
          icon={<ListFilter />}
          title="No traps match these filters"
          body="Try another topic or severity, or bookmark traps to collect them here."
          action={
            <Button size="sm" onClick={() => update({ topic: null, severity: null, show: null })}>
              Clear filters
            </Button>
          }
        />
      )}
    </div>
  )
}
