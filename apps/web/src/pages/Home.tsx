import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { healthSchema } from '@formbloom/shared'
import { AppHeader } from '@/components/AppHeader'
import { useMe } from '@/features/auth/queries'

type State = 'checking' | 'up' | 'down'

const linkButton =
  'inline-flex h-11 items-center rounded-full px-5 font-semibold transition-[background-color,scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const label: Record<State, string> = {
  checking: 'checking…',
  up: 'connected',
  down: 'not reachable',
}
const tone: Record<State, string> = { checking: '', up: 'text-success', down: 'text-danger' }

function Status({ name, state }: { name: string; state: State }) {
  return (
    <span>
      {name}: <span className={tone[state]}>{label[state]}</span>
    </span>
  )
}

export function Home() {
  const me = useMe()
  const [apiState, setApiState] = useState<State>('checking')
  const [dbState, setDbState] = useState<State>('checking')

  useEffect(() => {
    // Not the api() helper: a 503 here still carries a useful body (API up, database down).
    fetch(`${import.meta.env.VITE_API_URL ?? '/api'}/health`)
      .then((res) => res.json())
      .then((body) => {
        const health = healthSchema.parse(body)
        setApiState('up')
        setDbState(health.database)
      })
      .catch(() => {
        setApiState('down')
        setDbState('down')
      })
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-5 px-4 pb-24 sm:px-6">
        <h1 className="max-w-xl font-display text-5xl font-bold tracking-[-0.02em] text-balance">
          Forms people enjoy filling in.
        </h1>
        <p className="max-w-md text-pretty text-text-muted">
          One question at a time, your colors, and answers you can read at a glance. Under
          construction.
        </p>
        <p className="flex gap-4 text-sm text-text-muted">
          <Status name="API" state={apiState} />
          <Status name="Database" state={dbState} />
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          {me.data ? (
            <Link
              to="/forms"
              className={`${linkButton} bg-accent text-accent-fg hover:bg-accent-hover`}
            >
              Go to your forms
            </Link>
          ) : (
            <>
              <Link
                to="/signup"
                className={`${linkButton} bg-accent text-accent-fg hover:bg-accent-hover`}
              >
                Start for free
              </Link>
              <Link
                to="/login"
                className={`${linkButton} bg-surface text-text shadow-[0_0_0_1px_var(--border)] hover:bg-surface-muted`}
              >
                Log in
              </Link>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
