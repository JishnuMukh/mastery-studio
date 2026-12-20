import { useEffect, useRef } from 'react'

export type HotkeyHandler = (event: KeyboardEvent) => void

/** True when the keystroke belongs to a text field or a control that handles its own keys. */
export function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return false
}

/** True when a modal surface (dialog, menu) currently owns the keyboard. */
export function isOverlayOpen() {
  return Boolean(document.querySelector('[role="dialog"][data-state="open"], [role="menu"][data-state="open"]'))
}

interface Options {
  enabled?: boolean
  /** Fire even when focus is in a text field (used for Cmd/Ctrl+K). */
  allowInInputs?: boolean
}

/**
 * Global keydown handler. `handler` returns nothing; it calls
 * preventDefault itself for keys it consumes.
 */
export function useHotkeys(handler: HotkeyHandler, { enabled = true, allowInInputs = false }: Options = {}) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    if (!enabled) return
    const listener = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (!allowInInputs && isTypingTarget(event.target)) return
      ref.current(event)
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [enabled, allowInInputs])
}
