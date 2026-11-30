import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { safeNext, useMe } from '@/features/auth/queries'

function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-label="Loading">
      <span className="size-6 animate-spin rounded-full border-2 border-accent border-r-transparent" />
    </div>
  )
}

/** Pages for logged-in users. Logged out: go to /login and come back here afterwards. */
export function RequireAuth() {
  const me = useMe()
  const location = useLocation()
  if (me.isPending) return <FullPageSpinner />
  if (!me.data) {
    const next = location.pathname + location.search
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }
  return <Outlet />
}

/** Log-in and sign-up pages: someone already logged in goes straight on. */
export function GuestOnly() {
  const me = useMe()
  const [params] = useSearchParams()
  if (me.isPending) return <FullPageSpinner />
  if (me.data) return <Navigate to={safeNext(params.get('next'))} replace />
  return <Outlet />
}
