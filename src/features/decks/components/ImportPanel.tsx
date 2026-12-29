import { AlertTriangle, Download, FileText, Upload } from 'lucide-react'
import { useDeferredValue, useId, useMemo, useState, type ChangeEvent } from 'react'
import { useLibrary } from '@/app/providers/StudyProvider'
import { TopicEmblem } from '@/components/shared/TopicEmblem'
import { Button } from '@/components/ui/Button'
import { TextArea } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import type { Deck } from '@/types/deck'
import { importDeckText } from '../model/importDeck'
import { JSON_TEMPLATE, MARKDOWN_TEMPLATE } from '../model/markdown'
import { mergeDecks } from '../model/normalize'

const MAX_BYTES = 5_000_000

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * Paste or upload a deck as Markdown or JSON. In `new` mode it creates a deck;
 * in `merge` mode it adds the content to `target`.
 */
export function ImportPanel({ mode, target, onDone }: { mode: 'new' | 'merge'; target?: Deck; onDone: (deck: Deck) => void }) {
  const { saveDeck } = useLibrary()
  const notify = useToast()
  const [source, setSource] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const textId = useId()
  const fileId = useId()
  const deferred = useDeferredValue(source)

  const fallbackTitle = mode === 'merge' ? (target?.title ?? 'Imported') : (fileName?.replace(/\.(json|md|markdown|txt)$/i, '') ?? undefined)
  const result = useMemo(
    () => (deferred.trim() ? importDeckText(deferred, { source: 'imported', fallbackTitle, allowEmpty: false }) : null),
    [deferred, fallbackTitle],
  )

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setFileError(null)
    if (file.size > MAX_BYTES) {
      setFileError('This file is larger than 5 MB. Split it into smaller decks.')
      return
    }
    setFileName(file.name)
    setSource(await file.text())
  }

  async function commit() {
    if (!result?.deck || busy) return
    setBusy(true)
    try {
      if (mode === 'merge' && target) {
        const { deck, added } = mergeDecks(target, result.deck)
        await saveDeck(deck)
        const parts = [added.questions && plural(added.questions, 'question'), added.challenges && plural(added.challenges, 'challenge'), added.traps && plural(added.traps, 'trap')].filter(Boolean)
        notify(`Added ${parts.join(', ') || 'nothing new'} to ${deck.shortTitle}`)
        onDone(deck)
      } else {
        await saveDeck(result.deck, { select: true })
        notify(`Imported ${result.deck.title}`)
        onDone(result.deck)
      }
    } catch {
      notify('Could not save the deck in this browser.', 'info')
    } finally {
      setBusy(false)
    }
  }

  const deck = result?.deck
  const counts = deck
    ? deck.topics
        .map((t) => ({
          topic: t,
          questions: deck.questions.filter((q) => q.topicId === t.id).length,
          challenges: deck.challenges.filter((c) => c.topicId === t.id).length,
          traps: deck.traps.filter((x) => x.topicId === t.id).length,
        }))
        .filter((c) => c.questions + c.challenges + c.traps > 0)
    : []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={textId} className="text-[0.8125rem] font-medium">
          {mode === 'merge' ? 'Paste questions, challenges or traps to add' : 'Paste a deck in Markdown or JSON'}
        </label>
        <div className="flex flex-wrap gap-1.5">
          <label
            htmlFor={fileId}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[0.8125rem] font-medium transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus hover:border-line-strong"
          >
            <Upload className="size-4" aria-hidden />
            Choose file
            <input id={fileId} type="file" accept=".json,.md,.markdown,.txt,application/json,text/markdown,text/plain" className="sr-only" onChange={onFile} />
          </label>
        </div>
      </div>

      <TextArea
        id={textId}
        name="deck-source"
        value={source}
        onChange={(e) => {
          setSource(e.target.value)
          setFileName(null)
        }}
        rows={11}
        spellCheck={false}
        placeholder={'# My course\n\n## A topic\n\n### A question?\n- [x] The right answer\n- [ ] A wrong answer\nExplanation: Why.'}
        className="font-mono text-[0.78125rem]"
      />
      {fileName ? <p className="-mt-2 text-xs text-ink-muted">Loaded {fileName}. Nothing is uploaded; files stay in this browser.</p> : null}
      {fileError ? (
        <p role="alert" className="-mt-2 text-xs font-medium text-danger">
          {fileError}
        </p>
      ) : null}

      {!source.trim() ? (
        <div className="rounded-lg border border-line bg-recessed/60 p-4">
          <p className="text-[0.8125rem] font-medium">Any subject works</p>
          <p className="mt-1 text-[0.8125rem] text-ink-muted">
            Use <code className="font-mono text-[0.75rem]">#</code> for the deck title, <code className="font-mono text-[0.75rem]">##</code> for topics and{' '}
            <code className="font-mono text-[0.75rem]">###</code> for each question, then tick the right option with <code className="font-mono text-[0.75rem]">[x]</code>. Questions can have 2 to 6 options. Challenges and traps are optional.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setSource(MARKDOWN_TEMPLATE)}>
              <FileText aria-hidden />
              Start from the template
            </Button>
            <Button size="sm" variant="ghost" onClick={() => download('mastery-studio-template.md', MARKDOWN_TEMPLATE, 'text/markdown')}>
              <Download aria-hidden />
              Markdown template
            </Button>
            <Button size="sm" variant="ghost" onClick={() => download('mastery-studio-template.json', JSON_TEMPLATE, 'application/json')}>
              <Download aria-hidden />
              JSON template
            </Button>
          </div>
        </div>
      ) : null}

      {result ? (
        <div aria-live="polite" className="space-y-3">
          {result.errors.length ? (
            <section className="rounded-lg border border-danger-line bg-danger-soft px-3.5 py-3">
              <h3 className="flex items-center gap-2 text-[0.8125rem] font-semibold text-danger">
                <AlertTriangle className="size-4" aria-hidden />
                {plural(result.errors.length, 'problem')} to fix before importing
              </h3>
              <ul className="mt-2 space-y-1 text-[0.8125rem] text-ink">
                {result.errors.slice(0, 8).map((e, i) => (
                  <li key={i}>
                    <span className="font-medium">{e.where}:</span> {e.message}
                  </li>
                ))}
                {result.errors.length > 8 ? <li className="text-ink-muted">…and {result.errors.length - 8} more.</li> : null}
              </ul>
            </section>
          ) : null}
          {deck ? (
            <section className="rounded-lg border border-line">
              <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-3.5 py-2.5">
                <h3 className="text-[0.8125rem] font-semibold">{mode === 'merge' ? 'Ready to add' : deck.title}</h3>
                <p className="text-xs text-ink-muted">
                  {[plural(deck.questions.length, 'question'), plural(deck.challenges.length, 'challenge'), plural(deck.traps.length, 'trap')].join(' · ')} ·{' '}
                  {result.format === 'json' ? 'JSON' : 'Markdown'}
                </p>
              </header>
              <ul className="divide-y divide-line">
                {counts.map(({ topic, questions, challenges, traps }) => (
                  <li key={topic.id} className={`accent-${topic.accent} flex items-center gap-2.5 px-3.5 py-2 text-[0.8125rem]`}>
                    <TopicEmblem topic={topic} size={22} />
                    <span className="min-w-0 flex-1 truncate font-medium">{topic.name}</span>
                    <span className="text-xs whitespace-nowrap text-ink-muted tabular">
                      {[questions && `${questions} Q`, challenges && `${challenges} challenge${challenges === 1 ? '' : 's'}`, traps && `${traps} trap${traps === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
              {result.warnings.length ? (
                <details className="border-t border-line px-3.5 py-2 text-xs text-ink-muted">
                  <summary className="cursor-pointer select-none">{plural(result.warnings.length, 'note')}</summary>
                  <ul className="mt-1.5 space-y-0.5">
                    {result.warnings.slice(0, 12).map((w, i) => (
                      <li key={i}>
                        {w.where}: {w.message}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button variant="primary" onClick={commit} disabled={!deck || busy}>
          {mode === 'merge' ? 'Add to deck' : 'Import deck'}
        </Button>
      </div>
    </div>
  )
}
