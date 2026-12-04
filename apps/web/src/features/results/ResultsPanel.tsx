import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import {
  RANGES,
  type FormDetail,
  type QuestionSummary,
  type Range,
  type ResponseRow,
  type ResultColumn,
  intlLocale,
} from '@poppyform/shared'
import { Button } from '@/components/ui/Button'
import { publicUrl } from '@/features/builder/SharePanel'
import { useNumber } from '@/i18n'
import { cn } from '@/lib/cn'
import { timeAgo } from '@/lib/time'
import { Dropdown } from '@/components/ui/Select'
import { ChoiceChart, NpsChart, StarChart, StatCard } from './charts'
import {
  csvUrl,
  PAGE_SIZE,
  useDeleteResponse,
  useResponsesPage,
  useResultsSummary,
} from './queries'

function duration(t: TFunction, seconds: number | null) {
  if (seconds === null) return '–'
  const s = Math.round(seconds)
  if (s < 60) return t('results.seconds', { s })
  const m = Math.floor(s / 60)
  return m < 60
    ? t('results.minutes', { m, s: s % 60 })
    : t('results.hours', { h: Math.floor(m / 60), m: m % 60 })
}

export default function ResultsPanel({ form }: { form: FormDetail }) {
  const { t, i18n } = useTranslation()
  const [view, setView] = useState<'summary' | 'table'>('summary')
  const [range, setRange] = useState<Range>('all')

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <fieldset className="flex rounded-full bg-surface-muted p-1 text-sm font-medium">
          <legend className="sr-only">{t('results.view')}</legend>
          {(
            [
              ['summary', t('results.summary')],
              ['table', t('results.allResponses')],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                'h-9 rounded-full px-4 focus-visible:outline-2 focus-visible:outline-ring',
                view === id
                  ? 'bg-surface shadow-[0_0_0_1px_var(--border)]'
                  : 'text-text-muted hover:text-text',
              )}
            >
              {label}
            </button>
          ))}
        </fieldset>
        <div className="flex items-center gap-2">
          <Dropdown
            aria-label={t('results.timeRange')}
            variant="pill"
            value={range}
            onChange={(value) => setRange(value as Range)}
            options={RANGES.map((r) => ({ value: r, label: t(`results.ranges.${r}`) }))}
          />
          <a
            href={csvUrl(form.id, range, i18n.language)}
            download
            className="inline-flex h-9 items-center rounded-full bg-surface px-4 text-sm font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {t('results.downloadCsv')}
          </a>
        </div>
      </div>

      {view === 'summary' ? (
        <SummaryView form={form} range={range} />
      ) : (
        <ResponsesTable form={form} range={range} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------------------

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface-muted p-4">
      <p className="text-sm text-text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  )
}

function Card({ q, children }: { q: QuestionSummary; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <section className="flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-text-muted uppercase">
            {t(`questionTypes.${q.type}.label`)}
            {q.removed && ` · ${t('results.removed')}`}
          </p>
          <h3 className="mt-1 font-display text-lg leading-snug font-semibold text-balance break-words">
            <bdi>{q.title || t('builder.list.untitled')}</bdi>
          </h3>
        </div>
        <span className="shrink-0 text-sm text-text-muted tabular-nums">
          {t('results.answers', { count: q.answered })}
        </span>
      </header>
      {children}
    </section>
  )
}

function Latest({ q }: { q: QuestionSummary }) {
  const { t } = useTranslation()
  if (!q.latest?.length) return null
  return (
    <div>
      {q.type !== 'short_text' && q.type !== 'long_text' && q.type !== 'email' && (
        <p className="mb-2 text-sm font-medium">{t('results.latestOther')}</p>
      )}
      <ul className="flex flex-col divide-y divide-border">
        {q.latest.map((l, i) => (
          <li key={i} className="flex flex-col gap-0.5 py-2.5 first:pt-0">
            <p dir="auto" className="max-w-prose text-pretty break-words whitespace-pre-line">
              {l.text}
            </p>
            <p className="text-sm text-text-muted">{timeAgo(l.at)}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function QuestionResult({ q }: { q: QuestionSummary }) {
  const { t } = useTranslation()
  const fmt = useNumber()
  if (q.answered === 0) {
    return (
      <Card q={q}>
        <p className="text-sm text-text-muted">{t('results.noAnswers')}</p>
      </Card>
    )
  }
  switch (q.type) {
    case 'single_choice':
    case 'multiple_choice':
    case 'dropdown':
    case 'yes_no':
      return (
        <Card q={q}>
          <ChoiceChart q={q} />
          <Latest q={q} />
        </Card>
      )
    case 'rating':
      return <Card q={q}>{q.scale === 'nps' ? <NpsChart q={q} /> : <StarChart q={q} />}</Card>
    case 'number':
      return (
        <Card q={q}>
          {q.numbers && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t('results.average')} value={fmt(q.numbers.average)} />
              <Stat label={t('results.median')} value={fmt(q.numbers.median)} />
              <Stat label={t('results.lowest')} value={fmt(q.numbers.min)} />
              <Stat label={t('results.highest')} value={fmt(q.numbers.max)} />
            </div>
          )}
        </Card>
      )
    case 'date':
      return (
        <Card q={q}>
          <p className="text-sm font-medium">{t('results.mostPicked')}</p>
          <ChoiceChart q={q} />
        </Card>
      )
    case 'short_text':
    case 'long_text':
    case 'email':
      return (
        <Card q={q}>
          <Latest q={q} />
          {q.answered > (q.latest?.length ?? 0) && (
            <p className="text-sm text-text-muted">
              {t('results.showingLatest', { shown: q.latest?.length ?? 0, total: q.answered })}
            </p>
          )}
        </Card>
      )
  }
}

function NoResponses({ form }: { form: FormDetail }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const live = form.status === 'published'
  return (
    <div className="rounded-3xl border-2 border-dashed border-border px-6 py-14 text-center">
      <p className="font-display text-2xl font-semibold">{t('results.noResponses')}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-pretty text-text-muted">
        {live ? t('results.noResponsesLive') : t('results.noResponsesDraft')}
      </p>
      {live && (
        <Button
          variant="secondary"
          className="mt-5"
          onClick={async () => {
            await navigator.clipboard.writeText(publicUrl(form.slug)).catch(() => {})
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1500)
          }}
        >
          {copied ? t('results.linkCopied') : t('results.copyLink')}
        </Button>
      )}
    </div>
  )
}

function SummaryView({ form, range }: { form: FormDetail; range: Range }) {
  const { t, i18n } = useTranslation()
  const summary = useResultsSummary(form.id, range)

  if (summary.isPending) {
    return (
      <div aria-label={t('results.loading')} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface-muted" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-3xl bg-surface-muted" />
      </div>
    )
  }
  if (summary.isError) {
    return (
      <div className="rounded-3xl bg-surface-muted px-6 py-12 text-center">
        <p className="font-display text-xl font-semibold">{t('results.loadFailed')}</p>
        <p className="mt-1.5 text-text-muted">{summary.error.message}</p>
        <Button variant="secondary" className="mt-4" onClick={() => summary.refetch()}>
          {t('common.tryAgain')}
        </Button>
      </div>
    )
  }

  const { totals, questions } = summary.data
  if (totals.completed === 0 && range === 'all') return <NoResponses form={form} />

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          icon="responses"
          color="var(--series-1)"
          label={t('results.responses')}
          value={totals.completed.toLocaleString(intlLocale(i18n.language))}
        />
        <StatCard
          icon="rate"
          color="var(--series-3)"
          label={t('results.completion')}
          value={
            totals.completionRate === null
              ? '–'
              : t('results.percent', { value: Math.round(totals.completionRate * 100) })
          }
          hint={t('results.ofStarted', { completed: totals.completed, started: totals.started })}
        />
        <StatCard
          icon="time"
          color="var(--series-7)"
          label={t('results.typicalTime')}
          value={duration(t, totals.medianSeconds)}
          hint={t('results.medianHint')}
        />
        <StatCard
          icon="latest"
          color="var(--series-2)"
          label={t('results.latest')}
          value={totals.lastCompletedAt ? timeAgo(totals.lastCompletedAt) : '–'}
        />
      </div>
      {totals.completed > 0 && totals.completed < 5 && (
        <p className="text-sm text-text-muted">{t('results.fewAnswers')}</p>
      )}
      {totals.completed === 0 ? (
        <p className="rounded-3xl bg-surface-muted px-6 py-10 text-center text-text-muted">
          {t('results.noneInRange')}
        </p>
      ) : (
        questions.map((q) => <QuestionResult key={q.id} q={q} />)
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------------------
// All responses
// ---------------------------------------------------------------------------------------

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return debounced
}

/**
 * The table's scrolling frame. When columns run past the right edge, a soft fade there
 * shows there's more to scroll to, instead of text that looks cut off.
 */
function TableFrame({ dim, children }: { dim: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
    check()
    el.addEventListener('scroll', check, { passive: true })
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => {
      el.removeEventListener('scroll', check)
      observer.disconnect()
    }
  }, [])
  return (
    <div className={cn('relative', dim && 'opacity-60')}>
      <div
        ref={ref}
        className="overflow-x-auto rounded-3xl border border-border bg-surface shadow-card"
      >
        {children}
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-px end-px w-16 rounded-e-3xl bg-linear-to-l rtl:bg-linear-to-r from-surface to-transparent transition-opacity duration-200',
          more ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  )
}

/** One answer in the table: choices from a multiple-choice question as small tags. */
function Cell({ column, value }: { column: ResultColumn; value: string | undefined }) {
  if (!value) return <span className="text-text-muted">–</span>
  if (column.type === 'multiple_choice') {
    const picks = value.split('; ')
    return (
      <span className="flex flex-wrap gap-1" title={value}>
        {picks.slice(0, 3).map((p, i) => (
          <span
            key={i}
            className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-text"
          >
            {p}
          </span>
        ))}
        {picks.length > 3 && (
          <span className="rounded-full px-1.5 py-0.5 text-xs text-text-muted">
            +{picks.length - 3}
          </span>
        )}
      </span>
    )
  }
  return (
    <span dir="auto" className="line-clamp-3 break-words text-pretty" title={value}>
      {value}
    </span>
  )
}

function ResponsesTable({ form, range }: { form: FormDetail; range: Range }) {
  const { t, i18n } = useTranslation()
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim(), 300)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<ResponseRow | null>(null)
  // Back to page 1 whenever what's being searched or filtered changes.
  const [filterKey, setFilterKey] = useState(`${range}|${q}`)
  if (filterKey !== `${range}|${q}`) {
    setFilterKey(`${range}|${q}`)
    setPage(1)
  }
  const data = useResponsesPage(form.id, { range, page, q })

  const columns = data.data?.columns ?? []
  const items = data.data?.items ?? []
  const total = data.data?.total ?? 0
  const first = total ? (page - 1) * PAGE_SIZE + 1 : 0
  const last = Math.min(page * PAGE_SIZE, total)

  return (
    <div className="flex flex-col gap-4">
      <label className="relative flex items-center sm:w-80">
        <span className="sr-only">{t('results.searchLabel')}</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
          className="pointer-events-none absolute start-4 text-text-muted"
        >
          <circle cx="7" cy="7" r="4.75" />
          <path d="m10.5 10.5 3 3" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('results.searchPlaceholder')}
          className="h-11 w-full rounded-full border border-border bg-surface pe-4 ps-10 text-base text-text placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
        />
      </label>

      {data.isError ? (
        <p className="rounded-3xl bg-surface-muted px-6 py-10 text-center text-text-muted">
          {data.error.message}
        </p>
      ) : data.isPending ? (
        <div
          aria-label={t('results.loadingResponses')}
          className="h-72 animate-pulse rounded-3xl bg-surface-muted"
        />
      ) : total === 0 ? (
        <p className="rounded-3xl bg-surface-muted px-6 py-10 text-center text-text-muted">
          {q ? t('results.noMatch', { query: q }) : t('results.noneInRange')}
        </p>
      ) : (
        <>
          <TableFrame dim={data.isPlaceholderData}>
            <table className="w-full border-separate border-spacing-0 text-start text-sm">
              <thead>
                <tr className="text-xs font-semibold tracking-wide text-text-muted">
                  <th
                    scope="col"
                    className="sticky start-0 z-10 border-b border-border bg-surface-muted px-5 py-3.5 whitespace-nowrap uppercase shadow-[1px_0_0_var(--border)] rtl:shadow-[-1px_0_0_var(--border)]"
                  >
                    {t('results.submitted')}
                  </th>
                  {columns.map((c) => (
                    <th
                      key={c.id}
                      scope="col"
                      className={cn(
                        'max-w-72 border-b border-border bg-surface-muted px-5 py-3.5 align-bottom',
                        // Room for a few tags side by side.
                        c.type === 'multiple_choice' ? 'min-w-64' : 'min-w-44',
                      )}
                    >
                      <span className="line-clamp-2 text-pretty" title={c.title}>
                        <bdi>{c.title || t('builder.list.untitled')}</bdi>
                        {c.removed && (
                          <span className="font-normal"> {t('results.removedColumn')}</span>
                        )}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr
                    key={row.id}
                    // The whole row opens the response; the date button is the keyboard way in.
                    onClick={() => setOpen(row)}
                    className="group cursor-pointer"
                  >
                    <th
                      scope="row"
                      className="sticky start-0 z-10 border-b border-border bg-surface px-5 py-4 text-start align-top font-normal whitespace-nowrap shadow-[1px_0_0_var(--border)] rtl:shadow-[-1px_0_0_var(--border)] transition-colors duration-150 group-last:border-b-0 group-hover:bg-surface-muted"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setOpen(row)
                        }}
                        className="rounded-sm text-start font-medium text-accent underline-offset-4 group-hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {new Date(row.completedAt).toLocaleString(intlLocale(i18n.language), {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </button>
                    </th>
                    {columns.map((c) => (
                      <td
                        key={c.id}
                        className="max-w-72 border-b border-border px-5 py-4 align-top transition-colors duration-150 group-last:border-b-0 group-hover:bg-surface-muted"
                      >
                        <Cell column={c} value={row.answers[c.id]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableFrame>
          <div className="flex items-center justify-between gap-3 text-sm">
            <p className="text-text-muted tabular-nums">
              {t('results.pageOf', { first, last, total })}
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                {t('results.previous')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={last >= total}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('results.next')}
              </Button>
            </div>
          </div>
        </>
      )}

      <ResponseDialog form={form} row={open} columns={columns} onClose={() => setOpen(null)} />
    </div>
  )
}

function ResponseDialog({
  form,
  row,
  columns,
  onClose,
}: {
  form: FormDetail
  row: ResponseRow | null
  columns: ResultColumn[]
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const remove = useDeleteResponse(form.id)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (row && !dialog.open) {
      setConfirming(false)
      remove.reset()
      dialog.showModal()
    } else if (!row && dialog.open) dialog.close()
  }, [row, remove])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="response-title"
      className="m-auto max-h-[85dvh] w-[min(36rem,calc(100%-2rem))] overflow-y-auto rounded-3xl border border-border bg-surface p-6 text-text shadow-pop backdrop:bg-[oklch(0.2_0.02_40/0.4)]"
    >
      {row && (
        <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="response-title" className="font-display text-xl font-semibold">
                {t('results.response')}
              </h2>
              <p className="mt-0.5 text-sm text-text-muted">
                {t('results.meta', {
                  date: new Date(row.completedAt).toLocaleString(intlLocale(i18n.language), {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }),
                  version: row.versionNumber,
                  device: t(`results.devices.${row.device}`, row.device),
                  duration: duration(
                    t,
                    (Date.parse(row.completedAt) - Date.parse(row.startedAt)) / 1000,
                  ),
                })}
              </p>
            </div>
            <button
              type="button"
              aria-label={t('common.close')}
              onClick={onClose}
              className="grid size-9 shrink-0 place-items-center rounded-full text-xl text-text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-ring"
            >
              ×
            </button>
          </div>
          <dl className="mt-5 flex flex-col gap-4">
            {columns
              .filter((c) => row.answers[c.id] !== undefined)
              .map((c) => (
                <div key={c.id}>
                  <dt className="text-sm text-text-muted">
                    <bdi>{c.title || t('builder.list.untitled')}</bdi>
                  </dt>
                  <dd dir="auto" className="mt-0.5 break-words whitespace-pre-line">
                    {row.answers[c.id]}
                  </dd>
                </div>
              ))}
          </dl>
          <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
            {remove.error && <p className="me-auto text-sm text-danger">{remove.error.message}</p>}
            {confirming ? (
              <>
                <span className="me-auto text-sm">{t('results.deleteConfirm')}</span>
                <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                  {t('results.keep')}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  loading={remove.isPending}
                  onClick={() => remove.mutate(row.id, { onSuccess: onClose })}
                >
                  {t('results.delete')}
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
                {t('results.deleteStart')}
              </Button>
            )}
          </div>
        </>
      )}
    </dialog>
  )
}
