import { useId } from 'react'
import type { EmblemKind, Topic } from '@/types/deck'
import { cn } from '@/lib/cn'

const SMALL_WORDS = new Set(['the', 'a', 'an', 'of', 'and', 'to', 'in', 'for', 'on', 'at', 'with', 'la', 'le', 'les', 'el', 'der', 'die', 'das'])

/** One or two initials from a topic name: "Organic Chemistry" → "OC", "Genetics" → "Ge". */
export function initialsOf(name: string) {
  const all = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean)
  // Skip small connecting words so "The French Revolution" reads "FR", not "TF".
  const words = all.length > 1 ? all.filter((w) => !SMALL_WORDS.has(w.toLowerCase())) : all
  if (!words.length) return all[0]?.slice(0, 2) ?? '?'
  if (words.length === 1) return words[0]!.slice(0, 2).replace(/^(.)(.?)$/, (_, a: string, b: string) => a.toUpperCase() + b.toLowerCase())
  return (words[0]![0]! + words[1]![0]!).toUpperCase()
}

/**
 * Emblems, one per topic. User topics get a monogram; the geometric kinds
 * remain available for decks that name them. Structure is drawn in
 * currentColor; the topic's accent highlights the idea.
 */
function EmblemArt({ kind, name }: { kind: EmblemKind; name: string }) {
  const clip = useId()
  const accent = { stroke: 'var(--accent)' }
  switch (kind) {
    case 'monogram': {
      const text = initialsOf(name)
      return (
        <>
          <rect x="6" y="6" width="28" height="28" rx="7" fill="none" style={accent} strokeOpacity={0.45} strokeWidth={1.25} />
          <text
            x="20"
            y="20.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill="var(--accent)"
            fontFamily="var(--font-sans)"
            fontWeight={650}
            fontSize={text.length > 1 ? 14 : 17}
            letterSpacing={text.length > 1 ? -0.4 : 0}
          >
            {text}
          </text>
        </>
      )
    }
    case 'tangent':
      return (
        <>
          <path d="M8 7v25h25" fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.25} />
          <path d="M9 30c6-1 8.5-6 11-11s6-9 12-10" fill="none" style={accent} strokeWidth={1.75} strokeLinecap="round" />
          <path d="M12.5 29.5 29 11.5" fill="none" stroke="currentColor" strokeWidth={1.25} strokeDasharray="2.2 2.2" strokeLinecap="round" />
          <circle cx="20.6" cy="20.4" r="2.4" fill="var(--accent)" />
        </>
      )
    case 'graph': {
      const nodes: [number, number][] = [[10, 11], [29, 9], [20, 21], [9, 30], [31, 30]]
      const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 3]]
      return (
        <>
          {edges.map(([a, b]) => (
            <line key={`${a}${b}`} x1={nodes[a]![0]} y1={nodes[a]![1]} x2={nodes[b]![0]} y2={nodes[b]![1]} stroke="currentColor" strokeOpacity={0.42} strokeWidth={1.25} />
          ))}
          <path d="M10 11 20 21 31 30" fill="none" style={accent} strokeWidth={1.9} strokeLinecap="round" />
          {nodes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === 0 || i === 2 || i === 4 ? 2.9 : 2.4} fill={i === 0 || i === 2 || i === 4 ? 'var(--accent)' : 'var(--surface-raised)'} stroke={i === 0 || i === 2 || i === 4 ? 'none' : 'currentColor'} strokeWidth={1.25} />
          ))}
        </>
      )
    }
    case 'cell':
      return (
        <>
          <ellipse cx="20" cy="20" rx="14.5" ry="11.5" transform="rotate(-20 20 20)" fill="none" style={accent} strokeWidth={1.6} />
          <circle cx="17" cy="18.5" r="5.2" fill="var(--accent-soft)" style={accent} strokeWidth={1.25} />
          <circle cx="16.2" cy="17.8" r="1.6" fill="var(--accent)" />
          <rect x="23.5" y="21.5" width="7" height="3.4" rx="1.7" transform="rotate(-28 27 23.2)" fill="none" stroke="currentColor" strokeWidth={1.15} />
          <path d="M10.5 26c2-.8 3.6-.8 5.5 0" fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.1} strokeLinecap="round" />
          <path d="M24 12.5c1.6.4 2.8 1.3 3.6 2.7" fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.1} strokeLinecap="round" />
        </>
      )
    case 'market':
      return (
        <>
          <path d="M8 7v25h25" fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.25} />
          <path d="M11 11.5 31 29" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" />
          <path d="M11 29 31 11" fill="none" style={accent} strokeWidth={1.8} strokeLinecap="round" />
          <path d="M8 20.2h13M21 20.2V32" fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} strokeDasharray="1.8 1.8" />
          <circle cx="21" cy="20.2" r="2.4" fill="var(--accent)" />
        </>
      )
    case 'distribution':
      return (
        <>
          <defs>
            <clipPath id={clip}>
              <rect x="14.5" y="0" width="11" height="40" />
            </clipPath>
          </defs>
          <path d="M5 31c7 0 9.5-21 15-21s8 21 15 21Z" fill="var(--accent-soft)" clipPath={`url(#${clip})`} />
          <path d="M5 31c7 0 9.5-21 15-21s8 21 15 21" fill="none" style={accent} strokeWidth={1.7} strokeLinecap="round" />
          <path d="M14.5 31v-9.6M25.5 31v-9.6M20 31V10" fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} strokeDasharray="1.8 1.8" />
          <path d="M4 31.5h32" stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.25} />
        </>
      )
  }
}

interface TopicEmblemProps {
  topic: Pick<Topic, 'emblem' | 'accent' | 'name'>
  size?: number
  plate?: boolean
  className?: string
}

export function TopicEmblem({ topic, size = 40, plate = true, className }: TopicEmblemProps) {
  return (
    <span
      className={cn(
        `accent-${topic.accent} inline-grid shrink-0 place-items-center text-ink-muted`,
        plate && 'rounded-[9px] border border-accent-line bg-accent-soft/60',
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 40 40" width={plate ? size * 0.78 : size} height={plate ? size * 0.78 : size}>
        <EmblemArt kind={topic.emblem} name={topic.name} />
      </svg>
    </span>
  )
}
