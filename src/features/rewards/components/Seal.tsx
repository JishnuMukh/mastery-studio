import { useId } from 'react'
import { cn } from '@/lib/cn'
import type { TopicAccent } from '@/types/deck'
import { drawSeal, type DrawnLayer, type SealDesign } from '../model/seals'

/** Two waves out of step make the braided rim used on every seal. */
const rim = (phase: number) => {
  let d = ''
  for (let i = 0; i <= 720; i++) {
    const t = (i / 720) * Math.PI * 2
    const r = 102.5 + 1.9 * Math.cos(60 * t + phase)
    d += `${i ? 'L' : 'M'}${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`
  }
  return `${d}Z`
}
const RIM_A = rim(0)
const RIM_B = rim(Math.PI)

function Curves({ layers, stroke, width, small, id }: { layers: DrawnLayer[]; stroke: string; width: number; small: boolean; id: string }) {
  return layers.map((layer, i) => {
    // At thumbnail size every other copy is dropped so the lines stay lines.
    const rotations = small && layer.rotations.length > 6 ? layer.rotations.filter((_, n) => n % 2 === 0) : layer.rotations
    const ref = `${id}-${i}`
    return (
      <g key={ref} fill="none" stroke={stroke} strokeWidth={width} strokeLinejoin="round">
        <path pathLength={1} id={ref} d={layer.d} transform={`rotate(${rotations[0] ?? 0})`} />
        {rotations.slice(1).map((r) => (
          <path pathLength={1} key={r} d={layer.d} transform={`rotate(${r})`} />
        ))}
      </g>
    )
  })
}

interface SealProps {
  design: SealDesign
  accent?: TopicAccent
  size?: number
  className?: string
  /** Not earned yet: the engraving shows as a blind stamp, with no ink. */
  ghost?: boolean
  /** Adds an accessible name; leave out when the name is printed beside it. */
  label?: string
}

/** One engraved seal. Common seals use one ink, fine two, rare gold, gilt gold on a dark plate. */
export function Seal({ design, accent = 'ochre', size = 120, className, ghost, label }: SealProps) {
  const id = useId()
  const small = size < 90
  const { first, second } = drawSeal(design)
  const width = small ? 1 : size < 150 ? 0.72 : 0.5
  const gilt = !ghost && design.rarity === 'gilt'
  const rare = !ghost && design.rarity === 'rare'
  const ground = ghost ? 'transparent' : gilt ? 'oklch(0.24 0.02 70)' : rare ? 'var(--accent-soft)' : 'var(--surface-raised)'
  const inkA = ghost ? 'var(--line-strong)' : gilt ? 'oklch(0.82 0.125 85)' : 'var(--accent)'
  const inkB = ghost ? 'var(--line-strong)' : gilt ? 'oklch(0.93 0.07 92)' : rare ? 'var(--gold)' : 'var(--ink)'
  return (
    <svg viewBox="-110 -110 220 220" width={size} height={size} className={cn(`accent-${accent} shrink-0`, className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle r="107.5" fill={ground} stroke={ghost ? 'var(--line-strong)' : rare || gilt ? 'var(--gold)' : 'var(--accent-line)'} strokeWidth={small ? 2 : 1.4} />
      {small ? null : (
        <g fill="none" stroke={inkA} strokeWidth={width} opacity={0.75}>
          <path pathLength={1} d={RIM_A} />
          <path pathLength={1} d={RIM_B} />
        </g>
      )}
      <Curves layers={first} stroke={inkA} width={width} small={small} id={`${id}a`} />
      <Curves layers={second} stroke={inkB} width={width} small={small} id={`${id}b`} />
    </svg>
  )
}

/** A place kept for a seal that has not been earned. */
export function BlankSeal({ size = 120, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="-110 -110 220 220" width={size} height={size} className={cn('shrink-0 text-ink-faint/70', className)} aria-hidden>
      <circle r="106" fill="none" stroke="currentColor" strokeWidth={size < 90 ? 2.4 : 1.6} strokeDasharray="5 7" />
      <circle r="4" fill="currentColor" />
    </svg>
  )
}
