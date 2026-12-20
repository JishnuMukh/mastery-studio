import type { MasterySnapshot } from '@/types/progress'

/**
 * DEMO ANALYTICS — fixed sample numbers that illustrate the Mastery Radar.
 * Real values will be computed from stored attempts in a later phase.
 */
export const demoMastery: Record<string, MasterySnapshot> = {
  'demo-foundations': {
    deckId: 'demo-foundations',
    overall: 0.71,
    targetAccuracy: 0.8,
    targetPaceSec: 75,
    streakDays: 4,
    topics: [
      { topicId: 'calc', accuracy: 0.64, answered: 86, minutesSpent: 142, avgPaceSec: 92, trend: [0.48, 0.52, 0.55, 0.51, 0.6, 0.62, 0.64] },
      { topicId: 'algo', accuracy: 0.83, answered: 112, minutesSpent: 168, avgPaceSec: 71, trend: [0.7, 0.74, 0.78, 0.8, 0.79, 0.82, 0.83] },
      { topicId: 'cell', accuracy: 0.69, answered: 64, minutesSpent: 76, avgPaceSec: 58, trend: [0.75, 0.73, 0.7, 0.66, 0.68, 0.67, 0.69] },
    ],
    recent: [
      { date: '2026-12-03', answered: 18, accuracy: 0.56, minutes: 26 },
      { date: '2026-12-05', answered: 22, accuracy: 0.59, minutes: 31 },
      { date: '2026-12-06', answered: 15, accuracy: 0.67, minutes: 19 },
      { date: '2026-12-08', answered: 24, accuracy: 0.63, minutes: 33 },
      { date: '2026-12-09', answered: 20, accuracy: 0.7, minutes: 27 },
      { date: '2026-12-11', answered: 26, accuracy: 0.69, minutes: 35 },
      { date: '2026-12-12', answered: 12, accuracy: 0.75, minutes: 14 },
      { date: '2026-12-14', answered: 28, accuracy: 0.71, minutes: 38 },
      { date: '2026-12-15', answered: 19, accuracy: 0.79, minutes: 24 },
      { date: '2026-12-16', answered: 23, accuracy: 0.74, minutes: 29 },
      { date: '2026-12-17', answered: 25, accuracy: 0.8, minutes: 32 },
    ],
  },
  'demo-econ-stats': {
    deckId: 'demo-econ-stats',
    overall: 0.58,
    targetAccuracy: 0.75,
    targetPaceSec: 80,
    streakDays: 1,
    topics: [
      { topicId: 'micro', accuracy: 0.66, answered: 41, minutesSpent: 52, avgPaceSec: 76, trend: [0.55, 0.6, 0.58, 0.63, 0.66] },
      { topicId: 'stats', accuracy: 0.49, answered: 37, minutesSpent: 61, avgPaceSec: 99, trend: [0.4, 0.46, 0.44, 0.5, 0.49] },
    ],
    recent: [
      { date: '2026-12-10', answered: 14, accuracy: 0.5, minutes: 21 },
      { date: '2026-12-13', answered: 20, accuracy: 0.55, minutes: 27 },
      { date: '2026-12-15', answered: 22, accuracy: 0.59, minutes: 30 },
      { date: '2026-12-17', answered: 22, accuracy: 0.64, minutes: 35 },
    ],
  },
}
