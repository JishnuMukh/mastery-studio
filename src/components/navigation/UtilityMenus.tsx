import { ArchiveRestore, ClipboardCopy, FileJson, History, KeyRound, Monitor, Moon, Search, Settings, Sun, Upload, Volume2, VolumeX } from 'lucide-react'
import { useTheme, type ThemePreference } from '@/app/providers/ThemeProvider'
import { useCommandPalette } from '@/components/command/CommandPaletteProvider'
import { Button } from '@/components/ui/Button'
import { Menu, MenuContent, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from '@/components/ui/DropdownMenu'
import { Kbd, modKey } from '@/components/ui/Kbd'
import { Tip } from '@/components/ui/Tooltip'
import { useBackup } from '@/features/backups/BackupProvider'
import { useRewards } from '@/features/rewards/RewardsProvider'
import { sound } from '@/lib/sound'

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
      className="flex h-9 w-full max-w-64 items-center gap-2.5 rounded-md border border-line bg-recessed pr-1.5 pl-3 text-[0.8125rem] text-ink-faint transition-colors hover:border-line-strong hover:text-ink-muted"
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

function ThemeChoices() {
  const { preference, setPreference } = useTheme()
  return (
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
  )
}

export function ThemeMenu() {
  const { preference, resolved } = useTheme()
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
        <ThemeChoices />
      </MenuContent>
    </Menu>
  )
}

/** Version A keeps running at the site root; B lives in the /b/ folder beneath it. */
const versionA = import.meta.env.BASE_URL.endsWith('/b/') ? import.meta.env.BASE_URL.slice(0, -2) : null

/** Sound, theme and the way back to version A. On phones it also holds backup. */
export function SettingsMenu() {
  const { state, setSound } = useRewards()
  const backup = useBackup()
  return (
    <Menu>
      <Tip label="Settings">
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Settings" className="data-[state=open]:bg-recessed data-[state=open]:text-ink">
            <Settings aria-hidden />
          </Button>
        </MenuTrigger>
      </Tip>
      <MenuContent className="min-w-52">
        <MenuItem
          onSelect={() => {
            setSound(!state.sound)
            if (!state.sound) sound.correct(1)
          }}
        >
          {state.sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
          {state.sound ? 'Turn sound off' : 'Turn sound on'}
        </MenuItem>
        <MenuSeparator />
        <MenuLabel>Theme</MenuLabel>
        <ThemeChoices />
        <MenuSeparator />
        <MenuItem className="sm:hidden" onSelect={() => backup.open('export')}>
          <ArchiveRestore aria-hidden /> Backup and restore…
        </MenuItem>
        {versionA ? (
          <MenuItem onSelect={() => window.location.assign(versionA)}>
            <History aria-hidden /> Open Mastery Studio
          </MenuItem>
        ) : null}
      </MenuContent>
    </Menu>
  )
}
