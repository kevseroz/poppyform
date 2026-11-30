import { Link } from 'react-router'
import { AppHeader } from '@/components/AppHeader'

export function NotFound() {
  return (
    <div className="min-h-dvh">
      <AppHeader />
      <main className="mx-auto max-w-xl px-4 pt-20 text-center sm:px-6">
        <h1 className="font-display text-4xl font-bold">Page not found</h1>
        <p className="mt-2 text-text-muted">The link may be old or mistyped.</p>
        <Link
          to="/forms"
          className="mt-6 inline-block rounded-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Go to your forms
        </Link>
      </main>
    </div>
  )
}
