import { useEffect, useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { formTemplates, type FormTemplate, intlLocale } from '@poppyform/shared'
import { loadThemeFont, themeStyle } from '@/features/form-view/themeStyle'

export const monthName = (day: Date, locale: string) =>
  new Intl.DateTimeFormat(intlLocale(locale), { month: 'long' }).format(day)

/** Templates show their first screen in their own font, so fetch the ones not bundled. */
export function useTemplateFonts() {
  useEffect(() => {
    for (const t of formTemplates()) loadThemeFont(t.content.theme.font)
  }, [])
}

/** The template's first screen in miniature: its headline and button, in its own theme. */
function Thumb({ template }: { template: FormTemplate }) {
  const { screens, questions, theme } = template.content
  const welcome = screens.welcome.enabled
  return (
    <span
      aria-hidden
      style={themeStyle(theme)}
      className="flex h-32 flex-col justify-center gap-3 rounded-2xl px-5 shadow-[inset_0_0_0_1px_oklch(0_0_0/0.06)]"
    >
      <span className="line-clamp-2 text-[1.05rem] leading-snug font-semibold text-balance text-(--f-text)">
        {welcome ? screens.welcome.title : questions[0]?.title}
      </span>
      <span className="w-fit rounded-(--f-radius-sm) bg-(--f-accent) px-3 py-1 text-xs font-semibold text-(--f-accent-fg)">
        {welcome ? screens.welcome.buttonLabel : 'OK'}
      </span>
    </span>
  )
}

export const cardClass =
  'group flex flex-col rounded-3xl border border-border bg-surface p-2 text-start transition-[box-shadow,translate,opacity] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:hover:translate-y-0 disabled:pointer-events-none disabled:opacity-50'

/**
 * A template as a card. The caller supplies the element (a button in the picker, a link on
 * the landing page) through `render`, so both share one look.
 */
export function TemplateCard({
  template,
  tag,
  busy,
  render,
}: {
  template: FormTemplate
  /** A small label next to the question count, e.g. the month for seasonal templates. */
  tag?: string
  busy?: ReactNode
  render: (props: {
    'aria-labelledby': string
    'aria-describedby': string
    children: ReactNode
  }) => ReactNode
}) {
  const { t } = useTranslation()
  const id = useId()
  const { questions, rules } = template.content
  return render({
    'aria-labelledby': `${id}-title`,
    'aria-describedby': `${id}-desc`,
    children: (
      <>
        <Thumb template={template} />
        <span className="flex flex-1 flex-col gap-1 px-3 pt-3.5 pb-2">
          <span className="flex items-center justify-between gap-2">
            <span id={`${id}-title`} className="font-display text-lg leading-snug font-semibold">
              {template.title}
            </span>
            {busy}
          </span>
          <span id={`${id}-desc`} className="text-sm text-pretty text-text-muted">
            {template.description}
          </span>
          <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-3 text-xs font-medium text-text-muted">
            <span className="rounded-full bg-surface-muted px-2 py-0.5">
              {t('templates.questions', { count: questions.length })}
            </span>
            {rules.length > 0 && (
              <span className="rounded-full bg-surface-muted px-2 py-0.5">
                {t('templates.logic')}
              </span>
            )}
            {tag && (
              <span className="rounded-full bg-accent/12 px-2 py-0.5 text-accent">{tag}</span>
            )}
          </span>
        </span>
      </>
    ),
  })
}
