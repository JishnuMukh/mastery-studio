import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { useLocation, useNavigationType, useOutlet } from 'react-router'
import { CommandPalette } from '@/components/command/CommandPalette'
import { InkFlight } from '@/features/rewards/components/InkFlight'
import { navItems } from '@/components/navigation/navItems'
import { MobileNav } from './MobileNav'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

export function AppShell() {
  const location = useLocation()
  const outlet = useOutlet()
  const navigation = useNavigationType()
  const page = navItems.find((n) => location.pathname.startsWith(n.to))?.label
  useEffect(() => {
    document.title = page ? `${page} · Mastery Studio B` : 'Mastery Studio B'
  }, [page])
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="fixed top-2 left-2 z-[70] -translate-y-16 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-fg transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col pb-[calc(60px+env(safe-area-inset-bottom))] focus:outline-none md:pb-0">
          {/* A new screen starts at its top; going back leaves the scroll to the browser. */}
          <AnimatePresence mode="wait" initial={false} onExitComplete={() => navigation !== 'POP' && !location.hash && window.scrollTo(0, 0)}>
            <motion.div
              key={location.pathname}
              className="flex min-w-0 flex-1 flex-col"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.25, 1, 0.5, 1] } }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <MobileNav />
      <CommandPalette />
      <InkFlight />
    </div>
  )
}
