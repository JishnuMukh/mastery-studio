import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useLibrary } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { Field, Select, TextArea, TextInput } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import {
  MAX_OPTIONS,
  MIN_OPTIONS,
  type Challenge,
  type ContextBlock,
  type Deck,
  type Difficulty,
  type Question,
  type Topic,
  type Trap,
  type TrapSeverity,
} from '@/types/deck'
import { ACCENTS, newId, shortenTitle } from '../model/normalize'

/* ---------- Shared helpers ---------- */

export function useSaveDeck() {
  const { saveDeck } = useLibrary()
  const notify = useToast()
  return async (deck: Deck, message?: string) => {
    try {
      await saveDeck({ ...deck, updatedAt: new Date().toISOString() })
      if (message) notify(message)
      return true
    } catch {
      notify('Could not save. Storage in this browser may be full or blocked.', 'info')
      return false
    }
  }
}

const NEW_TOPIC = '__new-topic__'

/** Topic select with an inline "New topic" option. Returns the deck with the topic added if needed. */
function TopicPicker({ deck, value, onChange, newName, onNewName }: { deck: Deck; value: string; onChange: (v: string) => void; newName: string; onNewName: (v: string) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Field label="Topic">
        {(p) => (
          <Select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
            {deck.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
            <option value={NEW_TOPIC}>New topic…</option>
          </Select>
        )}
      </Field>
      {value === NEW_TOPIC ? (
        <Field label="New topic name">{(p) => <TextInput {...p} value={newName} onChange={(e) => onNewName(e.target.value)} placeholder="e.g. Thermodynamics" />}</Field>
      ) : null}
    </div>
  )
}

/** Resolves the picker into a topic id, adding a new topic to the deck when chosen. */
function resolveTopic(deck: Deck, value: string, newName: string): { deck: Deck; topicId: string } | { error: string } {
  if (value !== NEW_TOPIC) return { deck, topicId: value }
  const name = newName.trim()
  if (!name) return { error: 'Name the new topic.' }
  const existing = deck.topics.find((t) => t.name.toLowerCase() === name.toLowerCase())
  if (existing) return { deck, topicId: existing.id }
  const topic: Topic = { id: newId('topic'), name, shortName: shortenTitle(name, 22), accent: ACCENTS[deck.topics.length % ACCENTS.length]!, emblem: 'monogram' }
  return { deck: { ...deck, topics: [...deck.topics, topic] }, topicId: topic.id }
}

const DIFFICULTY_OPTIONS: Difficulty[] = ['foundational', 'intermediate', 'advanced']
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function DeleteButton({ onConfirm, label }: { onConfirm: () => void; label: string }) {
  const [armed, setArmed] = useState(false)
  if (armed)
    return (
      <span className="flex items-center gap-1">
        <Button size="sm" variant="danger" onClick={onConfirm} aria-label={`Confirm delete ${label}`}>
          Delete
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={() => setArmed(false)} aria-label="Cancel delete">
          <X aria-hidden />
        </Button>
      </span>
    )
  return (
    <Button size="icon-sm" variant="ghost" onClick={() => setArmed(true)} aria-label={`Delete ${label}`}>
      <Trash2 aria-hidden />
    </Button>
  )
}

interface ListShellProps<T> {
  deck: Deck
  items: T[]
  noun: string
  emptyHint: ReactNode
  text: (item: T) => string
  meta: (item: T) => string
  onAdd: () => void
  onEdit: (item: T) => void
  onDelete: (item: T) => void
  topicOf: (item: T) => string
  id: (item: T) => string
}

function ListShell<T>({ deck, items, noun, emptyHint, text, meta, onAdd, onEdit, onDelete, topicOf, id }: ListShellProps<T>) {
  const [query, setQuery] = useState('')
  const [topicId, setTopicId] = useState('all')
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => (topicId === 'all' || topicOf(item) === topicId) && (!q || text(item).toLowerCase().includes(q)))
  }, [items, query, topicId, text, topicOf])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${noun}s`} aria-label={`Search ${noun}s`} className="pl-8" type="search" />
        </div>
        {deck.topics.length > 1 ? (
          <Select value={topicId} onChange={(e) => setTopicId(e.target.value)} aria-label="Filter by topic" className="w-auto min-w-36">
            <option value="all">All topics</option>
            {deck.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        ) : null}
        <Button variant="primary" onClick={onAdd}>
          <Plus aria-hidden />
          Add {noun}
        </Button>
      </div>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line-strong px-4 py-10 text-center text-sm text-ink-muted">{emptyHint}</div>
      ) : filtered.length === 0 ? (
        <p className="px-1 py-6 text-center text-sm text-ink-muted">No {noun}s match.</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {filtered.map((item) => {
            const topic = deck.topics.find((t) => t.id === topicOf(item))
            return (
              <li key={id(item)} className={cn('flex items-start gap-3 px-3 py-2.5', topic && `accent-${topic.accent}`)}>
                {topic ? <TopicEmblem topic={topic} size={22} className="mt-0.5" /> : null}
                <button type="button" onClick={() => onEdit(item)} className="min-w-0 flex-1 text-left">
                  <span className="line-clamp-2 text-[0.8125rem] font-medium text-ink">{text(item)}</span>
                  <span className="block truncate text-xs text-ink-muted">{meta(item)}</span>
                </button>
                <span className="flex shrink-0 items-center">
                  <Button size="icon-sm" variant="ghost" onClick={() => onEdit(item)} aria-label={`Edit ${noun}: ${text(item).slice(0, 60)}`}>
                    <Pencil aria-hidden />
                  </Button>
                  <DeleteButton label={`${noun}: ${text(item).slice(0, 60)}`} onConfirm={() => onDelete(item)} />
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-xs text-ink-faint">
        {items.length} {noun}
        {items.length === 1 ? '' : 's'} in this deck
      </p>
    </div>
  )
}

function FormShell({ title, onCancel, onSubmit, error, children }: { title: string; onCancel: () => void; onSubmit: () => void; error: string | null; children: ReactNode }) {
  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        onSubmit()
      }}
      className="space-y-4"
      noValidate
    >
      <h3 className="text-[0.875rem] font-semibold">{title}</h3>
      {children}
      {error ? (
        <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-[0.8125rem] text-danger">
          {error}
        </p>
      ) : null}
      <div className="sticky bottom-0 -mx-5 flex justify-end gap-2 border-t border-line bg-surface-raised px-5 py-3">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">
          <Check aria-hidden />
          Save
        </Button>
      </div>
    </form>
  )
}

/* ---------- Questions ---------- */

export function QuestionsSection({ deck }: { deck: Deck }) {
  const save = useSaveDeck()
  const [editing, setEditing] = useState<Question | 'new' | null>(null)
  if (editing) return <QuestionForm deck={deck} question={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
  return (
    <ListShell
      deck={deck}
      items={deck.questions}
      noun="question"
      emptyHint="No questions yet. Add one here, or paste a batch under “Add from text”."
      text={(q) => q.prompt}
      meta={(q) => `${capital(q.difficulty)} · ${q.options.length} options · answer ${String.fromCharCode(65 + q.answerIndex)}`}
      topicOf={(q) => q.topicId}
      id={(q) => q.id}
      onAdd={() => setEditing('new')}
      onEdit={setEditing}
      onDelete={(q) =>
        void save(
          {
            ...deck,
            questions: deck.questions.filter((x) => x.id !== q.id),
            traps: deck.traps.map((t) => (t.relatedQuestionId === q.id ? { ...t, relatedQuestionId: undefined } : t)),
          },
          'Question deleted',
        )
      }
    />
  )
}

function QuestionForm({ deck, question, onClose }: { deck: Deck; question: Question | null; onClose: () => void }) {
  const save = useSaveDeck()
  const [topicId, setTopicId] = useState(question?.topicId ?? deck.topics[0]?.id ?? NEW_TOPIC)
  const [newTopic, setNewTopic] = useState('')
  const [prompt, setPrompt] = useState(question?.prompt ?? '')
  const [options, setOptions] = useState<string[]>(question?.options ?? ['', '', '', ''])
  const [answer, setAnswer] = useState(question?.answerIndex ?? 0)
  const [explanation, setExplanation] = useState(question?.explanation ?? '')
  const [difficulty, setDifficulty] = useState<Difficulty>(question?.difficulty ?? 'intermediate')
  const [contextKind, setContextKind] = useState<'none' | 'code' | 'formula'>(question?.context?.kind ?? 'none')
  const [contextText, setContextText] = useState(question?.context ? (question.context.kind === 'code' ? question.context.code : question.context.lines.join('\n')) : '')
  const [contextLang, setContextLang] = useState(question?.context?.kind === 'code' ? question.context.language : 'python')
  const [error, setError] = useState<string | null>(null)

  function submit() {
    if (!prompt.trim()) return setError('Write the question.')
    const filled = options.map((o, i) => ({ text: o.trim(), i })).filter((o) => o.text)
    if (filled.length < MIN_OPTIONS) return setError(`Fill in at least ${MIN_OPTIONS} options.`)
    const answerPos = filled.findIndex((o) => o.i === answer)
    if (answerPos < 0) return setError('The option marked correct is empty. Mark a filled option as correct.')
    const resolved = resolveTopic(deck, topicId, newTopic)
    if ('error' in resolved) return setError(resolved.error)
    let context: ContextBlock | undefined
    if (contextKind === 'code' && contextText.trim()) context = { kind: 'code', language: contextLang.trim() || 'text', code: contextText.replace(/\s+$/, '') }
    if (contextKind === 'formula' && contextText.trim()) context = { kind: 'formula', lines: contextText.split('\n').map((l) => l.trim()).filter(Boolean) }
    const next: Question = {
      id: question?.id ?? newId('q'),
      topicId: resolved.topicId,
      difficulty,
      prompt: prompt.trim(),
      options: filled.map((o) => o.text),
      answerIndex: answerPos,
      explanation: explanation.trim(),
      ...(context ? { context } : {}),
      ...(question?.trap ? { trap: question.trap } : {}),
    }
    const questions = question ? resolved.deck.questions.map((q) => (q.id === question.id ? next : q)) : [...resolved.deck.questions, next]
    void save({ ...resolved.deck, questions }, question ? 'Question updated' : 'Question added').then((ok) => ok && onClose())
  }

  return (
    <FormShell title={question ? 'Edit question' : 'New question'} onCancel={onClose} onSubmit={submit} error={error}>
      <TopicPicker deck={deck} value={topicId} onChange={setTopicId} newName={newTopic} onNewName={setNewTopic} />
      <Field label="Question">{(p) => <TextArea {...p} value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} placeholder="What do you want to ask?" />}</Field>

      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-[0.8125rem] font-medium">Options</legend>
        <p className="-mt-1 text-xs text-ink-muted">Select the correct one. Empty options are left out.</p>
        {options.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <label className="flex items-center gap-2">
              <input type="radio" name="correct-option" checked={answer === i} onChange={() => setAnswer(i)} className="size-4 accent-[var(--success)]" aria-label={`Option ${String.fromCharCode(65 + i)} is correct`} />
              <span className="w-4 font-mono text-xs text-ink-muted">{String.fromCharCode(65 + i)}</span>
            </label>
            <TextInput
              value={o}
              onChange={(e) => setOptions((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
              aria-label={`Option ${String.fromCharCode(65 + i)}`}
              placeholder={i === 0 ? 'First option' : ''}
              className={cn(answer === i && 'border-success-line')}
            />
            {options.length > MIN_OPTIONS ? (
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Remove option ${String.fromCharCode(65 + i)}`}
                onClick={() => {
                  setOptions((list) => list.filter((_, j) => j !== i))
                  setAnswer((a) => (a === i ? 0 : a > i ? a - 1 : a))
                }}
              >
                <X aria-hidden />
              </Button>
            ) : null}
          </div>
        ))}
        {options.length < MAX_OPTIONS ? (
          <Button size="sm" variant="ghost" onClick={() => setOptions((l) => [...l, ''])}>
            <Plus aria-hidden />
            Add option
          </Button>
        ) : null}
      </fieldset>

      <Field label="Explanation" hint="Shown after the answer is checked.">
        {(p) => <TextArea {...p} value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={3} />}
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Difficulty">
          {(p) => (
            <Select {...p} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
              {DIFFICULTY_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {capital(d)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Extra material">
          {(p) => (
            <Select {...p} value={contextKind} onChange={(e) => setContextKind(e.target.value as typeof contextKind)}>
              <option value="none">None</option>
              <option value="code">Code snippet</option>
              <option value="formula">Formula or data lines</option>
            </Select>
          )}
        </Field>
      </div>
      {contextKind !== 'none' ? (
        <div className="space-y-3">
          {contextKind === 'code' ? <Field label="Language">{(p) => <TextInput {...p} value={contextLang} onChange={(e) => setContextLang(e.target.value)} className="max-w-48" />}</Field> : null}
          <Field label={contextKind === 'code' ? 'Code' : 'Lines'} hint={contextKind === 'formula' ? 'One line per row, e.g. an equation or a data point.' : undefined}>
            {(p) => <TextArea {...p} value={contextText} onChange={(e) => setContextText(e.target.value)} rows={5} spellCheck={false} className="font-mono text-[0.78125rem]" />}
          </Field>
        </div>
      ) : null}
    </FormShell>
  )
}

/* ---------- Challenges ---------- */

export function ChallengesSection({ deck }: { deck: Deck }) {
  const save = useSaveDeck()
  const [editing, setEditing] = useState<Challenge | 'new' | null>(null)
  if (editing) return <ChallengeForm deck={deck} challenge={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
  return (
    <ListShell
      deck={deck}
      items={deck.challenges}
      noun="challenge"
      emptyHint="Challenges are longer tasks with hints and a model answer: proofs, essays, code, calculations."
      text={(c) => c.title}
      meta={(c) => `${c.kind === 'code' ? `Code (${c.language})` : 'Written'} · ${capital(c.difficulty)} · ${c.estimatedMinutes} min`}
      topicOf={(c) => c.topicId}
      id={(c) => c.id}
      onAdd={() => setEditing('new')}
      onEdit={setEditing}
      onDelete={(c) => void save({ ...deck, challenges: deck.challenges.filter((x) => x.id !== c.id) }, 'Challenge deleted')}
    />
  )
}

function ChallengeForm({ deck, challenge, onClose }: { deck: Deck; challenge: Challenge | null; onClose: () => void }) {
  const save = useSaveDeck()
  const [topicId, setTopicId] = useState(challenge?.topicId ?? deck.topics[0]?.id ?? NEW_TOPIC)
  const [newTopic, setNewTopic] = useState('')
  const [title, setTitle] = useState(challenge?.title ?? '')
  const [kind, setKind] = useState<Challenge['kind']>(challenge?.kind ?? 'written')
  const [language, setLanguage] = useState(challenge && challenge.kind === 'code' ? challenge.language : 'python')
  const [minutes, setMinutes] = useState(String(challenge?.estimatedMinutes ?? 15))
  const [difficulty, setDifficulty] = useState<Difficulty>(challenge?.difficulty ?? 'intermediate')
  const [prompt, setPrompt] = useState(challenge?.prompt ?? '')
  const [requirements, setRequirements] = useState(challenge?.requirements.join('\n') ?? '')
  const [hints, setHints] = useState(challenge?.hints.join('\n') ?? '')
  const [starter, setStarter] = useState(challenge?.starter ?? '')
  const [solution, setSolution] = useState(challenge?.solution ?? '')
  const [expected, setExpected] = useState(challenge?.expected ?? '')
  const [error, setError] = useState<string | null>(null)
  const split = (s: string) => s.split('\n').map((l) => l.replace(/^\s*[-*•]\s+/, '').trim()).filter(Boolean)
  const mono = kind === 'code' ? 'font-mono text-[0.78125rem]' : ''

  function submit() {
    if (!title.trim()) return setError('Give the challenge a title.')
    if (!prompt.trim()) return setError('Describe the task.')
    const resolved = resolveTopic(deck, topicId, newTopic)
    if ('error' in resolved) return setError(resolved.error)
    const mins = Number(minutes)
    const next: Challenge = {
      id: challenge?.id ?? newId('ch'),
      topicId: resolved.topicId,
      title: title.trim(),
      kind,
      difficulty,
      estimatedMinutes: Number.isFinite(mins) && mins > 0 ? Math.round(mins) : 15,
      prompt: prompt.trim(),
      requirements: split(requirements),
      language: kind === 'written' ? 'notes' : language.trim().toLowerCase() || 'text',
      starter,
      hints: split(hints),
      solution,
      expected: expected.trim(),
    }
    const challenges = challenge ? resolved.deck.challenges.map((c) => (c.id === challenge.id ? next : c)) : [...resolved.deck.challenges, next]
    void save({ ...resolved.deck, challenges }, challenge ? 'Challenge updated' : 'Challenge added').then((ok) => ok && onClose())
  }

  return (
    <FormShell title={challenge ? 'Edit challenge' : 'New challenge'} onCancel={onClose} onSubmit={submit} error={error}>
      <TopicPicker deck={deck} value={topicId} onChange={setTopicId} newName={newTopic} onNewName={setNewTopic} />
      <Field label="Title">{(p) => <TextInput {...p} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Prove the sum of the first n odd numbers is n²" />}</Field>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Answer type" className="sm:col-span-2">
          {(p) => (
            <Select {...p} value={kind} onChange={(e) => setKind(e.target.value as Challenge['kind'])}>
              <option value="written">Written (essay, proof, working)</option>
              <option value="code">Code</option>
            </Select>
          )}
        </Field>
        <Field label="Minutes">{(p) => <TextInput {...p} value={minutes} onChange={(e) => setMinutes(e.target.value)} inputMode="numeric" />}</Field>
        <Field label="Difficulty">
          {(p) => (
            <Select {...p} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
              {DIFFICULTY_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {capital(d)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      {kind === 'code' ? <Field label="Language">{(p) => <TextInput {...p} value={language} onChange={(e) => setLanguage(e.target.value)} className="max-w-48" />}</Field> : null}
      <Field label="Task">{(p) => <TextArea {...p} value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} />}</Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Requirements" hint="One per line.">
          {(p) => <TextArea {...p} value={requirements} onChange={(e) => setRequirements(e.target.value)} rows={3} />}
        </Field>
        <Field label="Hints" hint="One per line, revealed one at a time.">
          {(p) => <TextArea {...p} value={hints} onChange={(e) => setHints(e.target.value)} rows={3} />}
        </Field>
      </div>
      <Field label={kind === 'code' ? 'Starter code' : 'Starting notes'} hint="Pre-filled in the scratchpad. Optional.">
        {(p) => <TextArea {...p} value={starter} onChange={(e) => setStarter(e.target.value)} rows={4} spellCheck={false} className={mono} />}
      </Field>
      <Field label={kind === 'code' ? 'Reference solution' : 'Model answer'}>
        {(p) => <TextArea {...p} value={solution} onChange={(e) => setSolution(e.target.value)} rows={5} spellCheck={kind !== 'code'} className={mono} />}
      </Field>
      <Field label={kind === 'code' ? 'Expected output' : 'What a good answer shows'}>
        {(p) => <TextArea {...p} value={expected} onChange={(e) => setExpected(e.target.value)} rows={2} />}
      </Field>
    </FormShell>
  )
}

/* ---------- Traps ---------- */

const SEVERITY_OPTIONS: TrapSeverity[] = ['critical', 'high', 'moderate']

export function TrapsSection({ deck }: { deck: Deck }) {
  const save = useSaveDeck()
  const [editing, setEditing] = useState<Trap | 'new' | null>(null)
  if (editing) return <TrapForm deck={deck} trap={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
  return (
    <ListShell
      deck={deck}
      items={deck.traps}
      noun="trap"
      emptyHint="Traps are common mistakes: what people wrongly believe, and what is actually true."
      text={(t) => t.title}
      meta={(t) => `${capital(t.severity)} · ${t.misconception}`}
      topicOf={(t) => t.topicId}
      id={(t) => t.id}
      onAdd={() => setEditing('new')}
      onEdit={setEditing}
      onDelete={(t) => void save({ ...deck, traps: deck.traps.filter((x) => x.id !== t.id) }, 'Trap deleted')}
    />
  )
}

function TrapForm({ deck, trap, onClose }: { deck: Deck; trap: Trap | null; onClose: () => void }) {
  const save = useSaveDeck()
  const [topicId, setTopicId] = useState(trap?.topicId ?? deck.topics[0]?.id ?? NEW_TOPIC)
  const [newTopic, setNewTopic] = useState('')
  const [title, setTitle] = useState(trap?.title ?? '')
  const [sev, setSev] = useState<TrapSeverity>(trap?.severity ?? 'high')
  const [misconception, setMisconception] = useState(trap?.misconception ?? '')
  const [correction, setCorrection] = useState(trap?.correction ?? '')
  const [explanation, setExplanation] = useState(trap?.explanation ?? '')
  const [related, setRelated] = useState(trap?.relatedQuestionId ?? '')
  const [error, setError] = useState<string | null>(null)
  const topicQuestions = deck.questions.filter((q) => q.topicId === topicId)

  function submit() {
    if (!title.trim()) return setError('Give the trap a short title.')
    if (!misconception.trim() || !correction.trim()) return setError('Fill in both the misconception and the correction.')
    const resolved = resolveTopic(deck, topicId, newTopic)
    if ('error' in resolved) return setError(resolved.error)
    const next: Trap = {
      id: trap?.id ?? newId('trap'),
      topicId: resolved.topicId,
      title: title.trim(),
      severity: sev,
      misconception: misconception.trim(),
      correction: correction.trim(),
      explanation: explanation.trim(),
      ...(related && deck.questions.some((q) => q.id === related) ? { relatedQuestionId: related } : {}),
    }
    const traps = trap ? resolved.deck.traps.map((t) => (t.id === trap.id ? next : t)) : [...resolved.deck.traps, next]
    void save({ ...resolved.deck, traps }, trap ? 'Trap updated' : 'Trap added').then((ok) => ok && onClose())
  }

  return (
    <FormShell title={trap ? 'Edit trap' : 'New trap'} onCancel={onClose} onSubmit={submit} error={error}>
      <TopicPicker deck={deck} value={topicId} onChange={setTopicId} newName={newTopic} onNewName={setNewTopic} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <Field label="Title">{(p) => <TextInput {...p} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Correlation is not causation" />}</Field>
        <Field label="Severity">
          {(p) => (
            <Select {...p} value={sev} onChange={(e) => setSev(e.target.value as TrapSeverity)}>
              {SEVERITY_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {capital(s)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Common misconception">{(p) => <TextArea {...p} value={misconception} onChange={(e) => setMisconception(e.target.value)} rows={2} />}</Field>
      <Field label="Correct interpretation">{(p) => <TextArea {...p} value={correction} onChange={(e) => setCorrection(e.target.value)} rows={2} />}</Field>
      <Field label="Why it matters" hint="Optional.">
        {(p) => <TextArea {...p} value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={2} />}
      </Field>
      {topicQuestions.length ? (
        <Field label="Related question" hint="Optional. Adds a “Practise the related question” link.">
          {(p) => (
            <Select {...p} value={related} onChange={(e) => setRelated(e.target.value)}>
              <option value="">None</option>
              {topicQuestions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.prompt.length > 80 ? `${q.prompt.slice(0, 80)}…` : q.prompt}
                </option>
              ))}
            </Select>
          )}
        </Field>
      ) : null}
    </FormShell>
  )
}
