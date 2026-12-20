import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useStudy } from '@/app/providers/StudyProvider'
import { useTheme } from '@/app/providers/ThemeProvider'
import { useToast } from '@/components/ui/Toast'
import { BackupDialog } from './BackupDialog'
import { buildSnapshot, downloadJson, encodeBackupCode } from './snapshot'

export type BackupTab = 'export' | 'import' | 'code'

interface BackupContextValue {
  open: (tab?: BackupTab) => void
  exportJson: () => void
  copyCode: () => Promise<void>
}

const BackupContext = createContext<BackupContextValue | null>(null)

export function BackupProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<BackupTab | null>(null)
  const { state } = useStudy()
  const { preference } = useTheme()
  const notify = useToast()

  const exportJson = useCallback(() => {
    downloadJson(buildSnapshot(state, preference))
    notify('Backup file exported')
  }, [state, preference, notify])

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(encodeBackupCode(buildSnapshot(state, preference)))
      notify('Backup code copied')
    } catch {
      setTab('code')
      notify('Clipboard unavailable. Copy the code manually.', 'info')
    }
  }, [state, preference, notify])

  const value = useMemo(() => ({ open: (t: BackupTab = 'export') => setTab(t), exportJson, copyCode }), [exportJson, copyCode])

  return (
    <BackupContext.Provider value={value}>
      {children}
      <BackupDialog tab={tab} onTabChange={setTab} onClose={() => setTab(null)} onExport={exportJson} />
    </BackupContext.Provider>
  )
}

export function useBackup() {
  const ctx = useContext(BackupContext)
  if (!ctx) throw new Error('useBackup must be used inside BackupProvider')
  return ctx
}
