import { ChevronDown, Layers } from 'lucide-react'
import { useStudy } from '@/app/providers/StudyProvider'
import { DeckSwitcher } from '@/components/navigation/DeckSwitcher'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '@/components/ui/DropdownMenu'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cn } from '@/lib/cn'
import { STUDY_MODES } from '@/types/deck'
import { modeMeta } from '../model/modes'

/** Deck, topic and study-mode selectors for the arena. */
export function ArenaToolbar() {
  const { deck, state, setTopic, setMode } = useStudy()
  const core = STUDY_MODES.filter((m) => modeMeta[m].group === 'core')
  const more = STUDY_MODES.filter((m) => modeMeta[m].group === 'more')
  const current = modeMeta[state.mode]

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 pt-5 pb-4 lg:px-10">
      <h1 className="sr-only">Practice Arena</h1>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="hidden min-w-0 items-center gap-2 md:flex">
          <span className="text-[13px] text-ink-faint">Deck</span>
          <DeckSwitcher variant="compact" fullTitle />
          <span className="hidden text-[13px] text-ink-faint sm:inline">{modeMeta[state.mode].blurb}</span>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <SegmentedControl
            className="min-w-0 flex-1 sm:inline-flex sm:w-auto sm:flex-none"
            stretch
            label="Study mode"
            value={state.mode}
            onChange={setMode}
            options={core.map((m) => ({ value: m, label: modeMeta[m].label, title: modeMeta[m].blurb }))}
          />
          <Menu>
            <MenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors',
                  current.group === 'more' ? 'border-pigment bg-pigment text-pigment-fg' : 'border-line text-ink-muted hover:border-line-strong hover:text-ink',
                )}
              >
                {current.group === 'more' ? current.label : 'More'}
                <ChevronDown className="size-3.5" aria-hidden />
              </button>
            </MenuTrigger>
            <MenuContent align="end" className="w-72">
              <MenuRadioGroup value={state.mode} onValueChange={(v) => setMode(v as typeof state.mode)}>
                {more.map((m) => {
                  const { icon: Icon, label, blurb } = modeMeta[m]
                  return (
                    <MenuRadioItem key={m} value={m} className="items-start py-2">
                      <Icon className="mt-0.5" aria-hidden />
                      <span>
                        <span className="block font-medium">{label}</span>
                        <span className="block text-xs text-ink-muted">{blurb}</span>
                      </span>
                    </MenuRadioItem>
                  )
                })}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
        </div>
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
