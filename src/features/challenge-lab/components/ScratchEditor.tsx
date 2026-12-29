import { RotateCcw } from 'lucide-react'
import { Fragment, useId, useRef, useState, type KeyboardEvent } from 'react'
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
  const [cursor, setCursor] = useState({ line: 1, col: 1 })
  const indent = language === 'python' ? '    ' : '  '
  const lines = value.split('\n')
  // Shared by the textarea and its mirror so both wrap at exactly the same points.
  const textClass = cn('px-4 text-[0.84375rem] leading-[1.7] whitespace-pre-wrap [overflow-wrap:anywhere] [tab-size:4]', language !== 'notes' ? 'font-mono' : 'font-sans')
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
      {/*
        Soft-wrapping editor. Each logical line is mirrored (invisibly) in a grid row
        beside its number, so a wrapped line makes its number row taller and the
        gutter stays aligned. The textarea sits on top and grows with the mirror;
        the outer box does the scrolling.
      */}
      <div className="relative min-h-[18rem] flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div className="relative grid min-h-full grid-cols-[3rem_minmax(0,1fr)] content-start py-3">
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-12 border-r border-editor-line bg-editor-gutter" />
          {lines.map((line, i) => (
            <Fragment key={i}>
              <div
                aria-hidden
                className={cn('relative pr-3 text-right font-mono text-[0.75rem] leading-[calc(13.5px*1.7)] text-editor-faint tabular select-none', cursor.line === i + 1 && 'text-editor-ink')}
              >
                {i + 1}
              </div>
              <div aria-hidden className={cn(textClass, 'invisible')}>
                {line || ' '}
              </div>
            </Fragment>
          ))}
          <textarea
            id={id}
            ref={area}
            name="scratchpad"
            value={value}
            spellCheck={!isCode}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="soft"
            onChange={(e) => {
              onChange(e.target.value)
              updateCursor()
            }}
            onKeyDown={onKeyDown}
            onKeyUp={updateCursor}
            onClick={updateCursor}
            aria-describedby={`${id}-hint`}
            className={cn(
              textClass,
              'absolute inset-y-0 right-0 left-12 h-full resize-none overflow-hidden bg-transparent py-3 text-editor-ink caret-[oklch(0.82_0.12_78)] outline-none focus-visible:outline-none',
            )}
          />
        </div>
      </div>
      <div className="flex h-8 min-w-0 items-center gap-4 overflow-hidden border-t border-editor-line bg-editor-gutter px-3 text-[0.71875rem] text-editor-faint">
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
