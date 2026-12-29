import { cn } from '@/lib/cn'

/** Read-only code with a line gutter. Syntax colouring can be added later without changing call sites. */
export function CodeView({ code, language, className }: { code: string; language: string; className?: string }) {
  const lines = code.replace(/\n$/, '').split('\n')
  return (
    <figure className={cn('overflow-hidden rounded-lg border border-editor-line bg-editor text-editor-ink', className)}>
      <figcaption className="flex items-center justify-between border-b border-editor-line px-3.5 py-1.5 text-[0.6875rem] font-medium text-editor-faint">
        <span translate="no">{language}</span>
      </figcaption>
      <pre className="py-3 font-mono text-[0.8125rem] leading-[1.7]" translate="no">
        <code className="grid">
          {lines.map((line, i) => (
            <span key={i} className="grid grid-cols-[2.75rem_1fr] pr-4">
              <span className="pr-3 text-right text-editor-faint select-none tabular" aria-hidden>
                {i + 1}
              </span>
              <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{line || ' '}</span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  )
}
