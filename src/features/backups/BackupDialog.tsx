import { Check, Copy, FileJson, Upload } from 'lucide-react'
import { useId, useMemo, useState, type ChangeEvent } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { useTheme } from '@/app/providers/ThemeProvider'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { cn } from '@/lib/cn'
import { formatLongDate } from '@/lib/format'
import type { BackupTab } from './BackupProvider'
import { buildSnapshot, decodeBackupCode, encodeBackupCode, parseBackupJson, type BackupSnapshot, type ParseResult } from './snapshot'

interface BackupDialogProps {
  tab: BackupTab | null
  onTabChange: (tab: BackupTab) => void
  onClose: () => void
  onExport: () => void
}

export function BackupDialog({ tab, onTabChange, onClose, onExport }: BackupDialogProps) {
  return (
    <Dialog open={tab !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Backup & restore" description="Move your study progress between browsers and devices." className="max-w-xl">
        <div className="border-b border-line px-5 py-3">
          <SegmentedControl<BackupTab>
            label="Backup tool"
            value={tab ?? 'export'}
            onChange={onTabChange}
            options={[
              { value: 'export', label: 'Export' },
              { value: 'import', label: 'Import' },
              { value: 'code', label: 'Backup code' },
            ]}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {tab === 'import' ? <ImportPanel /> : tab === 'code' ? <CodePanel /> : <ExportPanel onExport={onExport} />}
        </div>
        <footer className="border-t border-line bg-recessed/60 px-5 py-3 text-xs text-ink-muted">
          Phase 1 preview: export and codes are real, but restoring a backup into this browser is not available yet. Progress is kept in memory until on-device storage ships.
        </footer>
      </DialogContent>
    </Dialog>
  )
}

function useSnapshot() {
  const { state } = useStudy()
  const { preference } = useTheme()
  return useMemo(() => buildSnapshot(state, preference), [state, preference])
}

function SnapshotSummary({ snapshot, heading }: { snapshot: BackupSnapshot; heading: string }) {
  const { decks } = useStudy()
  const deck = decks.find((d) => d.id === snapshot.deckId)
  const challengeCount = Object.keys(snapshot.progress.challenges ?? {}).length
  const rows: [string, string][] = [
    ['Deck', deck?.title ?? `Unknown deck (${snapshot.deckId})`],
    ['Created', formatLongDate(snapshot.exportedAt)],
    ['Bookmarked questions', String(snapshot.progress.bookmarkedQuestions.length)],
    ['Reviewed traps', String(snapshot.progress.reviewedTraps.length)],
    ['Challenges with progress', String(challengeCount)],
  ]
  return (
    <section aria-label={heading} className="rounded-lg border border-line">
      <h3 className="border-b border-line px-3.5 py-2 text-[13px] font-semibold">{heading}</h3>
      <dl className="divide-y divide-line text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-3.5 py-2">
            <dt className="text-ink-muted">{k}</dt>
            <dd className="text-right font-medium tabular">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ExportPanel({ onExport }: { onExport: () => void }) {
  const snapshot = useSnapshot()
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">
        Download a JSON file with your bookmarks, trap reviews, challenge grades and preferences. Question content is not included, so files stay small.
      </p>
      <SnapshotSummary snapshot={snapshot} heading="This backup contains" />
      <Button variant="primary" onClick={onExport}>
        <FileJson aria-hidden />
        Export JSON
      </Button>
    </div>
  )
}

function ResultBlock({ result }: { result: ParseResult | null }) {
  if (!result) return null
  if (!result.ok) {
    return (
      <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
        {result.error}
      </p>
    )
  }
  return (
    <div className="space-y-3" aria-live="polite">
      <SnapshotSummary snapshot={result.snapshot} heading="Valid backup found" />
      <p className="text-[13px] text-ink-muted">Nothing has been changed. Restoring this backup will be possible once progress is saved on this device.</p>
    </div>
  )
}

function ImportPanel() {
  const inputId = useId()
  const [fileName, setFileName] = useState<string | null>(null)
  const [result, setResult] = useState<ParseResult | null>(null)

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setFileName(file.name)
    if (file.size > 2_000_000) {
      setResult({ ok: false, error: 'This file is larger than 2 MB, which is too big for a Mastery Studio backup.' })
      return
    }
    setResult(parseBackupJson(await file.text()))
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">Choose a backup file exported from Mastery Studio to check its contents.</p>
      <label
        htmlFor={inputId}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong bg-recessed px-4 py-8 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus hover:border-ink-faint"
      >
        <Upload className="size-5 text-ink-muted" aria-hidden />
        <span className="text-sm font-medium">{fileName ?? 'Choose a .json backup file'}</span>
        <span className="text-xs text-ink-muted">Files stay in your browser and are never uploaded.</span>
        <input id={inputId} type="file" accept="application/json,.json" className="sr-only" onChange={onFile} />
      </label>
      <ResultBlock result={result} />
    </div>
  )
}

function CodePanel() {
  const snapshot = useSnapshot()
  const code = useMemo(() => encodeBackupCode(snapshot), [snapshot])
  const [copied, setCopied] = useState(false)
  const [pasted, setPasted] = useState('')
  const pasteId = useId()
  const result = pasted.trim() ? decodeBackupCode(pasted) : null

  async function copy() {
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
        <h3 className="text-[13px] font-semibold">Your backup code</h3>
        <p className="text-sm text-ink-muted">Paste this code on another device to carry your progress across. It contains no personal details.</p>
        <output className="block max-h-32 overflow-y-auto rounded-lg border border-line bg-recessed px-3 py-2.5 font-mono text-[12px] leading-relaxed break-all text-ink-muted" translate="no">
          {code}
        </output>
        <Button onClick={copy} variant="primary">
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? 'Copied' : 'Copy backup code'}
        </Button>
      </section>
      <section className="space-y-2.5 border-t border-line pt-5">
        <label htmlFor={pasteId} className="block text-[13px] font-semibold">
          Check a code
        </label>
        <textarea
          id={pasteId}
          name="backup-code"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder="MS1.eyJhcHAiOi…"
          rows={3}
          spellCheck={false}
          autoComplete="off"
          className={cn(
            'block w-full resize-y rounded-lg border border-line bg-recessed px-3 py-2.5 font-mono text-[12px] text-ink placeholder:text-ink-faint',
            'focus-visible:border-focus focus-visible:outline-none',
          )}
        />
        <ResultBlock result={result} />
      </section>
    </div>
  )
}
