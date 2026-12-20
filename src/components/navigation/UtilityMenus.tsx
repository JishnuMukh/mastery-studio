import { ArchiveRestore, ClipboardCopy, FileJson, KeyRound, Monitor, Moon, Search, Sun, Upload } from 'lucide-react'
import { useTheme, type ThemePreference } from '@/app/providers/ThemeProvider'
import { useCommandPalette } from '@/components/command/CommandPaletteProvider'
import { Button } from '@/components/ui/Button'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from '@/components/ui/DropdownMenu'
import { Kbd, modKey } from '@/components/ui/Kbd'
import { Tip } from '@/components/ui/Tooltip'
import { useBackup } from '@/features/backups/BackupProvider'

export function CommandTrigger({ compact }: { compact?: boolean }) {
  const { setOpen } = useCommandPalette()
  if (compact) {
    return (
      <Button variant="ghost" size="icon" aria-label="Open command palette" onClick={() => setOpen(true)}>
        <Search aria-hidden />
      </Button>
    )
  }
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-keyshortcuts="Meta+K Control+K"
      className="flex h-9 w-full max-w-64 items-center gap-2.5 rounded-md border border-line bg-recessed pr-1.5 pl-3 text-[13px] text-ink-faint transition-colors hover:border-line-strong hover:text-ink-muted"
    >
      <Search className="size-4" aria-hidden />
      <span className="flex-1 text-left">Search or run a command…</span>
      <Kbd>{modKey}&nbsp;K</Kbd>
    </button>
  )
}

export function BackupMenu({ showLabel }: { showLabel?: boolean }) {
  const backup = useBackup()
  return (
    <Menu>
      <Tip label="Backup & restore">
        <MenuTrigger asChild>
          <Button variant="ghost" size={showLabel ? 'md' : 'icon'} aria-label={showLabel ? undefined : 'Backup and restore'} className="data-[state=open]:bg-recessed data-[state=open]:text-ink">
            <ArchiveRestore aria-hidden />
            {showLabel ? 'Backup' : null}
          </Button>
        </MenuTrigger>
      </Tip>
      <MenuContent>
        <MenuLabel>Backup & restore</MenuLabel>
        <MenuItem onSelect={backup.exportJson}>
          <FileJson aria-hidden /> Export JSON
        </MenuItem>
        <MenuItem onSelect={() => backup.open('import')}>
          <Upload aria-hidden /> Restore from file…
        </MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={() => backup.open('code')}>
          <KeyRound aria-hidden /> Backup code…
        </MenuItem>
        <MenuItem onSelect={() => void backup.copyCode()}>
          <ClipboardCopy aria-hidden /> Copy backup code
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

const themeIcon = { light: Sun, dark: Moon, system: Monitor } as const

export function ThemeMenu() {
  const { preference, resolved, setPreference } = useTheme()
  const Icon = resolved === 'dark' ? Moon : Sun
  return (
    <Menu>
      <Tip label="Theme">
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Theme: ${preference}`} className="data-[state=open]:bg-recessed data-[state=open]:text-ink">
            <Icon aria-hidden />
          </Button>
        </MenuTrigger>
      </Tip>
      <MenuContent className="min-w-44">
        <MenuLabel>Theme</MenuLabel>
        <MenuRadioGroup value={preference} onValueChange={(v) => setPreference(v as ThemePreference)}>
          {(['light', 'dark', 'system'] as const).map((p) => {
            const I = themeIcon[p]
            return (
              <MenuRadioItem key={p} value={p}>
                <I aria-hidden />
                {p === 'system' ? 'System' : p === 'light' ? 'Light' : 'Dark'}
              </MenuRadioItem>
            )
          })}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}
