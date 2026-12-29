import { animate, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Tip } from '@/components/ui/Tooltip'
import { levelFor, rankFor } from '../model/ink'
import { useRewards } from '../RewardsProvider'

/** Counts from the previous value to the new one. */
export function useCountUp(value: number, { duration = 0.6, delay = 0, from }: { duration?: number; delay?: number; from?: number } = {}) {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(from ?? value)
  const current = useRef(from ?? value)
  useEffect(() => {
    if (current.current === value) return
    if (reduced) {
      current.current = value
      setShown(value)
      return
    }
    const controls = animate(current.current, value, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        current.current = v
        setShown(Math.round(v))
      },
    })
    return () => controls.stop()
  }, [value, duration, delay, reduced])
  return shown
}

/** Level and ink in the top bar; the target of every drop. */
export function InkCounter() {
  const { state, today } = useRewards()
  const { level, progress, toNext } = levelFor(state.ink)
  const ink = useCountUp(state.ink, { delay: 0.42, duration: 0.45 })
  const todayInk = state.days[today]?.ink ?? 0
  return (
    <Tip label={`${rankFor(level)}. ${toNext} ink to level ${level + 1}, ${todayInk} earned today`}>
      <Link
        to="/collection"
        data-ink-counter
        aria-label={`Level ${level}, ${state.ink} ink. Open your collection`}
        className="group flex h-9 items-center gap-2 rounded-md px-2 text-[0.8125rem] transition-colors hover:bg-recessed"
      >
        <motion.span
          key={state.ink}
          initial={{ scale: 1 }}
          animate={{ scale: [1, 1.14, 1] }}
          transition={{ delay: 0.5, duration: 0.3 }}
          className="grid size-6 place-items-center rounded-full bg-pigment font-mono text-[0.6875rem] font-semibold text-pigment-fg tabular"
        >
          {level}
        </motion.span>
        <span className="flex flex-col gap-[3px]">
          <span className="leading-none font-semibold text-ink tabular">
            {ink.toLocaleString()} <span className="font-normal text-ink-muted">ink</span>
          </span>
          <span className="block h-[3px] w-full min-w-12 overflow-hidden rounded-full bg-recessed-strong" aria-hidden>
            <span className="block h-full origin-left rounded-full bg-pigment transition-transform duration-500 ease-out-quart" style={{ transform: `scaleX(${progress})` }} />
          </span>
        </span>
      </Link>
    </Tip>
  )
}
