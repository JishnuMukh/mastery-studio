import { Layers } from 'lucide-react'
import { useStudy } from '@/app/providers/StudyProvider'
import { DeckSwitcher } from '@/components/navigation/DeckSwitcher'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import type { StudyMode } from '@/types/deck'
import { modeMeta } from '../model/modes'

/** Deck, topic and study-mode selectors for the arena. */
export function ArenaToolbar() {
  const { deck, state, setTopic, setMode } = useStudy()
  const modes = Object.keys(modeMeta) as StudyMode[]

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 pt-5 pb-4 lg:px-10">
      <h1 className="sr-only">Practice Arena</h1>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="hidden min-w-0 items-center gap-2 md:flex">
          <span className="text-[13px] text-ink-faint">Deck</span>
          <DeckSwitcher variant="compact" fullTitle />
          <span className="hidden text-[13px] text-ink-faint sm:inline">{modeMeta[state.mode].blurb}</span>
        </div>
        <SegmentedControl
          className="w-full sm:inline-flex sm:w-auto"
          stretch
          label="Study mode"
          value={state.mode}
          onChange={setMode}
          options={modes.map((m) => ({ value: m, label: modeMeta[m].label, title: modeMeta[m].blurb }))}
        />
      </div>
      <div className="-mx-4 mt-3 overflow-x-auto px-4 scrollbar-none lg:mx-0 lg:px-0">
          <SegmentedControl
            label="Topic"
            value={state.topicId}
            onChange={setTopic}
            options={[
              { value: 'all', label: <><Layers className="size-3.5 text-ink-faint" aria-hidden />All topics</> },
              ...deck.topics.map((t) => ({
                value: t.id,
                label: (
                  <>
                    <TopicEmblem topic={t} size={16} plate={false} />
                    {t.shortName}
                  </>
                ),
              })),
            ]}
          />
      </div>
    </div>
  )
}
