import { useEffect } from 'react'
import { isOverlayOpen, useHotkeys } from '@/hooks/useHotkeys'
import type { OptionIndex } from '@/types/deck'
import type { Confidence } from '@/types/progress'
import { useArena } from '../model/ArenaSessionProvider'
import { useStudy } from '@/app/providers/StudyProvider'

/**
 * Arena shortcuts: 1–n choose (n = option count, up to 6), Enter checks,
 * Shift+n crosses out, G/F/C stake a wager, → advances (also 5 when a question has fewer than five options), ← goes back,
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
      // Holding a key must not race through questions or finish an exam.
      if (event.repeat) {
        if (event.key === 'Enter' && event.target instanceof Element && event.target.closest('[data-arena]')) event.preventDefault()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey || isOverlayOpen()) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('[data-keys-local]') && event.key.startsWith('Arrow')) return

      const { session, current, response } = arena
      const done = session.completedAt !== null
      const key = event.key

      const optionCount = current?.options.length ?? 0
      const digit = /^Digit([1-6])$/.exec(event.code)?.[1]
      // On layouts such as French AZERTY digits are typed with Shift, so there Shift+n chooses.
      if (event.shiftKey && digit && !/^\d$/.test(key) && Number(digit) <= optionCount && !done && !response.checked) {
        event.preventDefault()
        arena.strike(Number(digit) - 1)
        return
      }
      const stake = ({ g: 1, f: 2, c: 3 } as Record<string, Confidence>)[key.toLowerCase()]
      if (stake && state.mode === 'wager' && !done && response.selected !== null && !response.checked) {
        event.preventDefault()
        arena.check(stake)
        return
      }
      if (/^[1-6]$/.test(key) && Number(key) <= optionCount && !done && current) {
        event.preventDefault()
        arena.select((Number(key) - 1) as OptionIndex)
        return
      }
      if (key === 'Enter') {
        // Buttons and links handle Enter themselves; answer options defer to us.
        if (target && target.closest('button, a') && !target.closest('[data-answer-option]')) return
        if (done) {
          const primary = document.querySelector<HTMLButtonElement>('[data-finish-primary]')
          if (primary) event.preventDefault()
          primary?.click()
          return
        }
        if (!current) return
        event.preventDefault()
        // A wager is checked by naming your confidence, not by Enter.
        if (state.mode === 'wager' && !response.checked) return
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
