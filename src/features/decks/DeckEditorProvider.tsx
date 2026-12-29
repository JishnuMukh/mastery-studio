import { Download, Plus, Trash2, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useLibrary } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Field, TextArea, TextInput } from '@/components/ui/Field'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import type { Deck, Topic } from '@/types/deck'
import { DEFAULT_TARGET_ACCURACY, DEFAULT_TARGET_PACE_SEC } from '@/features/mastery/model/computeMastery'
import { ImportPanel } from './components/ImportPanel'
import { ChallengesSection, QuestionsSection, TrapsSection, useSaveDeck } from './components/ItemEditors'
import { ACCENTS, deckToJson, newId, normalizeDeck, shortenTitle } from './model/normalize'

export type EditSection = 'details' | 'questions' | 'challenges' | 'traps' | 'import'
type View = { kind: 'new'; tab: 'create' | 'import' } | { kind: 'edit'; section: EditSection }

interface DeckEditorContextValue {
  openNewDeck: (tab?: 'create' | 'import') => void
  openDeckEditor: (section?: EditSection) => void
}

const DeckEditorContext = createContext<DeckEditorContextValue | null>(null)

export function DeckEditorProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View | null>(null)
  const { deck } = useLibrary()
  const value = useMemo<DeckEditorContextValue>(
    () => ({
      openNewDeck: (tab = 'create') => setView({ kind: 'new', tab }),
      openDeckEditor: (section = 'details') => setView({ kind: 'edit', section }),
    }),
    [],
  )
  const editing = view?.kind === 'edit' && deck
  const open = view !== null && (view.kind === 'new' || Boolean(deck))

  return (
    <DeckEditorContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={(o) => !o && setView(null)}>
        {view?.kind === 'new' ? (
          <DialogContent title="Add a deck" description="Any subject: create one here or bring your own questions." className="max-w-2xl">
            <div className="border-b border-line px-5 py-3">
              <SegmentedControl<'create' | 'import'>
                label="How to add a deck"
                value={view.tab}
                onChange={(tab) => setView({ kind: 'new', tab })}
                options={[
                  { value: 'create', label: 'Create in app' },
                  { value: 'import', label: 'Paste or import' },
                ]}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
              {view.tab === 'create' ? (
                <CreatePanel onCreated={() => setView({ kind: 'edit', section: 'questions' })} />
              ) : (
                <ImportPanel mode="new" onDone={() => setView(null)} />
              )}
            </div>
          </DialogContent>
        ) : editing ? (
          <DialogContent title={deck.title} description="Edit the deck and its questions, challenges and traps. Changes save as you go." className="h-[min(90dvh,820px)] max-w-3xl">
            <EditTabs deck={deck} section={view.section} onSection={(section) => setView({ kind: 'edit', section })} />
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5">
              <div className="pb-5">
                {view.section === 'details' ? (
                  <DetailsSection deck={deck} onDeleted={() => setView(null)} />
                ) : view.section === 'questions' ? (
                  <QuestionsSection deck={deck} />
                ) : view.section === 'challenges' ? (
                  <ChallengesSection deck={deck} />
                ) : view.section === 'traps' ? (
                  <TrapsSection deck={deck} />
                ) : (
                  <ImportPanel key={deck.id} mode="merge" target={deck} onDone={() => setView({ kind: 'edit', section: 'questions' })} />
                )}
              </div>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </DeckEditorContext.Provider>
  )
}

export function useDeckEditor() {
  const ctx = useContext(DeckEditorContext)
  if (!ctx) throw new Error('useDeckEditor must be used inside DeckEditorProvider')
  return ctx
}

function EditTabs({ deck, section, onSection }: { deck: Deck; section: EditSection; onSection: (s: EditSection) => void }) {
  const tabs: [EditSection, string, number | null][] = [
    ['details', 'Details', null],
    ['questions', 'Questions', deck.questions.length],
    ['challenges', 'Challenges', deck.challenges.length],
    ['traps', 'Traps', deck.traps.length],
    ['import', 'Add from text', null],
  ]
  return (
    <div role="tablist" aria-label="Deck editor sections" className="scrollbar-none flex gap-1 overflow-x-auto border-b border-line px-3">
      {tabs.map(([id, label, count]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={section === id}
          onClick={() => onSection(id)}
          className={cn(
            'relative flex shrink-0 items-center gap-1.5 px-2.5 py-2.5 text-[0.8125rem] font-medium whitespace-nowrap text-ink-muted transition-colors hover:text-ink',
            section === id && 'text-ink after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-ink',
          )}
        >
          {label}
          {count !== null ? <span className="rounded bg-recessed px-1 font-mono text-[0.6875rem] text-ink-muted tabular">{count}</span> : null}
        </button>
      ))}
    </div>
  )
}

/* ---------- Create ---------- */

function CreatePanel({ onCreated }: { onCreated: () => void }) {
  const { saveDeck } = useLibrary()
  const notify = useToast()
  const [title, setTitle] = useState('')
  const [examDate, setExamDate] = useState('')
  const [topics, setTopics] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function create() {
    if (!title.trim()) return setError('Give the deck a title.')
    const names = [...new Set(topics.split(/\n|,/).map((t) => t.trim()).filter(Boolean))]
    const result = normalizeDeck({ title, examDate: examDate || undefined, topics: names.length ? names : ['General'] }, { source: 'created', allowEmpty: true })
    if (!result.deck) return setError(result.errors[0]?.message ?? 'Could not create the deck.')
    await saveDeck(result.deck, { select: true })
    notify(`Created ${result.deck.title}`)
    onCreated()
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void create()
      }}
    >
      <Field label="Deck title" error={error}>
        {(p) => <TextInput {...p} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Organic Chemistry II – Final" autoFocus />}
      </Field>
      <Field label="Exam date" hint="Optional. Shows a countdown.">
        {(p) => <TextInput {...p} type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="max-w-48" />}
      </Field>
      <Field label="Topics" hint="One per line or separated by commas. You can add more later.">
        {(p) => <TextArea {...p} value={topics} onChange={(e) => setTopics(e.target.value)} rows={4} placeholder={'Alkenes\nAromatic compounds\nReaction mechanisms'} />}
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary">
          Create deck and add questions
        </Button>
      </div>
    </form>
  )
}

/* ---------- Details ---------- */

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function DetailsSection({ deck, onDeleted }: { deck: Deck; onDeleted: () => void }) {
  const save = useSaveDeck()
  const { deleteDeck } = useLibrary()
  const notify = useToast()
  const [title, setTitle] = useState(deck.title)
  const [shortTitle, setShortTitle] = useState(deck.shortTitle)
  const [description, setDescription] = useState(deck.description)
  const [examDate, setExamDate] = useState(deck.examDate ?? '')
  const [target, setTarget] = useState(String(Math.round((deck.targetAccuracy ?? DEFAULT_TARGET_ACCURACY) * 100)))
  const [pace, setPace] = useState(String(deck.targetPaceSec ?? DEFAULT_TARGET_PACE_SEC))
  const [topics, setTopics] = useState<Topic[]>(deck.topics)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const usage = useCallback(
    (id: string) => deck.questions.filter((q) => q.topicId === id).length + deck.challenges.filter((c) => c.topicId === id).length + deck.traps.filter((t) => t.topicId === id).length,
    [deck],
  )

  function submit() {
    if (!title.trim()) return setError('The deck needs a title.')
    const cleaned = topics.map((t) => ({ ...t, name: t.name.trim(), shortName: t.shortName.trim() || shortenTitle(t.name.trim(), 22) }))
    if (cleaned.some((t) => !t.name)) return setError('Every topic needs a name.')
    if (!cleaned.length) return setError('Keep at least one topic.')
    const t = Number(target)
    const p = Number(pace)
    void save(
      {
        ...deck,
        title: title.trim(),
        shortTitle: shortTitle.trim() || shortenTitle(title.trim()),
        description: description.trim(),
        examDate: /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? examDate : undefined,
        targetAccuracy: Number.isFinite(t) && t > 0 && t <= 100 ? t / 100 : undefined,
        targetPaceSec: Number.isFinite(p) && p > 0 ? Math.round(p) : undefined,
        topics: cleaned,
      },
      'Deck details saved',
    ).then(() => setError(null))
  }

  function exportDeck() {
    const url = URL.createObjectURL(new Blob([deckToJson(deck)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${deck.shortTitle.replace(/[^\w-]+/g, '-').toLowerCase() || 'deck'}.json`
    document.body.append(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    notify('Deck exported as JSON')
  }

  return (
    <div className="space-y-8">
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Field label="Title">{(p) => <TextInput {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <Field label="Short title" hint="Used where space is tight.">
            {(p) => <TextInput {...p} value={shortTitle} onChange={(e) => setShortTitle(e.target.value)} maxLength={28} />}
          </Field>
        </div>
        <Field label="Description">{(p) => <TextArea {...p} value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />}</Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Exam date">{(p) => <TextInput {...p} type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />}</Field>
          <Field label="Target accuracy (%)">{(p) => <TextInput {...p} value={target} onChange={(e) => setTarget(e.target.value)} inputMode="numeric" />}</Field>
          <Field label="Target pace (s per question)">{(p) => <TextInput {...p} value={pace} onChange={(e) => setPace(e.target.value)} inputMode="numeric" />}</Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-1 text-[0.8125rem] font-medium">Topics</legend>
          <ul className="space-y-2">
            {topics.map((t, i) => {
              const used = usage(t.id)
              return (
                <li key={t.id} className={`accent-${t.accent} flex items-center gap-2`}>
                  <TopicEmblem topic={{ ...t, name: t.name || '?' }} size={30} />
                  <TextInput value={t.name} onChange={(e) => setTopics((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} aria-label={`Topic ${i + 1} name`} className="min-w-0 flex-1" />
                  <TextInput
                    value={t.discipline ?? ''}
                    onChange={(e) => setTopics((list) => list.map((x, j) => (j === i ? { ...x, discipline: e.target.value || undefined } : x)))}
                    aria-label={`Topic ${i + 1} subject label`}
                    placeholder="Subject (optional)"
                    className="hidden w-44 sm:block"
                  />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    disabled={used > 0 || topics.length === 1}
                    aria-label={used ? `${t.name} has ${used} items; move or delete them first` : `Remove topic ${t.name}`}
                    title={used ? `${used} item${used === 1 ? '' : 's'} use this topic` : undefined}
                    onClick={() => setTopics((list) => list.filter((_, j) => j !== i))}
                  >
                    <X aria-hidden />
                  </Button>
                </li>
              )
            })}
          </ul>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setTopics((list) => [...list, { id: newId('topic'), name: '', shortName: '', accent: ACCENTS[list.length % ACCENTS.length]!, emblem: 'monogram' }])}
          >
            <Plus aria-hidden />
            Add topic
          </Button>
        </fieldset>

        {error ? (
          <p role="alert" className="text-[0.8125rem] font-medium text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" variant="primary">
            Save details
          </Button>
        </div>
      </form>

      <section className="space-y-3 border-t border-line pt-6">
        <h3 className="text-[0.8125rem] font-semibold">Share or remove</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={exportDeck}>
            <Download aria-hidden />
            Export deck as JSON
          </Button>
          {confirmDelete ? (
            <span className="flex flex-wrap items-center gap-2">
              <Button
                variant="danger"
                onClick={() =>
                  void deleteDeck(deck.id).then(() => {
                    notify(`Deleted ${deck.title}`)
                    onDeleted()
                  })
                }
              >
                <Trash2 aria-hidden />
                Delete permanently
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Keep deck
              </Button>
            </span>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden />
              Delete deck…
            </Button>
          )}
        </div>
        {confirmDelete ? (
          <p role="alert" className="text-[0.8125rem] text-danger">
            This deletes {count(deck.questions.length, 'question')}, {count(deck.challenges.length, 'challenge')}, {count(deck.traps.length, 'trap')} and every answer saved for this deck. It can&rsquo;t be undone; export a backup first if you might want it back.
          </p>
        ) : (
          <p className="text-xs text-ink-muted">Exported decks can be imported on another device or shared with classmates. Progress is not included; use Backup for that.</p>
        )}
      </section>
    </div>
  )
}
