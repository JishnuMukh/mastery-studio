import { createBrowserRouter, redirect } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { NotFound } from './routes/NotFound'
import { RouteError } from './routes/RouteError'

/** Each view is its own chunk; the shell, providers and palette load up front. */
export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    hydrateFallbackElement: null,
    children: [
      // Redirecting before anything renders avoids animating out of an empty page.
      { index: true, loader: () => redirect('/today') },
      { path: 'today', lazy: async () => ({ Component: (await import('@/features/today/TodayView')).TodayView }) },
      { path: 'collection', lazy: async () => ({ Component: (await import('@/features/rewards/CollectionView')).CollectionView }) },
      { path: 'arena', lazy: async () => ({ Component: (await import('@/features/arena/ArenaView')).ArenaView }) },
      { path: 'challenges', lazy: async () => ({ Component: (await import('@/features/challenge-lab/ChallengeLabView')).ChallengeLabView }) },
      { path: 'mastery', lazy: async () => ({ Component: (await import('@/features/mastery/MasteryView')).MasteryView }) },
      { path: 'traps', lazy: async () => ({ Component: (await import('@/features/trap-sheet/TrapSheetView')).TrapSheetView }) },
      { path: '*', element: <NotFound /> },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })
