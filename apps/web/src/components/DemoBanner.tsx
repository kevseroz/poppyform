import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useLogout, useMe } from '@/features/auth/queries'

/** Shown while using a "Try the demo" account: it is temporary, and how to keep your work. */
export function DemoBanner() {
  const me = useMe()
  const logout = useLogout()
  const navigate = useNavigate()
  const [now] = useState(() => Date.now())
  const expires = me.data?.demoExpiresAt
  if (!expires) return null

  const hours = Math.max(1, Math.round((new Date(expires).getTime() - now) / 3_600_000))
  return (
    <div className="bg-warning-soft px-4 py-2.5 text-center text-sm text-pretty">
      <span className="font-semibold">You’re in a demo account.</span> It and its forms are deleted
      in about {hours} hour{hours === 1 ? '' : 's'}.{' '}
      <button
        type="button"
        disabled={logout.isPending}
        onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/signup') })}
        className="rounded-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
      >
        Sign up to keep your own forms
      </button>
    </div>
  )
}
