import { NavLink } from 'react-router'
import { navItems } from '@/components/navigation/navItems'
import { cn } from '@/lib/cn'

/** Bottom tab bar for phones, sized for thumbs and safe areas. */
export function MobileNav() {
  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas md:hidden">
      <ul className="grid grid-cols-4">
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cn('flex h-15 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors', isActive ? 'text-ink' : 'text-ink-faint')
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', isActive && 'bg-recessed-strong')}>
                    <item.icon className="size-[18px]" aria-hidden />
                  </span>
                  {item.shortLabel}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
