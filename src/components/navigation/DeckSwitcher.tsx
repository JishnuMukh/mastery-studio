import { ChevronsUpDown, FilePlus2, FileUp, ListPlus, Settings2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from '@/components/ui/DropdownMenu'
import { useDeckEditor } from '@/features/decks/DeckEditorProvider'
import { cn } from '@/lib/cn'
import { daysUntil } from '@/lib/format'

export function examCountdown(examDate?: string) {
  if (!examDate) return 'No exam date set'
  const d = daysUntil(examDate)
  if (d < 0) return 'Exam date has passed'
  if (d === 0) return 'Exam is today'
  return `Exam in ${d} ${d === 1 ? 'day' : 'days'}`
}

/** Deck picker. `variant` controls the trigger; the menu is shared. */
interface DeckSwitcherProps {
  variant?: 'block' | 'compact' | 'icon'
  align?: 'start' | 'end'
  /** Compact trigger only: show the full deck title instead of the short one. */
  fullTitle?: boolean
}

export function DeckSwitcher({ variant = 'block', align = 'start', fullTitle = false }: DeckSwitcherProps) {
  const { deck, decks, setDeck } = useStudy()
  const { openNewDeck, openDeckEditor } = useDeckEditor()

  let trigger: ReactNode
  if (variant === 'block') {
    trigger = (
      <button
        type="button"
        className="group flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-line-strong data-[state=open]:border-line-strong"
      >
        <span className="flex -space-x-1.5" aria-hidden>
          {deck.topics.slice(0, 3).map((t) => (
            <TopicEmblem key={t.id} topic={t} size={20} className="rounded-[6px] bg-surface ring-2 ring-surface" />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 wrap-anywhere text-[0.8125rem] leading-snug font-semibold text-ink" title={deck.title}>
            {deck.title}
          </span>
          <span className="block truncate text-xs text-ink-muted">{examCountdown(deck.examDate)}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-ink-faint group-hover:text-ink-muted" aria-hidden />
        <span className="sr-only">Switch deck</span>
      </button>
    )
  } else {
    trigger = (
      <button
        type="button"
        aria-label={`Current deck: ${deck.title}. Switch deck`}
        className={cn(
          'flex max-w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 pointer-coarse:min-h-11 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-recessed data-[state=open]:bg-recessed',
          variant === 'icon' && 'size-9 justify-center px-0',
        )}
      >
        {variant === 'compact' ? <span className="truncate">{fullTitle ? deck.title : deck.shortTitle}</span> : null}
        <ChevronsUpDown className="size-3.5 shrink-0 text-ink-faint" aria-hidden />
      </button>
    )
  }

  return (
    <Menu>
      <MenuTrigger asChild>{trigger}</MenuTrigger>
      <MenuContent align={align} className="w-72">
        <MenuLabel>Decks</MenuLabel>
        <MenuRadioGroup value={deck.id} onValueChange={setDeck}>
          {decks.map((d) => (
            <MenuRadioItem key={d.id} value={d.id} className="items-start py-2">
              <span className="mt-0.5 flex -space-x-1" aria-hidden>
                {d.topics.slice(0, 3).map((t) => (
                  <TopicEmblem key={t.id} topic={t} size={16} plate={false} />
                ))}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{d.title}</span>
                <span className="block text-xs text-ink-muted">
                  {d.topics.length} {d.topics.length === 1 ? 'topic' : 'topics'}, {d.questions.length} {d.questions.length === 1 ? 'question' : 'questions'}
                </span>
              </span>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuItem onSelect={() => openDeckEditor('questions')}>
          <ListPlus aria-hidden />
          Add questions…
        </MenuItem>
        <MenuItem onSelect={() => openDeckEditor('details')}>
          <Settings2 aria-hidden />
          Edit deck…
        </MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={() => openNewDeck('create')}>
          <FilePlus2 aria-hidden />
          New deck…
        </MenuItem>
        <MenuItem onSelect={() => openNewDeck('import')}>
          <FileUp aria-hidden />
          Import deck (Markdown or JSON)…
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}
