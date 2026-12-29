import { NavLink } from 'react-router'
import { useCommandPalette } from '@/components/command/CommandPaletteProvider'
import { BrandMark } from '@/components/shared/BrandMark'
import { DeckSwitcher } from '@/components/navigation/DeckSwitcher'
import { navItems } from '@/components/navigation/navItems'
import { Kbd, modKey } from '@/components/ui/Kbd'
import { Tip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'
import { ProgressSummary } from './ProgressSummary'
import { useNavMeta } from './useNavMeta'

/** Full sidebar from `lg`; an icon rail between `md` and `lg`; hidden on phones. */
export function Sidebar() {
  const meta = useNavMeta()
  const { setOpen } = useCommandPalette()
  return (
    <>
      <aside aria-label="Primary" className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-line bg-canvas px-3 pt-4 pb-3 lg:flex">
        <div className="flex items-center gap-2.5 px-2 pb-5">
          <BrandMark size={26} />
          <span className="text-[0.9375rem] font-semibold tracking-[-0.015em]">Mastery Studio</span>
        </div>
        <DeckSwitcher />
        <nav aria-label="Main" className="mt-5">
          <ul className="space-y-0.5">
            {navItems.map((item, i) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-md px-2.5 text-sm transition-colors',
                      i === 0 ? 'h-11 font-semibold' : 'h-9 font-medium',
                      isActive ? 'bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line)]' : 'text-ink-muted hover:bg-recessed hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? <span className="absolute top-2 bottom-2 -left-3 w-[3px] rounded-r-full bg-pigment" aria-hidden /> : null}
                      <item.icon className={cn('shrink-0', i === 0 ? 'size-[18px]' : 'size-4')} aria-hidden />
                      <span className="flex-1 truncate">{item.label}</span>
                      {meta[item.to] ? <span className="text-xs font-normal text-ink-faint tabular">{meta[item.to]}</span> : null}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto space-y-3">
          <ProgressSummary />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-ink-faint transition-colors hover:bg-recessed hover:text-ink-muted"
          >
            Command palette
            <Kbd>{modKey}&nbsp;K</Kbd>
          </button>
        </div>
      </aside>

      <aside aria-label="Primary" className="sticky top-0 hidden h-dvh w-16 shrink-0 flex-col items-center border-r border-line bg-canvas py-4 md:flex lg:hidden">
        <BrandMark size={28} />
        <nav aria-label="Main" className="mt-6">
          <ul className="flex flex-col items-center gap-1.5">
            {navItems.map((item) => (
              <li key={item.to}>
                <Tip label={item.label} side="right">
                  <NavLink
                    to={item.to}
                    aria-label={item.label}
                    // A plain string: Radix Slot (tooltip trigger) cannot merge function classNames.
                    className="grid size-10 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-recessed hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_0_0_1px_var(--line)]"
                  >
                    <item.icon className="size-[18px]" aria-hidden />
                  </NavLink>
                </Tip>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  )
}
