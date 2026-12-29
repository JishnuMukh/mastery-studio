import { useEffect, useRef } from 'react'

const EVENT = 'ms:ink'
interface InkDetail {
  amount: number
  tier: number
  from: DOMRect | null
}

/** Sends a drop from the chosen answer to the ink counter. */
export function sendInk(amount: number, tier: number) {
  const from = document.querySelector('[data-answer-option][aria-checked="true"]')?.getBoundingClientRect() ?? null
  window.dispatchEvent(new CustomEvent<InkDetail>(EVENT, { detail: { amount, tier, from } }))
}

/** The overlay the drop travels through. Purely decorative: the counter itself carries the value. */
export function InkFlight() {
  const layer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onInk = (event: Event) => {
      const { amount, tier, from } = (event as CustomEvent<InkDetail>).detail
      const target = [...document.querySelectorAll('[data-ink-counter]')].find((el) => el.getBoundingClientRect().width > 0)
      const to = target?.getBoundingClientRect()
      const root = layer.current
      if (!root || !from || !to || amount < 5 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const x = document.createElement('span')
      const y = document.createElement('span')
      x.className = 'absolute top-0 left-0 block'
      y.className = `block rounded-full px-2 py-0.5 text-[0.8125rem] font-semibold tabular ${tier >= 3 ? 'bg-gold text-[oklch(0.24_0.03_70)]' : 'bg-pigment text-pigment-fg'}`
      y.textContent = `+${amount}`
      x.append(y)
      root.append(x)
      const start = { x: from.right - 58, y: from.top + from.height / 2 - 12 }
      const end = { x: to.left + 12, y: to.top + 4 }
      // Separate easings on each axis bend the path into an arc.
      const timing = { duration: 560, fill: 'both' as const }
      x.animate([{ transform: `translateX(${start.x}px)` }, { transform: `translateX(${end.x}px)` }], { ...timing, easing: 'cubic-bezier(0.5, 0, 0.75, 0.6)' })
      const drop = y.animate(
        [
          { transform: `translateY(${start.y}px) scale(0.7)`, opacity: 0 },
          { transform: `translateY(${start.y - 6}px) scale(1)`, opacity: 1, offset: 0.18 },
          { transform: `translateY(${end.y}px) scale(0.55)`, opacity: 0.85 },
        ],
        { ...timing, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' },
      )
      drop.onfinish = drop.oncancel = () => x.remove()
    }
    window.addEventListener(EVENT, onInk)
    return () => window.removeEventListener(EVENT, onInk)
  }, [])
  return <div ref={layer} className="pointer-events-none fixed inset-0 z-[55] overflow-hidden" aria-hidden />
}
