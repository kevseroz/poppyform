import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { FORM_TITLE_MAX, type FormSummary } from '@formbloom/shared'
import { AppHeader } from '@/components/AppHeader'
import { Badge } from '@/components/ui/Badge'
import { useForm, useUpdateForm } from '@/features/forms/queries'
import { ApiError } from '@/lib/api'
import { cn } from '@/lib/cn'
import { timeAgo } from '@/lib/time'

const statusBadge = {
  published: { label: 'Published', tone: 'success' },
  draft: { label: 'Draft', tone: 'warning' },
  archived: { label: 'Archived', tone: 'neutral' },
} as const

export function FormPage() {
  const { id = '' } = useParams()
  const form = useForm(id)

  return (
    <div className="min-h-dvh pb-24">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
        <Link
          to="/forms"
          className="rounded-sm text-sm font-medium text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          ← Your forms
        </Link>

        {form.data ? (
          <FormDetails key={form.data.id} form={form.data} />
        ) : form.isPending ? (
          <div aria-label="Loading form" className="mt-6 flex flex-col gap-3">
            <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-surface-muted" />
            <div className="h-5 w-1/3 animate-pulse rounded-full bg-surface-muted" />
          </div>
        ) : (
          <div className="mt-10 rounded-3xl bg-surface-muted px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold">
              {form.error instanceof ApiError && form.error.status === 404
                ? 'This form doesn’t exist'
                : 'This form didn’t load'}
            </p>
            <p className="mt-1.5 text-text-muted">
              {form.error instanceof ApiError && form.error.status === 404
                ? 'It may have been deleted, or the link is wrong.'
                : form.error?.message}
            </p>
          </div>
        )}
      </main>
    </div>
  )
}

function FormDetails({ form }: { form: FormSummary }) {
  const update = useUpdateForm()
  const [title, setTitle] = useState(form.title)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  function save() {
    const next = title.trim()
    if (next === form.title) {
      setTitle(form.title)
      return
    }
    if (!next) {
      setError('Give the form a title.')
      return
    }
    setError(null)
    setSaved(false)
    update.mutate(
      { id: form.id, title: next },
      {
        onSuccess: (updated) => {
          setTitle(updated.title)
          setSaved(true)
        },
        onError: (err) =>
          setError(err instanceof ApiError ? (err.issues?.title?.[0] ?? err.message) : err.message),
      },
    )
  }

  const badge = statusBadge[form.status]

  return (
    <div className="mt-4">
      <label htmlFor="form-title" className="sr-only">
        Form title
      </label>
      <input
        id="form-title"
        value={title}
        maxLength={FORM_TITLE_MAX}
        onChange={(e) => {
          setTitle(e.target.value)
          setSaved(false)
        }}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            setTitle(form.title)
            setError(null)
            // Revert first, then leave the field without saving.
            requestAnimationFrame(() => (e.target as HTMLInputElement).blur())
          }
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby="form-title-status"
        className={cn(
          '-mx-3 w-[calc(100%+1.5rem)] rounded-2xl border border-transparent bg-transparent px-3 py-1.5 font-display text-4xl font-bold tracking-[-0.02em] text-text',
          'hover:border-border focus-visible:border-border focus-visible:bg-surface focus-visible:outline-none',
          'aria-invalid:border-danger',
        )}
      />
      <p id="form-title-status" aria-live="polite" className="mt-1 min-h-5 text-sm">
        {error ? (
          <span className="font-medium text-danger">{error}</span>
        ) : update.isPending ? (
          <span className="text-text-muted">Saving…</span>
        ) : saved ? (
          <span className="text-success">✓ Saved</span>
        ) : (
          <span className="text-text-muted">
            Click the title to rename. Enter saves, Esc cancels.
          </span>
        )}
      </p>

      <dl className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <div className="flex items-center gap-2">
          <dt className="sr-only">Status</dt>
          <dd>
            <Badge tone={badge.tone}>{badge.label}</Badge>
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-text-muted">Public link</dt>
          <dd className="font-medium">/f/{form.slug}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-text-muted">Created</dt>
          <dd>{timeAgo(form.createdAt)}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-text-muted">Edited</dt>
          <dd>{timeAgo(form.updatedAt)}</dd>
        </div>
      </dl>

      <div className="mt-10 rounded-3xl border-2 border-dashed border-border px-6 py-14 text-center">
        <p className="font-display text-xl font-semibold">Questions go here</p>
        <p className="mx-auto mt-1.5 max-w-sm text-pretty text-text-muted">
          The question builder is the next part of Formbloom to be built. The public link goes live
          when the form is published.
        </p>
      </div>
    </div>
  )
}
