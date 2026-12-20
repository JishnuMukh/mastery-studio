import type { ContextBlock as ContextBlockData } from '@/types/deck'
import { CodeView } from './CodeView'

/** Renders the optional formula or code that accompanies a prompt. */
export function ContextBlock({ block }: { block: ContextBlockData }) {
  if (block.kind === 'code') return <CodeView code={block.code} language={block.language} />
  return (
    <figure className="rounded-lg border border-line bg-recessed px-5 py-4">
      {block.lines.map((line) => (
        <p key={line} className="font-serif text-[1.35rem] leading-snug tracking-[0.005em] text-ink italic" translate="no">
          {line}
        </p>
      ))}
      {block.caption ? <figcaption className="mt-2 text-xs text-ink-muted">{block.caption}</figcaption> : null}
    </figure>
  )
}
