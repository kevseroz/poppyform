import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { healthSchema } from '@formbloom/shared'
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
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Formbloom</h1>
        <ThemeToggle />
      </div>
      <p className="text-text-muted">Forms people enjoy filling in. Under construction.</p>
      <p className="text-sm">
        API:{' '}
        <span
          className={apiState === 'up' ? 'text-success' : apiState === 'down' ? 'text-danger' : ''}
        >
          {apiState === 'checking'
            ? 'checking…'
            : apiState === 'up'
              ? 'connected'
              : 'not reachable'}
        </span>
      </p>
      <Link to="/design" className="text-sm text-accent underline underline-offset-4">
        Base components →
      </Link>
    </main>
  )
}
