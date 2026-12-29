import { FlaskConical, ListFilter } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { useDeckEditor } from '@/features/decks/DeckEditorProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cn } from '@/lib/cn'
import { ChallengeList } from './components/ChallengeList'
import { ChallengeWorkspace } from './components/ChallengeWorkspace'

type StatusFilter = 'all' | 'open' | 'done'

export function ChallengeLabView() {
  const { deck, challengeProgress } = useStudy()
  const { openDeckEditor } = useDeckEditor()
  const [params, setParams] = useSearchParams()
  const topicFilter = params.get('topic') ?? 'all'
  const statusFilter = (params.get('status') as StatusFilter | null) ?? 'all'
  const selectedParam = params.get('c')

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)))
    setParams(next, { replace: true })
  }

  const filtered = useMemo(
    () =>
      deck.challenges.filter((c) => {
        if (topicFilter !== 'all' && c.topicId !== topicFilter) return false
        const solid = challengeProgress(c.id).status === 'solid'
        if (statusFilter === 'open' && solid) return false
        if (statusFilter === 'done' && !solid) return false
        return true
      }),
    [deck, topicFilter, statusFilter, challengeProgress],
  )

  const selected = deck.challenges.find((c) => c.id === selectedParam) ?? null
  // On wide screens something is always open; phones start on the list.
  const active = selected ?? filtered[0] ?? null
  const topicsWithChallenges = deck.topics.filter((t) => deck.challenges.some((c) => c.topicId === t.id))

  if (deck.challenges.length === 0) {
    return (
      <div className="flex flex-1 flex-col">
        <h1 className="sr-only">Challenge Lab</h1>
        <EmptyState
          className="py-24"
          icon={<FlaskConical />}
          title={`${deck.shortTitle} has no challenges yet`}
          body="Challenges are longer tasks with hints and a model answer: proofs, essays, calculations or code. Add them by hand or paste them with “### Challenge:” headings."
          action={
            <>
              <Button variant="primary" onClick={() => openDeckEditor('challenges')}>
                Add a challenge
              </Button>
              <Button onClick={() => openDeckEditor('import')}>Paste from text</Button>
            </>
          }
        />
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 lg:h-[calc(100dvh-3.5rem)]">
      <aside aria-label="Challenge list" className={cn('w-full shrink-0 flex-col border-r border-line bg-canvas lg:flex lg:w-[272px] xl:w-[320px]', selected ? 'hidden' : 'flex')}>
        <div className="space-y-3 border-b border-line px-4 pt-5 pb-4">
          <div className="flex items-baseline justify-between">
            <h1 className="text-[0.9375rem] font-semibold tracking-[-0.01em]">Challenge Lab</h1>
            <span className="text-xs text-ink-muted tabular">
              {filtered.length} of {deck.challenges.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by topic">
            {[{ id: 'all', label: 'All topics' }, ...topicsWithChallenges.map((t) => ({ id: t.id, label: t.shortName }))].map((t) => {
              const topic = deck.topics.find((x) => x.id === t.id)
              const on = topicFilter === t.id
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
                  {topic ? <TopicEmblem topic={topic} size={13} plate={false} className={on ? 'text-canvas' : undefined} /> : null}
                  <span className="truncate">{t.label}</span>
                </button>
              )
            })}
          </div>
          <SegmentedControl<StatusFilter>
            size="sm"
            label="Filter by status"
            value={statusFilter}
            onChange={(v) => update({ status: v === 'all' ? null : v })}
            options={[
              { value: 'all', label: 'All' },
              { value: 'open', label: 'Open' },
              { value: 'done', label: 'Solid' },
            ]}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length ? (
            <ChallengeList challenges={filtered} selectedId={active?.id ?? null} onSelect={(id) => update({ c: id })} />
          ) : (
            <EmptyState
              icon={<ListFilter />}
              title="No challenges match"
              body="Try a different topic or status."
              action={
                <Button size="sm" onClick={() => update({ topic: null, status: null })}>
                  Clear filters
                </Button>
              }
            />
          )}
        </div>
      </aside>
      <div className={cn('min-w-0 flex-1 flex-col', selected ? 'flex' : 'hidden lg:flex')}>
        {active ? (
          <ChallengeWorkspace key={active.id} challenge={active} onBack={() => update({ c: null })} />
        ) : (
          <EmptyState className="py-24" icon={<FlaskConical />} title="Pick a challenge" body="Choose a challenge from the list to open its brief and scratchpad." />
        )}
      </div>
    </div>
  )
}
