import { ChevronDown, Layers } from 'lucide-react'
import { useStudy } from '@/app/providers/StudyProvider'
import { DeckSwitcher } from '@/components/navigation/DeckSwitcher'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '@/components/ui/DropdownMenu'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cn } from '@/lib/cn'
import { STUDY_MODES } from '@/types/deck'
import { useState } from 'react'
import { useArena } from '../model/ArenaSessionProvider'
import { modeMeta } from '../model/modes'

/** Deck, topic and study-mode selectors for the arena. */
export function ArenaToolbar() {
  const { deck, state, setTopic, setMode, topicById } = useStudy()
  const { session } = useArena()
  const [open, setOpen] = useState(false)
  const core = STUDY_MODES.filter((m) => modeMeta[m].group === 'core')
  const more = STUDY_MODES.filter((m) => modeMeta[m].group === 'more')
  const current = modeMeta[state.mode]

  // Past the first question the setup is settled, so it folds away and leaves the room to the question.
  if (session.index > 0 && !session.completedAt && !open) {
    return (
      <div className="mx-auto flex w-full max-w-[76rem] items-center gap-2 px-4 py-2.5 text-[0.8125rem] text-ink-muted lg:px-10">
        <h1 className="sr-only">Practice Arena</h1>
        <span className="font-medium text-ink">{current.label}</span>
        <span aria-hidden>·</span>
        <span className="min-w-0 truncate">{state.topicId === 'all' ? 'All topics' : topicById(state.topicId)?.name}</span>
        <button type="button" onClick={() => setOpen(true)} className="-my-1.5 ml-auto rounded-md px-2 py-2.5 font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
          Change mode or topic
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[76rem] px-4 pt-5 pb-4 lg:px-10">
      <h1 className="sr-only">Practice Arena</h1>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="hidden min-w-0 items-center gap-2 md:flex">
          <span className="text-[0.8125rem] text-ink-faint">Deck</span>
          <DeckSwitcher variant="compact" fullTitle />
          <span className="hidden text-[0.8125rem] text-ink-faint sm:inline">{modeMeta[state.mode].blurb}</span>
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
                  'inline-flex h-9 pointer-coarse:h-11 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[0.8125rem] font-medium transition-colors',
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
