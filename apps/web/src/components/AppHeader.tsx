import { Link } from 'react-router'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export function AppHeader() {
  return (
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <Link
        to="/forms"
        aria-label="Formbloom, your forms"
        className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <Logo />
      </Link>
      <ThemeToggle />
    </header>
  )
}
