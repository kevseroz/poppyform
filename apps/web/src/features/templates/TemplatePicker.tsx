import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { templatesFor, type FormTemplate } from '@poppyform/shared'
import { CloseIcon } from '@/components/icons'
import { Loader } from '@/components/ui/Loader'
import { useCreateForm } from '@/features/forms/queries'
import { cardClass, monthName, TemplateCard, useTemplateFonts } from './TemplateCard'

/**
 * "New form": start blank or from a template. Picking one creates the form right away and
 * opens it in the builder; the template's content is copied, so it's an ordinary draft.
 */
export default function TemplatePicker({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const create = useCreateForm()
  // Which card is being created: a template id, 'blank', or nothing yet.
  const [picked, setPicked] = useState<string | null>(null)
  const [today] = useState(() => new Date())
  const { season, rest } = templatesFor(today)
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
  const card = (t: FormTemplate, tag?: string) => (
    <li key={t.id} className="flex">
      <TemplateCard
        template={t}
        tag={tag}
        busy={picked === t.id && busy && <Loader size={20} label="Creating form" />}
        render={(props) => (
          <button
            type="button"
            {...props}
            disabled={busy}
            onClick={() => pick(t.id)}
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
              Start a new form
            </h2>
            <p className="mt-0.5 text-sm text-pretty text-text-muted">
              Start blank, or pick a template and make it yours. You can change everything in it.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={() => ref.current?.close()}
            className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full text-text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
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
            className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-border bg-surface px-5 py-4 text-left transition-colors duration-150 hover:border-accent/50 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
          >
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/12 text-2xl leading-none text-accent"
            >
              +
            </span>
            <span className="flex-1">
              <span className="block font-display text-lg font-semibold">Blank form</span>
              <span className="block text-sm text-text-muted">
                Start from scratch with your own questions.
              </span>
            </span>
            {picked === 'blank' && busy && <Loader size={22} label="Creating form" />}
          </button>

          {season.length > 0 && (
            <section aria-labelledby="picker-season" className="flex flex-col gap-3">
              <h3 id="picker-season" className="font-display text-lg font-semibold">
                This season
                <span className="ml-2 font-sans text-sm font-normal text-text-muted">
                  Popular in {monthName(today)}
                </span>
              </h3>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {season.map((t) => card(t, 'Seasonal'))}
              </ul>
            </section>
          )}

          <section aria-labelledby="picker-rest" className="flex flex-col gap-3">
            <h3 id="picker-rest" className="font-display text-lg font-semibold">
              {season.length > 0 ? 'More templates' : 'Templates'}
            </h3>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rest.map((t) => card(t))}</ul>
          </section>
        </div>
      </div>
    </dialog>
  )
}
