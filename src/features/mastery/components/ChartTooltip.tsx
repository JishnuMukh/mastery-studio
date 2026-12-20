import { useCallback, useRef, useState, type ReactNode } from 'react'

interface TipState {
  x: number
  y: number
  content: ReactNode
}

/**
 * Hover/focus tooltip anchored above a mark. Attach `ref` to the
 * relatively positioned chart box and call `show(markElement, content)`.
 */
export function useChartTooltip<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null)
  const [tip, setTip] = useState<TipState | null>(null)
  const show = useCallback((el: Element, content: ReactNode) => {
    const box = ref.current?.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    if (!box) return
    setTip({ x: r.left + r.width / 2 - box.left, y: r.top - box.top, content })
  }, [])
  const hide = useCallback(() => setTip(null), [])
  const node = tip ? (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-max max-w-60 -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-md border border-line bg-surface-raised px-2.5 py-1.5 text-xs text-ink shadow-pop"
      style={{ left: tip.x, top: tip.y }}
    >
      {tip.content}
    </div>
  ) : null
  return { ref, show, hide, node }
}
