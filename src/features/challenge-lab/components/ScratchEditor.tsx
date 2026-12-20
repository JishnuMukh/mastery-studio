import { RotateCcw } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'

interface ScratchEditorProps {
  value: string
  onChange: (value: string) => void
  onReset: () => void
  language: string
  label: string
}

/**
 * Lightweight code scratchpad: gutter, tab indentation and a status bar.
 * A full editor (CodeMirror/Monaco) can replace the textarea later behind
 * the same props.
 */
export function ScratchEditor({ value, onChange, onReset, language, label }: ScratchEditorProps) {
  const id = useId()
  const area = useRef<HTMLTextAreaElement>(null)
  const gutter = useRef<HTMLDivElement>(null)
  const [cursor, setCursor] = useState({ line: 1, col: 1 })
  const indent = language === 'python' ? '    ' : '  '
  const lineCount = value.split('\n').length
  const isCode = language !== 'notes'

  function updateCursor() {
    const el = area.current
    if (!el) return
    const before = el.value.slice(0, el.selectionStart)
    const lines = before.split('\n')
    setCursor({ line: lines.length, col: (lines.at(-1)?.length ?? 0) + 1 })
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget
    if (e.key === 'Escape') {
      el.blur()
      return
    }
    if (e.key === 'Tab' && !e.shiftKey && isCode) {
      e.preventDefault()
      const { selectionStart: s, selectionEnd: end } = el
      const next = value.slice(0, s) + indent + value.slice(end)
      onChange(next)
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = s + indent.length
        updateCursor()
      })
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-editor text-editor-ink">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative flex min-h-[18rem] flex-1 overflow-hidden">
        <div ref={gutter} aria-hidden className="w-12 shrink-0 overflow-hidden border-r border-editor-line bg-editor-gutter py-3 text-right font-mono text-[12.5px] leading-[1.7] text-editor-faint select-none">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className={cn('pr-3 tabular', cursor.line === i + 1 && 'text-editor-ink')}>
              {i + 1}
            </div>
          ))}
        </div>
        <textarea
          id={id}
          ref={area}
          name="scratchpad"
          value={value}
          spellCheck={!isCode}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap={isCode ? 'off' : 'soft'}
          onChange={(e) => {
            onChange(e.target.value)
            updateCursor()
          }}
          onKeyDown={onKeyDown}
          onKeyUp={updateCursor}
          onClick={updateCursor}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop
          }}
          aria-describedby={`${id}-hint`}
          className={cn(
            'min-w-0 flex-1 resize-none bg-transparent px-4 py-3 text-[13.5px] leading-[1.7] text-editor-ink caret-[oklch(0.82_0.12_78)] outline-none placeholder:text-editor-faint focus-visible:outline-none',
            isCode ? 'font-mono whitespace-pre' : 'font-sans',
          )}
        />
      </div>
      <div className="flex h-8 min-w-0 items-center gap-4 overflow-hidden border-t border-editor-line bg-editor-gutter px-3 text-[11.5px] text-editor-faint">
        <span className="font-medium text-editor-ink" translate="no">
          {isCode ? language : 'Notes'}
        </span>
        <span className="font-mono tabular">
          Ln {cursor.line}, Col {cursor.col}
        </span>
        <span id={`${id}-hint`} className="hidden min-w-0 truncate lg:block">
          {isCode ? 'Tab indents. Press Esc, then Tab, to leave the editor.' : 'Write your working in plain text.'}
        </span>
        <button type="button" onClick={onReset} className="ml-auto inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-editor-faint transition-colors hover:bg-editor-line hover:text-editor-ink">
          <RotateCcw className="size-3" aria-hidden />
          Reset to starter
        </button>
      </div>
    </div>
  )
}
