import { BookmarkCheck, Gauge, Target, type LucideIcon } from 'lucide-react'
import type { StudyMode } from '@/types/deck'

export const modeMeta: Record<StudyMode, { label: string; blurb: string; icon: LucideIcon }> = {
  practice: { label: 'Practice', blurb: 'Check each answer as you go', icon: Target },
  exam: { label: 'Exam', blurb: 'Answers revealed at the end', icon: Gauge },
  review: { label: 'Review', blurb: 'Only your bookmarked questions', icon: BookmarkCheck },
}
