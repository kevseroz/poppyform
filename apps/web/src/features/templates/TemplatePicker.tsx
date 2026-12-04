import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { isLocale, templatesFor, type FormTemplate } from '@poppyform/shared'
import { CloseIcon } from '@/components/icons'
import { Loader } from '@/components/ui/Loader'
import { useCreateForm } from '@/features/forms/queries'
import { cardClass, monthName, TemplateCard, useTemplateFonts } from './TemplateCard'

/**
 * "New form": start blank or from a template. Picking one creates the form right away and
 * opens it in the builder; the template's content is copied, so it's an ordinary draft.
 */
export default function TemplatePicker({ onClose }: { onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const create = useCreateForm()
  // Which card is being created: a template id, 'blank', or nothing yet.
  const [picked, setPicked] = useState<string | null>(null)
  const [today] = useState(() => new Date())
  const { season, rest } = templatesFor(today, isLocale(i18n.language) ? i18n.language : 'en')
  useTemplateFonts()

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function pick(id: string) {
    setPicked(id)
    create.mutate(id === 'blank' ? {} : { templateId: id }, {
      onSuccess: (form) => navigate(`/forms/${form.id}`),
    })
  }

  const busy = create.isPending || create.isSuccess
  const card = (tpl: FormTemplate, tag?: string) => (
    <li key={tpl.id} className="flex">
      <TemplateCard
        template={tpl}
        tag={tag}
        busy={picked === tpl.id && busy && <Loader size={20} label={t('templates.creating')} />}
        render={(props) => (
          <button
            type="button"
            {...props}
            disabled={busy}
            onClick={() => pick(tpl.id)}
            className={cardClass + ' w-full'}
          >
            {props.children}
          </button>
        )}
      />
    </li>
  )

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Don't let Escape close it halfway through creating a form.
      onCancel={(e) => busy && e.preventDefault()}
      aria-labelledby="picker-title"
      className="m-auto max-h-[min(92dvh,56rem)] w-[min(62rem,calc(100%-1.5rem))] overflow-hidden rounded-3xl border border-border bg-bg p-0 text-text shadow-pop backdrop:bg-[oklch(0.2_0.02_40/0.4)]"
    >
      <div className="flex max-h-[min(92dvh,56rem)] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-border bg-surface px-5 py-4 sm:px-6">
          <div>
            <h2 id="picker-title" className="font-display text-2xl font-semibold">
              {t('templates.pickerTitle')}
            </h2>
            <p className="mt-0.5 text-sm text-pretty text-text-muted">
              {t('templates.pickerBody')}
            </p>
          </div>
          <button
            type="button"
            aria-label={t('common.close')}
            disabled={busy}
            onClick={() => ref.current?.close()}
            className="-me-2 grid size-10 shrink-0 place-items-center rounded-full text-text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
          >
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="flex min-h-0 flex-col gap-8 overflow-y-auto overscroll-contain px-5 pt-5 pb-7 sm:px-6">
          {create.isError && (
            <p
              role="alert"
              className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            >
              {create.error.message}
            </p>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => pick('blank')}
            className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-border bg-surface px-5 py-4 text-start transition-colors duration-150 hover:border-accent/50 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
          >
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/12 text-2xl leading-none text-accent"
            >
              +
            </span>
            <span className="flex-1">
              <span className="block font-display text-lg font-semibold">
                {t('templates.blank')}
              </span>
              <span className="block text-sm text-text-muted">{t('templates.blankBody')}</span>
            </span>
            {picked === 'blank' && busy && <Loader size={22} label={t('templates.creating')} />}
          </button>

          {season.length > 0 && (
            <section aria-labelledby="picker-season" className="flex flex-col gap-3">
              <h3 id="picker-season" className="font-display text-lg font-semibold">
                {t('templates.season')}
                <span className="ms-2 font-sans text-sm font-normal text-text-muted">
                  {t('templates.popularIn', { month: monthName(today, i18n.language) })}
                </span>
              </h3>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {season.map((tpl) => card(tpl, t('templates.seasonal')))}
              </ul>
            </section>
          )}

          <section aria-labelledby="picker-rest" className="flex flex-col gap-3">
            <h3 id="picker-rest" className="font-display text-lg font-semibold">
              {season.length > 0 ? t('templates.more') : t('templates.all')}
            </h3>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((tpl) => card(tpl))}
            </ul>
          </section>
        </div>
      </div>
    </dialog>
  )
}
