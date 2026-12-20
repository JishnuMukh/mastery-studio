import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useToast } from '@/components/ui/Toast'
import { BackupDialog } from './BackupDialog'
import { downloadJson, encodeBackupCode } from './snapshot'
import { useCurrentSnapshot } from './useBackupData'

export type BackupTab = 'export' | 'import' | 'code'

interface BackupContextValue {
  open: (tab?: BackupTab) => void
  exportJson: () => void
  copyCode: () => Promise<void>
}

const BackupContext = createContext<BackupContextValue | null>(null)

export function BackupProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<BackupTab | null>(null)
  const snapshot = useCurrentSnapshot()
  const notify = useToast()

  const exportJson = useCallback(() => {
    downloadJson(snapshot())
    notify('Backup file exported')
  }, [snapshot, notify])

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(await encodeBackupCode(snapshot()))
      notify('Backup code copied')
    } catch {
      setTab('code')
      notify('Clipboard unavailable. Copy the code manually.', 'info')
    }
  }, [snapshot, notify])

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
