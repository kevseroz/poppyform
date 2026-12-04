import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { defaultTheme, type FormStatus, type FormSummary } from '@poppyform/shared'
import { AppHeader } from '@/components/AppHeader'
import { LogoMark } from '@/components/Logo'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Loader } from '@/components/ui/Loader'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { DotsIcon, Menu } from '@/components/ui/Menu'
import {
  useCreateForm,
  useDeleteForm,
  useDuplicateForm,
  useForms,
  useUpdateForm,
} from '@/features/forms/queries'
import { themeStyle } from '@/features/form-view/themeStyle'
import { cn } from '@/lib/cn'
import { timeAgo } from '@/lib/time'

// The templates and their picker download only when someone starts a new form.
const TemplatePicker = lazy(() => import('@/features/templates/TemplatePicker'))

type Filter = 'all' | FormStatus

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Drafts' },
  { id: 'archived', label: 'Archived' },
]

const statusBadge: Record<FormStatus, { label: string; tone: 'success' | 'warning' | 'neutral' }> =
  {
    published: { label: 'Published', tone: 'success' },
    draft: { label: 'Draft', tone: 'warning' },
    archived: { label: 'Archived', tone: 'neutral' },
  }

const ring = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function FormsPage() {
  const forms = useForms()
  const navigate = useNavigate()
  const create = useCreateForm()
  const update = useUpdateForm()
  const duplicate = useDuplicateForm()
  const remove = useDeleteForm()

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [toDelete, setToDelete] = useState<FormSummary | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)

  // /forms?template=<id> (from the landing page) creates that template straight away.
  // The server checks the id; an unknown one comes back as an error message.
  const [params, setParams] = useSearchParams()
  const fromLink = params.get('template')
  const started = useRef(false)
  useEffect(() => {
    if (!fromLink || started.current) return
    started.current = true
    create.mutate(
      { templateId: fromLink },
      {
        onSuccess: (form) => navigate(`/forms/${form.id}`, { replace: true }),
        onError: (err) => {
          setActionError(err.message)
          setParams({}, { replace: true })
        },
      },
    )
  }, [fromLink, create, navigate, setParams])

  const all = useMemo(() => forms.data ?? [], [forms.data])

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, published: 0, draft: 0, archived: 0 }
    for (const f of all) {
      c[f.status]++
      if (f.status !== 'archived') c.all++
    }
    return c
  }, [all])

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase()
    return all.filter(
      (f) =>
        // "All" means everything you're working on; archived forms live in their own tab.
        (filter === 'all' ? f.status !== 'archived' : f.status === filter) &&
        (!q || f.title.toLocaleLowerCase().includes(q)),
    )
  }, [all, query, filter])

  const fail = (err: Error) => setActionError(err.message)

  function createForm() {
    setActionError(null)
    setPicking(true)
  }

  function menuFor(form: FormSummary) {
    const archived = form.status === 'archived'
    return [
      {
        label: 'Duplicate',
        onSelect: () => {
          setActionError(null)
          duplicate.mutate(form.id, { onError: fail })
        },
      },
      {
        label: archived ? 'Restore' : 'Archive',
        onSelect: () => {
          setActionError(null)
          update.mutate({ id: form.id, status: archived ? 'draft' : 'archived' }, { onError: fail })
        },
      },
      {
        label: 'Delete',
        danger: true,
        onSelect: () => {
          remove.reset()
          setToDelete(form)
        },
      },
    ]
  }

  const hasForms = all.length > 0

  if (fromLink && !actionError) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loader size={36} label="Setting up your form" />
      </div>
    )
  }

  return (
    <div className="min-h-dvh pb-24">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-bold tracking-[-0.02em]">Your forms</h1>
            <p className="mt-1.5 min-h-6 text-text-muted">
              {forms.isSuccess &&
                (hasForms
                  ? `${counts.published} live, ${counts.draft} in progress`
                  : 'Nothing here yet.')}
            </p>
          </div>
          {(hasForms || forms.isPending) && (
            <Button onClick={createForm} disabled={forms.isPending}>
              <span aria-hidden className="text-xl leading-none">
                +
              </span>
              New form
            </Button>
          )}
        </div>

        {actionError && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
          >
            {actionError}
            <button
              type="button"
              onClick={() => setActionError(null)}
              className={cn('rounded-full px-2 py-1 underline underline-offset-4', ring)}
            >
              Dismiss
            </button>
          </div>
        )}

        {hasForms && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Show</legend>
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    'flex h-9 items-center gap-1.5 rounded-full px-4 font-medium transition-colors duration-150',
                    ring,
                    filter === f.id
                      ? 'bg-text text-bg'
                      : 'bg-surface-muted text-text-muted hover:text-text',
                  )}
                >
                  {f.label}
                  <span className="text-sm tabular-nums opacity-70">{counts[f.id]}</span>
                </button>
              ))}
            </fieldset>
            <label className="relative flex items-center sm:w-72">
              <span className="sr-only">Search forms</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
                className="pointer-events-none absolute left-4 text-text-muted"
              >
                <circle cx="7" cy="7" r="4.75" />
                <path d="m10.5 10.5 3 3" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your forms"
                className="h-11 w-full rounded-full border border-border bg-surface pr-4 pl-10 text-base text-text placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
              />
            </label>
          </div>
        )}

        {forms.isPending ? (
          <ul aria-label="Loading forms" className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="h-52 animate-pulse rounded-3xl bg-surface-muted" />
            ))}
          </ul>
        ) : forms.isError ? (
          <div className="mt-10 rounded-3xl bg-surface-muted px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold">Your forms didn’t load</p>
            <p className="mt-1.5 text-text-muted">{forms.error.message}</p>
            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => forms.refetch()}
              loading={forms.isFetching}
            >
              Try again
            </Button>
          </div>
        ) : !hasForms ? (
          <div className="mt-10 flex flex-col items-center rounded-3xl border-2 border-dashed border-border bg-surface px-6 py-16 text-center">
            <LogoMark size={36} />
            <p className="mt-4 font-display text-2xl font-semibold">Plant your first form</p>
            <p className="mt-2 max-w-sm text-pretty text-text-muted">
              Start blank or from a template, and share the link when it’s ready.
            </p>
            <Button className="mt-6" onClick={createForm}>
              Create a form
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-8 rounded-3xl bg-surface-muted px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold text-balance">
              {query.trim()
                ? `No forms match “${query.trim()}”`
                : filter === 'archived'
                  ? 'No archived forms'
                  : filter === 'published'
                    ? 'No published forms yet'
                    : 'No drafts'}
            </p>
            {query.trim() && (
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => setQuery('')}>
                Clear search
              </Button>
            )}
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((form) => {
              const busy =
                (update.isPending && update.variables?.id === form.id) ||
                (remove.isPending && remove.variables === form.id)
              return (
                <li
                  key={form.id}
                  aria-busy={busy || undefined}
                  className={cn(
                    'flex flex-col rounded-3xl border border-border bg-surface p-2 transition-[box-shadow,translate,opacity] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-card motion-reduce:hover:translate-y-0',
                    busy && 'opacity-60',
                  )}
                >
                  {/* A tiny picture of the form in its own theme. */}
                  <div
                    aria-hidden
                    style={themeStyle(form.theme ?? defaultTheme())}
                    className="flex h-24 flex-col justify-center gap-2 rounded-2xl px-5 shadow-[inset_0_0_0_1px_oklch(0_0_0/0.06)]"
                  >
                    <span className="h-2 w-3/5 rounded-full bg-(--f-text)/80" />
                    <span className="h-2 w-2/5 rounded-full bg-(--f-muted)/50" />
                    <span className="mt-1 h-5 w-16 rounded-(--f-radius-sm) bg-(--f-accent)" />
                  </div>
                  <div className="flex flex-1 flex-col gap-4 px-3 pt-4 pb-3">
                    <div className="flex items-start gap-2">
                      <Link
                        to={`/forms/${form.id}`}
                        title={form.title}
                        className={cn(
                          'line-clamp-2 flex-1 rounded-sm font-display text-lg leading-snug font-semibold text-balance break-words hover:underline hover:decoration-accent hover:underline-offset-4',
                          ring,
                        )}
                      >
                        {form.title}
                      </Link>
                      <Menu
                        label={`Actions for ${form.title}`}
                        items={menuFor(form)}
                        className="-mt-1 -mr-1 shrink-0"
                      >
                        <DotsIcon />
                      </Menu>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-3">
                      <Badge tone={statusBadge[form.status].tone}>
                        {statusBadge[form.status].label}
                      </Badge>
                      <span className="text-sm text-text-muted">
                        Edited {timeAgo(form.updatedAt)}
                      </span>
                    </div>
                    <p className="flex items-baseline gap-1.5 border-t border-border pt-3">
                      <span className="font-display text-2xl font-semibold tabular-nums">
                        {form.responseCount.toLocaleString('en-US')}
                      </span>
                      <span className="text-sm text-text-muted">
                        {form.responseCount === 1 ? 'response' : 'responses'}
                      </span>
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </main>

      {picking && (
        <Suspense fallback={null}>
          <TemplatePicker onClose={() => setPicking(false)} />
        </Suspense>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete “${toDelete?.title ?? ''}”?`}
        confirmLabel="Delete form"
        pending={remove.isPending}
        error={remove.error?.message}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }}
      >
        This deletes the form and all of its responses for good, and its link stops working. If you
        might need it later, archive it instead.
      </ConfirmDialog>
    </div>
  )
}
