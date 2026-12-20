import type { Deck } from '@/types/deck'
import { foundationsDeck } from './foundations'
import { economicsDeck } from './economics'

export { demoMastery } from './mastery'

/** Sample decks shown in Phase 1. A deck repository replaces this later. */
export const demoDecks: Deck[] = [foundationsDeck, economicsDeck]
