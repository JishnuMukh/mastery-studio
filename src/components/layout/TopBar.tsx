import { useLocation } from 'react-router'
import { useStudy } from '@/app/providers/StudyProvider'
import { BrandMark } from '@/components/shared/BrandMark'
import { DeckSwitcher } from '@/components/navigation/DeckSwitcher'
import { InkCounter } from '@/features/rewards/components/InkCounter'
import { navItems } from '@/components/navigation/navItems'
import { BackupMenu, CommandTrigger, SettingsMenu } from '@/components/navigation/UtilityMenus'

/** Consistent utility bar above every view. */
export function TopBar() {
  const { pathname } = useLocation()
  const { deck } = useStudy()
  const view = navItems.find((n) => pathname.startsWith(n.to))
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-canvas px-3 sm:px-4 lg:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <BrandMark size={24} className="md:hidden" />
        <span className="hidden truncate text-[0.8125rem] text-ink-muted md:inline">{deck.title}</span>
        <span className="hidden px-1 text-ink-faint md:inline" aria-hidden>
          /
        </span>
        <span className="hidden truncate text-[0.8125rem] font-medium text-ink md:inline">{view?.label}</span>
        <div className="min-w-0 md:hidden">
          <DeckSwitcher variant="compact" />
        </div>
        <div className="hidden md:block lg:hidden">
          <DeckSwitcher variant="icon" />
        </div>
      </div>
      <div className="hidden w-64 sm:block">
        <CommandTrigger />
      </div>
      <InkCounter />
      <div className="flex items-center gap-0.5">
        <div className="sm:hidden">
          <CommandTrigger compact />
        </div>
        <div className="hidden xl:block">
          <BackupMenu showLabel />
        </div>
        <div className="hidden sm:block xl:hidden">
          <BackupMenu />
        </div>
        <SettingsMenu />
      </div>
    </header>
  )
}
