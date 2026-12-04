import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { DeleteAccountDialog } from '@/features/auth/DeleteAccountDialog'
import { useLogout, useMe } from '@/features/auth/queries'
import { DemoBanner } from './DemoBanner'
import { LanguageMenu } from './LanguageMenu'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { Menu } from './ui/Menu'

const navLink =
  'hidden h-10 items-center rounded-full px-3 text-sm font-medium text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-ring min-[420px]:inline-flex'

export function AppHeader() {
  const { t } = useTranslation()
  const me = useMe()
  const logout = useLogout()
  const navigate = useNavigate()
  const user = me.data
  const [deleting, setDeleting] = useState(false)

  return (
    <>
      <DemoBanner />
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to={user ? '/forms' : '/'}
          aria-label={user ? t('header.formsLink') : t('common.homeLink')}
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          {me.isSuccess && !user && (
            <Link to="/login" className={navLink}>
              {t('header.logIn')}
            </Link>
          )}
          <LanguageMenu />
          <ThemeToggle />
          {user && (
            <Menu
              bare
              label={t('header.account', { name: user.name })}
              className="flex h-10 items-center gap-2 pe-3 ps-1"
              items={[
                {
                  label: logout.isPending ? t('header.loggingOut') : t('header.logOut'),
                  onSelect: () => logout.mutate(undefined, { onSuccess: () => navigate('/login') }),
                },
                // A demo deletes itself after 24 hours; it has nothing worth deleting by hand.
                ...(user.demoExpiresAt
                  ? []
                  : [
                      {
                        label: t('header.deleteAccount'),
                        danger: true,
                        onSelect: () => setDeleting(true),
                      },
                    ]),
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
      {user && !user.demoExpiresAt && (
        <DeleteAccountDialog open={deleting} onClose={() => setDeleting(false)} />
      )}
    </>
  )
}
