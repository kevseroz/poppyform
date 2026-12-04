import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { FORM_TEMPLATES, templatesFor } from '@poppyform/shared'
import { cardClass, TemplateCard, useTemplateFonts } from '@/features/templates/TemplateCard'

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

/**
 * A few templates, the season's first. Each card creates that form: straight away when
 * logged in, after sign-up otherwise (the sign-up page returns to the same link).
 */
export function TemplatesShowcase({ loggedIn }: { loggedIn: boolean }) {
  const [today] = useState(() => new Date())
  const { season, rest } = templatesFor(today)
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
          Start from a template
        </h2>
        <p className="max-w-xl text-pretty text-text-muted">
          {FORM_TEMPLATES.length} ready-made forms with questions, logic and a matching theme. Pick
          one and make it yours.
          {season.length > 0 && ' The ones for this time of year come first.'}
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((t, i) => (
          <li key={t.id} data-reveal style={delay((i % 3) * 90)} className="flex">
            <TemplateCard
              template={t}
              tag={season.includes(t) ? 'Seasonal' : undefined}
              render={(props) => (
                <Link to={href(t.id)} {...props} className={cardClass + ' w-full'}>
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
