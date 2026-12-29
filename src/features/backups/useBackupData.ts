import { useCallback } from 'react'
import { useLibrary } from '@/app/providers/StudyProvider'
import { useTheme } from '@/app/providers/ThemeProvider'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { buildSnapshot, type ValidBackup } from './snapshot'

/** Builds the current snapshot on demand. */
export function useCurrentSnapshot() {
  const { library, decks, attempts } = useLibrary()
  const { preference } = useTheme()
  const { state: rewards } = useRewards()
  return useCallback(() => buildSnapshot({ library, decks, attempts, theme: preference, rewards }), [library, decks, attempts, preference, rewards])
}

/** Restores a validated backup: replaces every deck, answer and preference. */
export function useRestoreBackup() {
  const { restore } = useLibrary()
  const { setPreference } = useTheme()
  return useCallback(
    async (backup: ValidBackup) => {
      await restore(backup.restore)
      setPreference(backup.theme)
    },
    [restore, setPreference],
  )
}
