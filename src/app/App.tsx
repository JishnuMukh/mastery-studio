import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'
import { CommandPaletteProvider } from '@/components/command/CommandPaletteProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { TooltipProvider } from '@/components/ui/Tooltip'
import { ArenaSessionProvider } from '@/features/arena/model/ArenaSessionProvider'
import { BackupProvider } from '@/features/backups/BackupProvider'
import { DeckEditorProvider } from '@/features/decks/DeckEditorProvider'
import { DeckGate, StudyProvider } from './providers/StudyProvider'
import { ThemeProvider } from './providers/ThemeProvider'
import { Welcome } from './routes/Welcome'
import { router } from './router'

/**
 * Library-level providers (storage, backups, deck editor) work with no decks.
 * Everything below DeckGate needs an open deck; with none, Welcome shows instead.
 */
export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <TooltipProvider delayDuration={400} skipDelayDuration={200}>
            <StudyProvider>
              <BackupProvider>
                <DeckEditorProvider>
                  <DeckGate fallback={<Welcome />}>
                    <ArenaSessionProvider>
                      <CommandPaletteProvider>
                        <RouterProvider router={router} />
                      </CommandPaletteProvider>
                    </ArenaSessionProvider>
                  </DeckGate>
                </DeckEditorProvider>
              </BackupProvider>
            </StudyProvider>
          </TooltipProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}
