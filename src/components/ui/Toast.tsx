import { AnimatePresence, motion } from 'motion/react'
import { Check, Info, Trophy } from 'lucide-react'
import { cn } from '@/lib/cn'
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

/** `reward` marks something earned: gold, and on screen a little longer. */
type ToastTone = 'success' | 'info' | 'reward'
interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

const ToastContext = createContext<((message: string, tone?: ToastTone) => void) | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = nextId.current++
    setItems((list) => [...list.slice(-2), { id, message, tone }])
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), tone === 'reward' ? 4200 : 3200)
  }, [])

  const value = useMemo(() => notify, [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 480, damping: 36 }}
              className={cn(
                'pointer-events-auto flex items-center gap-2 rounded-lg py-2 pr-3.5 pl-3 text-[13px] font-medium shadow-pop',
                t.tone === 'reward' ? 'border border-gold-line bg-gold-soft text-gold-ink' : 'bg-ink text-canvas',
              )}
            >
              {t.tone === 'reward' ? <Trophy className="size-4" aria-hidden /> : t.tone === 'success' ? <Check className="size-4" aria-hidden /> : <Info className="size-4" aria-hidden />}
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
