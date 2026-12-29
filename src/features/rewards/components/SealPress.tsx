import { Stamp, Volume2 } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { sound } from '@/lib/sound'
import type { TopicAccent } from '@/types/deck'
import { rarityLabel, SEALS, SPARE_INK, type SealDesign, type SealReason } from '../model/seals'
import { useRewards } from '../RewardsProvider'
import { Seal } from './Seal'

export const reasonText: Record<SealReason, string> = {
  goal: 'for reaching your daily goal',
  quests: 'for finishing every quest today',
  level: 'for reaching a new level',
  history: 'for the studying you had already done',
  streak: 'for seven more days in a row',
}

/** Flecks of leaf thrown up by a rare or gilt seal. */
function GoldLeaf() {
  const flecks = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.4
        const reach = 95 + Math.random() * 90
        return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach + 34, spin: 180 + Math.random() * 420, size: 4 + Math.random() * 6, delay: 190 + Math.random() * 60, time: 800 + Math.random() * 500 }
      }),
    [],
  )
  return (
    <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
      {flecks.map((f, i) => (
        <span
          key={i}
          ref={(el) => {
            el?.animate(
              [
                { transform: 'translate(0, 0) rotate(0) scale(1)', opacity: 0 },
                { transform: `translate(${f.x * 0.8}px, ${f.y * 0.7 - 26}px) rotate(${f.spin * 0.6}deg) scale(1, 0.4)`, opacity: 1, offset: 0.45 },
                { transform: `translate(${f.x}px, ${f.y}px) rotate(${f.spin}deg) scale(0.6, 1)`, opacity: 0 },
              ],
              { duration: f.time, delay: f.delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
            )
          }}
          className="absolute bg-gold opacity-0"
          style={{ width: f.size, height: f.size * 0.7, borderRadius: '40% 60% 55% 45%' }}
        />
      ))}
    </span>
  )
}

type Result = { seal: SealDesign | null; accent: TopicAccent; reason: SealReason; count: number }

/** Turns a waiting seal into a pressed one. The learner makes the impression themselves. */
export function SealPress({ className, primary = true }: { className?: string; primary?: boolean }) {
  const { state, press, setSound } = useRewards()
  const card = useRef<HTMLElement>(null)
  const name = useRef<HTMLHeadingElement>(null)
  const reduced = useReducedMotion()
  const [result, setResult] = useState<Result | null>(null)
  const waiting = state.pending[0]
  // The button is gone once the last seal is pressed, so focus moves to what it became.
  useEffect(() => {
    if (result && !waiting) name.current?.focus({ preventScroll: true })
  }, [result, waiting])
  if (!waiting && !result) return null

  function onPress() {
    if (!waiting) return
    // Enter can press from further down the page; the reveal should be seen.
    card.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
    const seal = press()
    setResult({ seal, accent: waiting.accent, reason: waiting.reason, count: state.seals.length + (seal ? 1 : 0) })
    window.setTimeout(sound.press, reduced ? 0 : 200)
    if (seal && seal.rarity !== 'common') window.setTimeout(sound.reward, 340)
  }

  const special = result?.seal && (result.seal.rarity === 'rare' || result.seal.rarity === 'gilt')
  return (
    <section ref={card} aria-label="Seal" className={cn('scroll-my-24 flex flex-col items-center gap-5 rounded-xl border border-line bg-surface px-5 py-6 text-center sm:flex-row sm:text-left', className)}>
      <div className="relative grid size-40 shrink-0 place-items-center">
        {result?.seal ? (
          <>
            <span key={`ring-${result.count}`} className={cn('seal-ring absolute inset-2 rounded-full border-2', special ? 'border-gold' : 'border-pigment')} aria-hidden />
            <span key={result.seal.id} className="seal-press block">
              <Seal design={result.seal} accent={result.accent} size={156} />
            </span>
            {special && !reduced ? <GoldLeaf key={`leaf-${result.count}`} /> : null}
          </>
        ) : result ? (
          <p className="font-serif text-3xl tabular">+{SPARE_INK}</p>
        ) : (
          <button type="button" onClick={onPress} aria-label="Press your seal" className="group grid size-36 place-items-center rounded-full border border-dashed border-pigment-line bg-pigment-soft text-pigment transition-[transform,border-color] duration-150 hover:border-pigment active:scale-95">
            <Stamp className="size-9 transition-transform duration-200 group-hover:-translate-y-1" strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>
      <div className="min-w-0 flex-1" aria-live="polite">
        {result ? (
          result.seal ? (
            <>
              <h3 ref={name} tabIndex={-1} className="font-serif text-[1.7rem] leading-tight tracking-[-0.01em] outline-none">{result.seal.name}</h3>
              <p className="mt-1 text-sm text-ink-muted">
                <span className={cn('font-semibold', special ? 'text-gold-ink' : 'text-ink')}>{rarityLabel[result.seal.rarity]}</span>, {reasonText[result.reason]}. That makes {result.count} of {SEALS.length}.
              </p>
            </>
          ) : (
            <>
              <h3 ref={name} tabIndex={-1} className="font-serif text-[1.7rem] leading-tight outline-none">Your collection is complete</h3>
              <p className="mt-1 text-sm text-ink-muted">Every seal is yours, so this one became {SPARE_INK} ink.</p>
            </>
          )
        ) : (
          <>
            <h3 className="font-serif text-[1.7rem] leading-tight tracking-[-0.01em]">A seal is waiting</h3>
            <p className="mt-1 text-sm text-ink-muted">Earned {reasonText[waiting!.reason]}. You won’t know which one until you press it.</p>
          </>
        )}
        {waiting ? (
          <Button variant={primary ? 'primary' : 'secondary'} size="lg" className="mt-4" onClick={onPress} data-finish-primary={primary ? '' : undefined}>
            <Stamp aria-hidden />
            {result ? `Press the next one (${state.pending.length})` : 'Press it'}
          </Button>
        ) : null}
        {result && !state.sound && result.count <= 1 ? (
          <Button
            variant="ghost"
            className="mt-3 -ml-3.5 max-sm:ml-0"
            onClick={() => {
              setSound(true)
              window.setTimeout(sound.press, 60)
            }}
          >
            <Volume2 aria-hidden />
            Hear it: turn sound on
          </Button>
        ) : null}
      </div>
    </section>
  )
}
