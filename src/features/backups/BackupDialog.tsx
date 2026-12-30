import { ArchiveRestore, Check, Copy, FileJson, Upload } from 'lucide-react'
import { useEffect, useId, useMemo, useState, type ChangeEvent } from 'react'
import { useLibrary } from '@/app/providers/StudyProvider'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { formatLongDate } from '@/lib/format'
import type { BackupTab } from './BackupProvider'
import { useCurrentSnapshot, useRestoreBackup } from './useBackupData'
import { decodeBackupCode, encodeBackupCode, parseBackupJson, type BackupSnapshot, type ParseResult, type ValidBackup } from './snapshot'

interface BackupDialogProps {
  tab: BackupTab | null
  onTabChange: (tab: BackupTab) => void
  onClose: () => void
  onExport: () => void
}

export function BackupDialog({ tab, onTabChange, onClose, onExport }: BackupDialogProps) {
  const { persistent } = useLibrary()
  return (
    <Dialog open={tab !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Backup & restore" description="Move your decks and progress between browsers and devices." className="max-w-xl">
        <div className="border-b border-line px-5 py-3">
          <SegmentedControl<BackupTab>
            label="Backup tool"
            value={tab ?? 'export'}
            onChange={onTabChange}
            options={[
              { value: 'export', label: 'Export' },
              { value: 'import', label: 'Restore' },
              { value: 'code', label: 'Backup code' },
            ]}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {tab === 'import' ? <RestorePanel onDone={onClose} /> : tab === 'code' ? <CodePanel onDone={onClose} /> : <ExportPanel onExport={onExport} />}
        </div>
        <footer className="border-t border-line bg-recessed/60 px-5 py-3 text-xs text-ink-muted">
          {persistent
            ? 'Decks and progress are saved in this browser automatically. Back up before clearing browser data or switching devices.'
            : 'This browser is blocking on-device storage (often a private window), so nothing is saved after you close the tab. Export a backup to keep your work.'}
        </footer>
      </DialogContent>
    </Dialog>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function SnapshotSummary({ snapshot, heading }: { snapshot: BackupSnapshot; heading: string }) {
  const questions = snapshot.decks.reduce((s, d) => s + d.questions.length, 0)
  const bookmarks = Object.values(snapshot.progress).reduce((s, p) => s + p.bookmarkedQuestions.length + p.bookmarkedTraps.length, 0)
  const titles = snapshot.decks.map((d) => d.title)
  const rows: [string, string][] = [
    ['Decks', titles.length ? `${titles.slice(0, 3).join(', ')}${titles.length > 3 ? ` and ${titles.length - 3} more` : ''}` : 'None'],
    ['Questions', String(questions)],
    ['Answers recorded', String(snapshot.attempts.length)],
    ['Bookmarks', String(bookmarks)],
    ...(snapshot.rewards ? ([['Rewards', `${snapshot.rewards.ink.toLocaleString()} ink, ${plural(snapshot.rewards.seals.length, 'seal')}`]] as [string, string][]) : []),
    ['Created', formatLongDate(snapshot.exportedAt)],
  ]
  return (
    <section aria-label={heading} className="rounded-lg border border-line">
      <h3 className="border-b border-line px-3.5 py-2 text-[0.8125rem] font-semibold">{heading}</h3>
      <dl className="divide-y divide-line text-[0.8125rem]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-3.5 py-2">
            <dt className="shrink-0 text-ink-muted">{k}</dt>
            <dd className="min-w-0 text-right font-medium tabular">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ExportPanel({ onExport }: { onExport: () => void }) {
  const build = useCurrentSnapshot()
  const snapshot = useMemo(() => build(), [build])
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">Download one JSON file with every deck, your answer history, bookmarks, trap reviews, challenge work, ink, streak and seals.</p>
      <SnapshotSummary snapshot={snapshot} heading="This backup contains" />
      <Button variant="primary" onClick={onExport} disabled={!snapshot.decks.length}>
        <FileJson aria-hidden />
        Export JSON
      </Button>
    </div>
  )
}

/** Shows a parsed backup and restores it after an explicit confirmation. */
function RestoreBlock({ result, onDone }: { result: ParseResult | null; onDone: () => void }) {
  const { decks, attempts } = useLibrary()
  const restore = useRestoreBackup()
  const notify = useToast()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => setConfirming(false), [result])

  if (!result) return null
  if (!result.ok) {
    return (
      <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-3.5 py-2.5 text-[0.8125rem] text-danger">
        {result.error}
      </p>
    )
  }

  async function run(backup: ValidBackup) {
    setBusy(true)
    try {
      await restore(backup)
      notify(`Restored ${plural(backup.snapshot.decks.length, 'deck')}`)
      onDone()
    } catch {
      notify('Restore failed. Nothing was changed.', 'info')
    } finally {
      setBusy(false)
    }
  }

  const hasData = decks.length > 0 || attempts.length > 0
  return (
    <div className="space-y-3" aria-live="polite">
      <SnapshotSummary snapshot={result.backup.snapshot} heading="Valid backup found" />
      {confirming || !hasData ? (
        <div className={cn('space-y-3', hasData && 'rounded-lg border border-danger-line bg-danger-soft p-3.5')}>
          {hasData ? (
            <p className="text-[0.8125rem] text-ink">
              Restoring replaces the {plural(decks.length, 'deck')} and {plural(attempts.length, 'answer')} currently in this browser. This can&rsquo;t be undone, so export a backup of this browser first if you need it.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button variant={hasData ? 'danger' : 'primary'} onClick={() => void run(result.backup)} disabled={busy}>
              <ArchiveRestore aria-hidden />
              {hasData ? 'Replace and restore' : 'Restore backup'}
            </Button>
            {hasData ? (
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <Button variant="primary" onClick={() => setConfirming(true)}>
          <ArchiveRestore aria-hidden />
          Restore this backup…
        </Button>
      )}
    </div>
  )
}

function RestorePanel({ onDone }: { onDone: () => void }) {
  const inputId = useId()
  const [fileName, setFileName] = useState<string | null>(null)
  const [result, setResult] = useState<ParseResult | null>(null)

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setFileName(file.name)
    if (file.size > 25_000_000) {
      setResult({ ok: false, error: 'This file is larger than 25 MB, which is too big for a Testerday backup.' })
      return
    }
    setResult(parseBackupJson(await file.text()))
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">Choose a backup file exported from Testerday or Mastery Studio. You&rsquo;ll see what&rsquo;s inside before anything changes.</p>
      <label
        htmlFor={inputId}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong bg-recessed px-4 py-8 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus hover:border-ink-faint"
      >
        <Upload className="size-5 text-ink-muted" aria-hidden />
        <span className="text-sm font-medium">{fileName ?? 'Choose a .json backup file'}</span>
        <span className="text-xs text-ink-muted">Files stay in your browser and are never uploaded.</span>
        <input id={inputId} type="file" accept="application/json,.json" className="sr-only" onChange={onFile} />
      </label>
      <RestoreBlock result={result} onDone={onDone} />
    </div>
  )
}

function CodePanel({ onDone }: { onDone: () => void }) {
  const build = useCurrentSnapshot()
  const [code, setCode] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [pasted, setPasted] = useState('')
  const [result, setResult] = useState<ParseResult | null>(null)
  const pasteId = useId()

  useEffect(() => {
    let live = true
    void encodeBackupCode(build()).then((c) => live && setCode(c))
    return () => {
      live = false
    }
  }, [build])

  useEffect(() => {
    let live = true
    if (!pasted.trim()) {
      setResult(null)
      return
    }
    void decodeBackupCode(pasted).then((r) => live && setResult(r))
    return () => {
      live = false
    }
  }, [pasted])

  async function copy() {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <h3 className="text-[0.8125rem] font-semibold">Your backup code</h3>
        <p className="text-sm text-ink-muted">
          A compressed copy of everything, as text. Paste it on another device to move your decks and progress.{' '}
          {code ? <span className="whitespace-nowrap">({Math.ceil(code.length / 1000)}k characters)</span> : null}
        </p>
        <output className="block max-h-32 overflow-y-auto rounded-lg border border-line bg-recessed px-3 py-2.5 font-mono text-[0.75rem] leading-relaxed break-all text-ink-muted" translate="no">
          {code ?? 'Preparing…'}
        </output>
        <Button onClick={copy} variant="primary" disabled={!code}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? 'Copied' : 'Copy backup code'}
        </Button>
      </section>
      <section className="space-y-2.5 border-t border-line pt-5">
        <label htmlFor={pasteId} className="block text-[0.8125rem] font-semibold">
          Restore from a code
        </label>
        <textarea
          id={pasteId}
          name="backup-code"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder="MS2.…"
          rows={3}
          spellCheck={false}
          autoComplete="off"
          className={cn(
            'block w-full resize-y rounded-lg border border-line bg-recessed px-3 py-2.5 font-mono text-[0.75rem] text-ink placeholder:text-ink-faint',
            'focus-visible:border-focus focus-visible:outline-none',
          )}
        />
        <RestoreBlock result={result} onDone={onDone} />
      </section>
    </div>
  )
}
