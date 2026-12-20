import { useMemo } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { computeMastery, studyStreak } from './computeMastery'

/** Mastery for the open deck, recomputed whenever answers or the deck change. */
export function useMastery() {
  const { deck, attempts } = useStudy()
  return useMemo(() => computeMastery(deck, attempts), [deck, attempts])
}

export function useStreak() {
  const { attempts } = useStudy()
  return useMemo(() => studyStreak(attempts, Date.now()), [attempts])
}
