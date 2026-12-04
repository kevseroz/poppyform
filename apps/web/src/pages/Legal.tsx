import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { DEFAULT_LOCALE, intlLocale, isLocale } from '@poppyform/shared'
import { AppHeader } from '@/components/AppHeader'
import { CONTACT_EMAIL, SiteFooter } from '@/components/SiteFooter'
import { LEGAL, UPDATED, type LegalPageText } from '@/features/legal/text'

const mail = (
  <a
    href={`mailto:${CONTACT_EMAIL}`}
    className="rounded-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
  >
    {/* An address reads left to right, also inside Arabic text. */}
    <bdi>{CONTACT_EMAIL}</bdi>
  </a>
)

/** The text with **bold** made bold and {mail} as the contact link. */
function rich(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\{mail\})/).map((part, i) => {
    if (part === '{mail}') return <span key={i}>{mail}</span>
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    return part
  })
}

function useLegal() {
  const { i18n } = useTranslation()
  const locale = isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE
  const text = LEGAL[locale]
  const date = new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: 'long' }).format(
    new Date(`${UPDATED}T12:00:00Z`),
  )
  return { text, updated: text.updated.replace('{date}', date) }
}

function LegalPage({ page }: { page: 'privacy' | 'terms' }) {
  const { text, updated } = useLegal()
  const { title, intro, sections }: LegalPageText = text[page]
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-prose flex-1 px-4 pt-8 pb-20 sm:px-6 lg:pt-14">
        <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-balance">{title}</h1>
        <p className="mt-2 text-sm text-text-muted">{updated}</p>
        {text.translationNote && (
          <p className="mt-4 rounded-2xl bg-surface-muted px-4 py-3 text-sm text-pretty text-text-muted">
            {text.translationNote}
          </p>
        )}
        <div className="mt-10 flex flex-col gap-10">
          <p className="text-lg text-pretty text-text-muted">{intro}</p>
          {sections.map((s) => (
            <section key={s.title} className="flex flex-col gap-3 text-pretty">
              <h2 className="font-display text-xl font-semibold text-balance">{s.title}</h2>
              {s.text?.map((p, i) => (
                <p key={i}>{rich(p)}</p>
              ))}
              {s.list && (
                <ul className="flex list-disc flex-col gap-2 ps-5 marker:text-text-muted">
                  {s.list.map((item, i) => (
                    <li key={i}>{rich(item)}</li>
                  ))}
                </ul>
              )}
              {s.after && <p>{rich(s.after)}</p>}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export const Privacy = () => <LegalPage page="privacy" />
export const Terms = () => <LegalPage page="terms" />
