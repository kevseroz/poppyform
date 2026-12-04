import { lazy, Suspense, useEffect, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { AppHeader } from '@/components/AppHeader'
import { SiteFooter } from '@/components/SiteFooter'
import { useMe } from '@/features/auth/queries'
import { DemoButton } from '@/features/auth/DemoButton'
import { ResultsShowcase } from '@/features/landing/ResultsShowcase'
import { TemplatesShowcase } from '@/features/landing/TemplatesShowcase'
import { useReveal } from '@/lib/useReveal'

// The preview brings the form components and themes; keep them out of the first download.
const HeroPreview = lazy(() => import('@/features/landing/HeroPreview'))

const linkButton =
  'inline-flex h-11 items-center justify-center rounded-full px-5 font-semibold whitespace-nowrap transition-[background-color,scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const primaryLink = `${linkButton} bg-accent text-accent-fg hover:bg-accent-hover`
const secondaryLink = `${linkButton} bg-surface text-text shadow-[0_0_0_1px_var(--border)] hover:bg-surface-muted`

const features = ['oneAtATime', 'logic', 'look', 'answers'] as const
const steps = ['build', 'share', 'read'] as const

export function Home() {
  const { t } = useTranslation()
  const me = useMe()
  const loggedIn = !!me.data
  const page = useReveal<HTMLElement>()
  const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

  // The free API host sleeps when idle. Knock now, so it's awake by the time someone clicks.
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL ?? '/api'}/health`).catch(() => {})
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main
        ref={page}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-24 px-4 pt-8 pb-24 sm:px-6 lg:pt-16"
      >
        <section className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
          <div className="flex flex-col items-start gap-5">
            <h1
              style={delay(0)}
              className="rise-in max-w-xl font-display text-5xl leading-[1.05] font-bold tracking-[-0.02em] text-balance sm:text-6xl"
            >
              {t('home.title')}
            </h1>
            <p style={delay(90)} className="rise-in max-w-md text-lg text-pretty text-text-muted">
              {t('home.lead')}
            </p>
            <div style={delay(180)} className="rise-in mt-2 flex flex-wrap items-start gap-3">
              {loggedIn ? (
                <Link to="/forms" className={primaryLink}>
                  {t('common.goToForms')}
                </Link>
              ) : (
                <>
                  <DemoButton />
                  <Link to="/signup" className={secondaryLink}>
                    {t('home.start')}
                  </Link>
                </>
              )}
            </div>
            {!loggedIn && (
              <p style={delay(260)} className="rise-in text-sm text-text-muted">
                {t('home.demoNote')}
              </p>
            )}
          </div>
          <div style={delay(200)} className="rise-in">
            <Suspense fallback={<div className="h-[29rem] rounded-3xl bg-surface-muted" />}>
              <HeroPreview />
            </Suspense>
          </div>
        </section>

        <section aria-labelledby="features" className="flex flex-col gap-8">
          <h2
            id="features"
            data-reveal
            className="font-display text-3xl font-semibold text-balance"
          >
            {t('home.featuresTitle')}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <li
                key={f}
                data-reveal
                style={delay(i * 90)}
                className="rounded-3xl bg-surface p-6 shadow-card"
              >
                <h3 className="font-display text-lg font-semibold">
                  {t(`home.features.${f}.title`)}
                </h3>
                <p className="mt-2 text-pretty text-text-muted">{t(`home.features.${f}.body`)}</p>
              </li>
            ))}
          </ul>
        </section>

        <TemplatesShowcase loggedIn={loggedIn} />

        <ResultsShowcase />

        <section aria-labelledby="how" className="flex flex-col gap-8">
          <h2 id="how" data-reveal className="font-display text-3xl font-semibold text-balance">
            {t('home.howTitle')}
          </h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s} data-reveal style={delay(i * 120)} className="flex gap-4">
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/12 font-display text-lg font-semibold text-accent"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold">
                    {t(`home.steps.${s}.title`)}
                  </h3>
                  <p className="mt-1 text-pretty text-text-muted">{t(`home.steps.${s}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {!loggedIn && (
          <section
            data-reveal
            className="flex flex-col items-center gap-5 rounded-3xl bg-surface px-6 py-14 text-center shadow-card"
          >
            <h2 className="max-w-lg font-display text-3xl font-semibold text-balance">
              {t('home.ctaTitle')}
            </h2>
            <p className="max-w-md text-pretty text-text-muted">{t('home.ctaBody')}</p>
            <DemoButton className="items-center text-center" />
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
