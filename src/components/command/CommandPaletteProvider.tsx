import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useHotkeys } from '@/hooks/useHotkeys'

interface PaletteContextValue {
  open: boolean
  setOpen: (open: boolean) => void
}

const PaletteContext = createContext<PaletteContextValue | null>(null)

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)

  useHotkeys(
    (event) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey) {
        event.preventDefault()
        setOpen((o) => !o)
      }
    },
    { allowInInputs: true },
  )

  const value = useMemo(() => ({ open, setOpen }), [open])
  return <PaletteContext.Provider value={value}>{children}</PaletteContext.Provider>
}

export function useCommandPalette() {
  const ctx = useContext(PaletteContext)
  if (!ctx) throw new Error('useCommandPalette must be used inside CommandPaletteProvider')
  return ctx
}
