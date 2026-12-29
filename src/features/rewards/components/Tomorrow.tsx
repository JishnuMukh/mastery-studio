import { useMemo } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { buildMemory, comingTomorrow } from '../model/memory'

/** What comes back tomorrow: an honest reason to return, taken from the review schedule. */
export function Tomorrow({ className, pace = 30 }: { className?: string; pace?: number }) {
  const { deck, attempts } = useStudy()
  const { count, nemeses } = useMemo(() => comingTomorrow(deck, buildMemory(deck, attempts), Date.now()), [deck, attempts])
  if (!count) return null
  const minutes = Math.max(1, Math.round((count * pace) / 60))
  return (
    <p className={className}>
      {count === 1 ? '1 question comes' : `${count} questions come`} back tomorrow, about {minutes === 1 ? 'a minute' : `${minutes} minutes`}.
      {nemeses ? ` ${nemeses === 1 ? 'One is a nemesis: get it right and it falls.' : `${nemeses} are nemeses: get them right and they fall.`}` : ''}
    </p>
  )
}
