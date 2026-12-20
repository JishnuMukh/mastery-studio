import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'
import { CommandPaletteProvider } from '@/components/command/CommandPaletteProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { TooltipProvider } from '@/components/ui/Tooltip'
import { ArenaSessionProvider } from '@/features/arena/model/ArenaSessionProvider'
import { BackupProvider } from '@/features/backups/BackupProvider'
import { StudyProvider } from './providers/StudyProvider'
import { ThemeProvider } from './providers/ThemeProvider'
import { router } from './router'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <StudyProvider>
            <ArenaSessionProvider>
              <BackupProvider>
                <CommandPaletteProvider>
                  <TooltipProvider delayDuration={400} skipDelayDuration={200}>
                    <RouterProvider router={router} />
                  </TooltipProvider>
                </CommandPaletteProvider>
              </BackupProvider>
            </ArenaSessionProvider>
          </StudyProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}
