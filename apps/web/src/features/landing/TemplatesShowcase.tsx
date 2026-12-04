import { useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { formTemplates, isLocale, templatesFor } from '@poppyform/shared'
import { cardClass, TemplateCard, useTemplateFonts } from '@/features/templates/TemplateCard'

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

/**
 * A few templates, the season's first. Each card creates that form: straight away when
 * logged in, after sign-up otherwise (the sign-up page returns to the same link).
 */
export function TemplatesShowcase({ loggedIn }: { loggedIn: boolean }) {
  const { t, i18n } = useTranslation()
  const locale = isLocale(i18n.language) ? i18n.language : 'en'
  const [today] = useState(() => new Date())
  const { season, rest } = templatesFor(today, locale)
  const shown = [...season, ...rest].slice(0, 6)
  useTemplateFonts()

  const href = (id: string) => {
    const target = `/forms?template=${id}`
    return loggedIn ? target : `/signup?next=${encodeURIComponent(target)}`
  }

  return (
    <section aria-labelledby="templates" className="flex flex-col gap-8">
      <div data-reveal className="flex flex-col gap-2">
        <h2 id="templates" className="font-display text-3xl font-semibold text-balance">
          {t('home.templates.title')}
        </h2>
        <p className="max-w-xl text-pretty text-text-muted">
          {t('home.templates.body', { count: formTemplates(locale).length })}
          {season.length > 0 && ` ${t('home.templates.seasonFirst')}`}
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((tpl, i) => (
          <li key={tpl.id} data-reveal style={delay((i % 3) * 90)} className="flex">
            <TemplateCard
              template={tpl}
              tag={season.includes(tpl) ? t('templates.seasonal') : undefined}
              render={(props) => (
                <Link to={href(tpl.id)} {...props} className={cardClass + ' w-full'}>
                  {props.children}
                </Link>
              )}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
