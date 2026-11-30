import { Link, useNavigate } from 'react-router'
import { useLogout, useMe } from '@/features/auth/queries'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { Menu } from './ui/Menu'

export function AppHeader() {
  const me = useMe()
  const logout = useLogout()
  const navigate = useNavigate()
  const user = me.data

  return (
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
      <Link
        to={user ? '/forms' : '/'}
        aria-label={user ? 'Formbloom, your forms' : 'Formbloom home'}
        className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <Logo />
      </Link>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        {user && (
          <Menu
            bare
            label={`Account: ${user.name}`}
            className="flex h-10 items-center gap-2 pr-3 pl-1"
            items={[
              {
                label: logout.isPending ? 'Logging out…' : 'Log out',
                onSelect: () => logout.mutate(undefined, { onSuccess: () => navigate('/login') }),
              },
            ]}
          >
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-fg"
            >
              {user.name.trim().charAt(0).toLocaleUpperCase()}
            </span>
            <span className="hidden max-w-40 truncate text-sm font-medium sm:block">
              {user.name}
            </span>
          </Menu>
        )}
      </div>
    </header>
  )
}
