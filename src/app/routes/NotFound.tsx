import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/shared/EmptyState'

export function NotFound() {
  return (
    <EmptyState
      className="py-24"
      icon={<Compass />}
      title="This page does not exist"
      body="The link may be out of date. Head back to the Practice Arena to keep studying."
      action={
        <Link to="/arena" className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-sm font-medium text-primary-fg hover:bg-primary-hover">
          Open Practice Arena
        </Link>
      }
    />
  )
}
