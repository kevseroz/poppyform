import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { healthSchema } from '@formbloom/shared'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { api } from '@/lib/api'

type ApiState = 'checking' | 'up' | 'down'

export function Home() {
  const [apiState, setApiState] = useState<ApiState>('checking')

  useEffect(() => {
    api('/health')
      .then((body) => setApiState(healthSchema.safeParse(body).success ? 'up' : 'down'))
      .catch(() => setApiState('down'))
  }, [])

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 flex-col justify-center gap-5 pb-24">
        <h1 className="max-w-xl font-display text-5xl font-bold tracking-[-0.02em] text-balance">
          Forms people enjoy filling in.
        </h1>
        <p className="max-w-md text-pretty text-text-muted">
          One question at a time, your colors, and answers you can read at a glance. Under
          construction.
        </p>
        <p className="text-sm text-text-muted">
          API:{' '}
          <span
            className={
              apiState === 'up' ? 'text-success' : apiState === 'down' ? 'text-danger' : ''
            }
          >
            {apiState === 'checking'
              ? 'checking…'
              : apiState === 'up'
                ? 'connected'
                : 'not reachable'}
          </span>
        </p>
        <Link
          to="/design"
          className="w-fit rounded-sm text-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Base components →
        </Link>
      </main>
    </div>
  )
}
