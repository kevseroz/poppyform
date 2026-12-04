import type { FormEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LanguageMenu } from '@/components/LanguageMenu'
import { LogoMark } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/Button'

export function AuthLayout({
  title,
  subtitle,
  error,
  submitLabel,
  pending,
  onSubmit,
  footer,
  note,
  children,
}: {
  title: string
  subtitle: string
  error?: string | null
  submitLabel: string
  pending: boolean
  onSubmit: () => void
  footer: ReactNode
  /** Small print under the submit button. */
  note?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation()

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!pending) onSubmit()
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex justify-end gap-1 p-3">
        <LanguageMenu />
        <ThemeToggle />
      </div>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 pb-24">
        <Link
          to="/"
          aria-label={t('common.homeLink')}
          className="w-fit rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <LogoMark size={36} />
        </Link>
        <h1 className="mt-6 font-display text-3xl font-bold tracking-[-0.02em]">{title}</h1>
        <p className="mt-1.5 text-text-muted">{subtitle}</p>

        <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-4">
          {children}
          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            >
              {error}
            </p>
          )}
          <Button type="submit" loading={pending} className="mt-2 w-full">
            {submitLabel}
          </Button>
          {note && <p className="text-center text-xs text-pretty text-text-muted">{note}</p>}
        </form>

        <p className="mt-6 text-center text-sm text-text-muted">{footer}</p>
      </main>
    </div>
  )
}

export const authLink =
  'rounded-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
