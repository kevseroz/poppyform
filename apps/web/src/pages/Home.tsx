import { lazy, Suspense, useEffect, type CSSProperties } from 'react'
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

const features = [
  {
    title: 'One question at a time',
    body: 'A calm screen for each question, with keyboard shortcuts and a progress bar. Easy to finish on a phone.',
  },
  {
    title: 'Logic that skips the rest',
    body: 'Send people to a later question based on their answer, so nobody sees questions that don’t apply to them.',
  },
  {
    title: 'Your look',
    body: 'Start from a theme or pick your own colors, font and corners. You get a warning if text gets hard to read.',
  },
  {
    title: 'Answers at a glance',
    body: 'A chart for every question, NPS worked out for you, searchable responses and a CSV export.',
  },
]

const steps = [
  {
    title: 'Build',
    body: 'Add questions, drag them into order and see a live preview. Everything saves as you type, with undo.',
  },
  {
    title: 'Share',
    body: 'Publish to a link or a QR code. Later edits stay private until you publish again.',
  },
  {
    title: 'Read',
    body: 'Responses arrive in a summary with charts, a searchable list and a spreadsheet download.',
  },
]

export function Home() {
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
              Forms people enjoy filling in.
            </h1>
            <p style={delay(90)} className="rise-in max-w-md text-lg text-pretty text-text-muted">
              Build one-question-at-a-time forms with logic and your own look, share a link, and
              read the answers on clear charts.
            </p>
            <div style={delay(180)} className="rise-in mt-2 flex flex-wrap items-start gap-3">
              {loggedIn ? (
                <Link to="/forms" className={primaryLink}>
                  Go to your forms
                </Link>
              ) : (
                <>
                  <DemoButton />
                  <Link to="/signup" className={secondaryLink}>
                    Start for free
                  </Link>
                </>
              )}
            </div>
            {!loggedIn && (
              <p style={delay(260)} className="rise-in text-sm text-text-muted">
                The demo needs no sign-up. It comes with sample forms and responses and is deleted
                after 24 hours.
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
            Everything a good survey needs
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <li
                key={f.title}
                data-reveal
                style={delay(i * 90)}
                className="rounded-3xl bg-surface p-6 shadow-card"
              >
                <h3 className="font-display text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-pretty text-text-muted">{f.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <TemplatesShowcase loggedIn={loggedIn} />

        <ResultsShowcase />

        <section aria-labelledby="how" className="flex flex-col gap-8">
          <h2 id="how" data-reveal className="font-display text-3xl font-semibold text-balance">
            How it works
          </h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} data-reveal style={delay(i * 120)} className="flex gap-4">
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/12 font-display text-lg font-semibold text-accent"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-pretty text-text-muted">{s.body}</p>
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
              See it with real data in one click
            </h2>
            <p className="max-w-md text-pretty text-text-muted">
              Four sample forms, a few hundred responses, every feature switched on.
            </p>
            <DemoButton className="items-center text-center" />
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
