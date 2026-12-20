import { useEffect } from 'react'
import { isOverlayOpen, useHotkeys } from '@/hooks/useHotkeys'
import type { OptionIndex } from '@/types/deck'
import { useArena } from '../model/ArenaSessionProvider'
import { useStudy } from '@/app/providers/StudyProvider'

/**
 * Arena shortcuts: 1–n choose (n = option count, up to 6), Enter checks,
 * → advances (also 5 when a question has fewer than five options), ← goes back,
 * B bookmarks, E toggles the explanation.
 */
export function useArenaKeyboard(enabled: boolean) {
  const arena = useArena()
  const { state, toggleQuestionBookmark } = useStudy()

  // A pointer click on a secondary control (bookmark, progress tick, topic…) would
  // otherwise keep focus there, so the next Enter re-clicks it instead of
  // checking the answer. Keyboard activation fires no pointer events, so
  // keyboard users keep their focus position.
  useEffect(() => {
    if (!enabled) return
    const onPointerUp = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return
      const button = event.target.closest('button')
      if (!button?.closest('[data-arena]')) return
      if (button.closest('[data-answer-option], [data-arena-primary]') || button.hasAttribute('aria-haspopup')) return
      window.setTimeout(() => button.blur(), 0)
    }
    document.addEventListener('pointerup', onPointerUp)
    return () => document.removeEventListener('pointerup', onPointerUp)
  }, [enabled])

  useHotkeys(
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isOverlayOpen()) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('[data-keys-local]') && event.key.startsWith('Arrow')) return

      const { session, current, response } = arena
      const done = session.completedAt !== null
      const key = event.key

      const optionCount = current?.options.length ?? 0
      if (/^[1-6]$/.test(key) && Number(key) <= optionCount && !done && current) {
        event.preventDefault()
        arena.select((Number(key) - 1) as OptionIndex)
        return
      }
      if (key === 'Enter') {
        // Buttons and links handle Enter themselves; answer options defer to us.
        if (target && target.closest('button, a') && !target.closest('[data-answer-option]')) return
        if (done || !current) return
        event.preventDefault()
        if (state.mode !== 'exam' && response.selected !== null && !response.checked) arena.check()
        else if (response.checked || state.mode === 'exam') arena.next()
        return
      }
      if ((key === '5' && optionCount < 5) || key === 'ArrowRight') {
        event.preventDefault()
        arena.next()
        return
      }
      if (key === 'ArrowLeft') {
        event.preventDefault()
        arena.prev()
        return
      }
      if ((key === 'b' || key === 'B') && current && !done) {
        event.preventDefault()
        toggleQuestionBookmark(current.id)
        return
      }
      if ((key === 'e' || key === 'E') && response.checked && !done) {
        event.preventDefault()
        arena.toggleExplanation()
      }
    },
    { enabled },
  )
}
