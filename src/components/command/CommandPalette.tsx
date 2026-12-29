import { Command } from 'cmdk'
import {
  ArchiveRestore,
  FilePlus2,
  FileUp,
  ListPlus,
  Settings2,
  BookOpen,
  CalendarCheck2,
  Check,
  ClipboardCopy,
  Crosshair,
  FileJson,
  FlaskConical,
  Layers,
  ListRestart,
  Monitor,
  Moon,
  Radar,
  Search,
  SkipBack,
  Stamp,
  Sun,
  TriangleAlert,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useDeckEditor } from '@/features/decks/DeckEditorProvider'
import { useStudy } from '@/app/providers/StudyProvider'
import { useTheme, type ThemePreference } from '@/app/providers/ThemeProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Kbd } from '@/components/ui/Kbd'
import { useArena } from '@/features/arena/model/ArenaSessionProvider'
import { INK_COLORS, levelFor } from '@/features/rewards/model/ink'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { useBackup } from '@/features/backups/BackupProvider'
import { modeMeta } from '@/features/arena/model/modes'
import type { StudyMode } from '@/types/deck'
import { useCommandPalette } from './CommandPaletteProvider'

export function CommandPalette() {
  const { open, setOpen } = useCommandPalette()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        hideHeader
        title="Command palette"
        description="Search for a view, topic, study mode or action."
        placement="top"
        className="max-w-[34rem]"
      >
        <PaletteBody close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function PaletteBody({ close }: { close: () => void }) {
  const navigate = useNavigate()
  const { deck, decks, state, setDeck, setTopic } = useStudy()
  const editor = useDeckEditor()
  const { preference, setPreference } = useTheme()
  const arena = useArena()
  const backup = useBackup()
  const rewards = useRewards()
  const inks = INK_COLORS.filter((c) => c.level <= levelFor(rewards.state.ink).level)

  const run = (fn: () => void) => () => {
    close()
    fn()
  }
  const toArena = (fn?: () => void) =>
    run(() => {
      fn?.()
      navigate('/arena')
    })

  return (
    <Command label="Command palette" loop className="flex min-h-0 flex-col">
      <div className="flex items-center gap-2.5 border-b border-line px-4">
        <Search className="size-4 shrink-0 text-ink-faint" aria-hidden />
        <Command.Input
          autoFocus
          placeholder="Search views, topics, modes and actions…"
          className="h-13 w-full bg-transparent text-[0.9375rem] text-ink outline-none placeholder:text-ink-faint focus-visible:outline-none"
        />
        <Kbd>Esc</Kbd>
      </div>
      <Command.List className="max-h-[min(60dvh,420px)] overflow-y-auto overscroll-contain p-1.5 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-faint">
        <Command.Empty className="px-3 py-10 text-center text-sm text-ink-muted">No matching commands. Try a view name, a topic or “theme”.</Command.Empty>

        <Command.Group heading="Go to">
          <Item icon={<CalendarCheck2 />} onSelect={run(() => navigate('/today'))} keywords={['home', 'daily', 'streak', 'quests']}>
            Today
          </Item>
          <Item icon={<Crosshair />} onSelect={run(() => navigate('/arena'))}>
            Practice Arena
          </Item>
          <Item icon={<FlaskConical />} onSelect={run(() => navigate('/challenges'))}>
            Challenge Lab
          </Item>
          <Item icon={<Radar />} onSelect={run(() => navigate('/mastery'))}>
            Mastery Radar
          </Item>
          <Item icon={<TriangleAlert />} onSelect={run(() => navigate('/traps'))}>
            Trap Sheet
          </Item>
          <Item icon={<Stamp />} onSelect={run(() => navigate('/collection'))} keywords={['seals', 'rewards', 'records', 'heatmap', 'level']}>
            Collection
          </Item>
        </Command.Group>

        <Command.Group heading="Session">
          <Item icon={<SkipBack />} onSelect={toArena(arena.jumpToFirst)} keywords={['first', 'start', 'q1']}>
            Jump to question 1
          </Item>
          <Item icon={<ListRestart />} onSelect={toArena(arena.restart)} keywords={['reset', 'again']}>
            Restart session
          </Item>
        </Command.Group>

        <Command.Group heading="Study mode">
          {(Object.keys(modeMeta) as StudyMode[]).map((m) => {
            const Icon = modeMeta[m].icon
            return (
              <Item key={m} icon={<Icon />} onSelect={toArena(() => arena.start({ mode: m, topicId: state.topicId }))} active={state.mode === m} keywords={['mode', modeMeta[m].blurb]}>
                {modeMeta[m].label}
              </Item>
            )
          })}
        </Command.Group>

        <Command.Group heading={`Topic in ${deck.shortTitle}`}>
          <Item icon={<Layers />} onSelect={toArena(() => setTopic('all'))} active={state.topicId === 'all'} keywords={['topic', 'mixed']}>
            All topics
          </Item>
          {deck.topics.map((t) => (
            <Item
              key={t.id}
              icon={<TopicEmblem topic={t} size={18} plate={false} />}
              onSelect={toArena(() => setTopic(t.id))}
              active={state.topicId === t.id}
              keywords={['topic', t.discipline ?? '']}
            >
              {t.name}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Decks">
          {decks.map((d) => (
            <Item key={d.id} icon={<BookOpen />} onSelect={run(() => setDeck(d.id))} active={d.id === deck.id} keywords={['deck', 'switch', ...d.topics.map((t) => t.name)]}>
              {d.title}
            </Item>
          ))}
          <Item icon={<ListPlus />} onSelect={run(() => editor.openDeckEditor('questions'))} keywords={['add', 'question', 'edit', 'deck']}>
            {`Add questions to ${deck.shortTitle}`}
          </Item>
          <Item icon={<Settings2 />} onSelect={run(() => editor.openDeckEditor('details'))} keywords={['edit', 'deck', 'rename', 'delete', 'exam date']}>
            Edit deck details
          </Item>
          <Item icon={<FilePlus2 />} onSelect={run(() => editor.openNewDeck('create'))} keywords={['new', 'create', 'deck']}>
            New deck
          </Item>
          <Item icon={<FileUp />} onSelect={run(() => editor.openNewDeck('import'))} keywords={['import', 'paste', 'markdown', 'json', 'deck']}>
            Import deck from Markdown or JSON
          </Item>
        </Command.Group>

        <Command.Group heading="Theme">
          {(
            [
              ['light', 'Light theme', <Sun key="s" />],
              ['dark', 'Dark theme', <Moon key="m" />],
              ['system', 'Match system theme', <Monitor key="o" />],
            ] as [ThemePreference, string, ReactNode][]
          ).map(([value, label, icon]) => (
            <Item key={value} icon={icon} onSelect={run(() => setPreference(value))} active={preference === value} keywords={['theme', 'appearance', 'color']}>
              {label}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Rewards">
          <Item icon={rewards.state.sound ? <Volume2 /> : <VolumeX />} onSelect={run(() => rewards.setSound(!rewards.state.sound))} keywords={['sound', 'mute', 'audio']}>
            {rewards.state.sound ? 'Turn sound off' : 'Turn sound on'}
          </Item>
          {inks.map((c) => (
            <Item key={c.id} icon={<span className="size-3.5 rounded-full" style={{ background: c.swatch }} />} onSelect={run(() => rewards.setInkColor(c.id))} active={rewards.state.inkColor === c.id} keywords={['ink', 'colour', 'color']}>
              {`${c.name} ink`}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Backup">
          <Item icon={<ArchiveRestore />} onSelect={run(() => backup.open('export'))} keywords={['backup', 'restore']}>
            Open backup utilities
          </Item>
          <Item icon={<FileJson />} onSelect={run(backup.exportJson)} keywords={['backup', 'download']}>
            Export JSON backup
          </Item>
          <Item icon={<Upload />} onSelect={run(() => backup.open('import'))} keywords={['backup', 'upload']}>
            Restore from backup file
          </Item>
          <Item icon={<ClipboardCopy />} onSelect={run(() => void backup.copyCode())} keywords={['backup', 'clipboard']}>
            Copy backup code
          </Item>
        </Command.Group>
      </Command.List>
      <footer className="flex items-center gap-4 border-t border-line px-4 py-2 text-xs text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> Move
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Kbd>↵</Kbd> Run
        </span>
      </footer>
    </Command>
  )
}

interface ItemProps {
  icon: ReactNode
  children: string
  onSelect: () => void
  active?: boolean
  keywords?: string[]
}

function Item({ icon, children, onSelect, active, keywords }: ItemProps) {
  return (
    <Command.Item
      value={children}
      keywords={keywords}
      onSelect={onSelect}
      className="flex h-10 cursor-pointer items-center gap-3 rounded-md px-2.5 text-sm text-ink data-[selected=true]:bg-recessed [&_svg]:size-4 [&_svg]:shrink-0 [&>span:first-child_svg]:text-ink-muted"
    >
      <span className="grid size-5 place-items-center" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {active ? (
        <span className="inline-flex items-center gap-1 text-xs text-ink-faint">
          <Check className="size-3.5" aria-hidden />
          Current
        </span>
      ) : null}
    </Command.Item>
  )
}
