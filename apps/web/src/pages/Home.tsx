import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { healthSchema } from '@formbloom/shared'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
type State = 'checking' | 'up' | 'down'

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
        <p className="flex gap-4 text-sm text-text-muted">
          <Status name="API" state={apiState} />
          <Status name="Database" state={dbState} />
        </p>
        <Link
          to="/forms"
          className="w-fit rounded-sm text-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Go to your forms →
        </Link>
      </main>
    </div>
  )
}
