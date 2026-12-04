import { intlLocale } from '@poppyform/shared'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { QuestionSummary } from '@poppyform/shared'
import { cn } from '@/lib/cn'

/*
 * Charts are plain HTML and CSS: crisp at any size, readable without hovering (every bar
 * carries its own label) and light to load. Colour rules (dataviz):
 * - Each answer option keeps one colour from the validated 8-slot palette, chosen by its
 *   place in the form, not its rank, so sorting never repaints it. Slots past 8 and
 *   "Other" are neutral.
 * - Ordered values (1–5 stars) use one hue from light to dark.
 * - NPS groups are red / grey / blue: two opposite poles and a neutral middle.
 * Text always uses text colours; a coloured mark next to it carries the identity.
 */

const percent = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)
const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

export const seriesColor = (i: number) => (i < 8 ? `var(--series-${i + 1})` : 'var(--series-other)')

type Segment = { key: string; label: string; count: number; color: string }

/** A part-of-the-whole strip: one rounded bar split into coloured segments. */
export function ShareStrip({ segments, total }: { segments: Segment[]; total: number }) {
  const { t } = useTranslation()
  const shown = segments.filter((s) => s.count > 0)
  return (
    <div
      aria-hidden
      className="grow-x flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-surface-muted"
    >
      {shown.map((s) => (
        <span
          key={s.key}
          title={`${s.label}: ${t('results.percent', { value: percent(s.count, total) })}`}
          className="h-full first:rounded-s-full last:rounded-e-full"
          style={{ width: `${(s.count / total) * 100}%`, background: s.color }}
        />
      ))}
    </div>
  )
}

/** One labelled bar: name and numbers above, a track with the coloured share below. */
function BarRow({
  label,
  count,
  total,
  color,
  index,
}: {
  label: string
  count: number
  total: number
  color: string
  index: number
}) {
  const { t } = useTranslation()
  const share = percent(count, total)
  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: color }}
          />
          <span className="truncate" title={label}>
            {label}
          </span>
        </span>
        <span className="shrink-0 tabular-nums">
          <span className="font-semibold">{t('results.percent', { value: share })}</span>
          <span className="text-text-muted"> · {count}</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
        <div
          className="grow-x h-full rounded-full"
          style={{
            width: `${Math.max(share, count ? 1.5 : 0)}%`,
            background: color,
            ...delay(index * 60),
          }}
        />
      </div>
    </li>
  )
}

/** Choice questions: a share strip (when answers add up to 100%) and one bar per option. */
export function ChoiceChart({ q }: { q: QuestionSummary }) {
  const { t } = useTranslation()
  const choices = q.choices ?? []
  const singleColour = q.type === 'date'
  // Colour by place in the form; "Other" (and dates) get their own fixed colours.
  const coloured = choices.map((c, i) => ({
    key: c.id,
    label: c.label || t('results.chart.untitledOption'),
    count: c.count,
    color: singleColour
      ? 'var(--series-1)'
      : c.id === '__other'
        ? 'var(--series-other)'
        : seriesColor(i),
  }))
  const keepOrder = q.type === 'yes_no' || q.type === 'date'
  const rows = keepOrder
    ? coloured
    : [
        ...coloured.filter((c) => c.key !== '__other').sort((a, b) => b.count - a.count),
        ...coloured.filter((c) => c.key === '__other'),
      ]
  const partOfWhole = q.type === 'single_choice' || q.type === 'dropdown' || q.type === 'yes_no'

  if (q.type === 'yes_no') {
    return (
      <figure
        aria-label={t('results.chart.yesNo', { title: q.title })}
        className="flex flex-col gap-4"
      >
        <div className="grid grid-cols-2 gap-3">
          {coloured.map((c) => (
            <div key={c.key} className="rounded-2xl bg-surface-muted px-4 py-3">
              <p className="flex items-center gap-2 text-sm text-text-muted">
                <span
                  aria-hidden
                  className="size-2.5 rounded-full"
                  style={{ background: c.color }}
                />
                {c.label}
              </p>
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums">
                {t('results.percent', { value: percent(c.count, q.answered) })}
              </p>
              <p className="text-xs text-text-muted tabular-nums">
                {t('results.answers', { count: c.count })}
              </p>
            </div>
          ))}
        </div>
        <ShareStrip segments={coloured} total={q.answered} />
      </figure>
    )
  }

  return (
    <figure
      aria-label={t('results.chart.perOption', { title: q.title })}
      className="flex flex-col gap-5"
    >
      {partOfWhole && rows.length > 1 && <ShareStrip segments={coloured} total={q.answered} />}
      <ul className="flex flex-col gap-3.5">
        {rows.map((r, i) => (
          <BarRow
            key={r.key}
            label={r.label}
            count={r.count}
            total={q.answered}
            color={r.color}
            index={i}
          />
        ))}
      </ul>
      {q.type === 'multiple_choice' && (
        <figcaption className="text-sm text-text-muted">{t('results.chart.multiNote')}</figcaption>
      )}
    </figure>
  )
}

const npsGroup = (v: number) => (v >= 9 ? 'promoter' : v >= 7 ? 'passive' : 'detractor')

/** NPS: the score, the three groups as one strip, and a column per score from 0 to 10. */
export function NpsChart({ q }: { q: QuestionSummary }) {
  const { t } = useTranslation()
  const nps = q.nps
  const dist = q.distribution ?? []
  const max = Math.max(1, ...dist.map((d) => d.count))
  const groups = nps
    ? ([
        ['detractor', t('results.chart.detractors'), '0–6', nps.detractors],
        ['passive', t('results.chart.passives'), '7–8', nps.passives],
        ['promoter', t('results.chart.promoters'), '9–10', nps.promoters],
      ] as const)
    : []

  return (
    <figure aria-label={t('results.chart.nps', { title: q.title })} className="flex flex-col gap-6">
      {nps && (
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <div>
            <p className="font-display text-5xl leading-none font-bold tabular-nums">
              {/* A signed number reads left to right, even in Arabic. */}
              <span dir="ltr">{nps.score > 0 ? `+${nps.score}` : nps.score}</span>
            </p>
            <p className="mt-1.5 text-sm text-text-muted">{t('results.chart.npsRange')}</p>
          </div>
          <div className="flex min-w-[14rem] flex-1 flex-col gap-2">
            <ShareStrip
              segments={groups.map(([key, label, , n]) => ({
                key,
                label,
                count: n,
                color: `var(--nps-${key})`,
              }))}
              total={q.answered}
            />
            <ul className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
              {groups.map(([key, label, range, n]) => (
                <li key={key} className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full"
                    style={{ background: `var(--nps-${key})` }}
                  />
                  <span className="font-semibold tabular-nums">
                    {t('results.percent', { value: percent(n, q.answered) })}
                  </span>
                  <span className="text-text-muted">
                    {label} ({range})
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div>
        <div className="flex h-36 items-end gap-1 sm:gap-1.5">
          {dist.map((d, i) => (
            <div
              key={d.value}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
              title={t('results.chart.score', {
                value: d.value,
                count: d.count,
                share: t('results.percent', { value: percent(d.count, q.answered) }),
              })}
            >
              <span className="text-xs text-text-muted tabular-nums">{d.count || ''}</span>
              <div
                className="grow-y w-full max-w-7 rounded-t-md"
                style={{
                  height: `${(d.count / max) * 100}%`,
                  minHeight: d.count ? 3 : 0,
                  background: `var(--nps-${npsGroup(d.value)})`,
                  ...delay(i * 40),
                }}
              />
            </div>
          ))}
        </div>
        <div aria-hidden className="mt-1.5 flex gap-1 border-t border-border pt-1.5 sm:gap-1.5">
          {dist.map((d) => (
            <span key={d.value} className="flex-1 text-center text-xs text-text-muted tabular-nums">
              {d.value}
            </span>
          ))}
        </div>
      </div>
    </figure>
  )
}

/** Stars: the average and one bar per star count, darker for more stars. */
export function StarChart({ q }: { q: QuestionSummary }) {
  const { t, i18n } = useTranslation()
  const rows = [...(q.distribution ?? [])].reverse()
  const average = q.numbers?.average ?? 0
  return (
    <figure
      aria-label={t('results.chart.perStar', { title: q.title })}
      className="flex flex-wrap gap-x-10 gap-y-5"
    >
      <div>
        <p className="font-display text-5xl leading-none font-bold tabular-nums">
          {average.toLocaleString(intlLocale(i18n.language), { maximumFractionDigits: 1 })}
        </p>
        <p aria-hidden className="mt-2 text-lg tracking-widest text-(--seq-3)">
          {[1, 2, 3, 4, 5].map((n) => (n <= Math.round(average) ? '★' : '☆')).join('')}
        </p>
        <p className="text-sm text-text-muted">{t('results.chart.outOf5')}</p>
      </div>
      <ul className="flex min-w-[14rem] flex-1 flex-col gap-3">
        {rows.map((d, i) => (
          <BarRow
            key={d.value}
            label={t('results.chart.stars', { count: d.value })}
            count={d.count}
            total={q.answered}
            color={`var(--seq-${d.value})`}
            index={i}
          />
        ))}
      </ul>
    </figure>
  )
}

/** A small icon tile for the summary numbers at the top. */
export function StatIcon({
  kind,
  className,
}: {
  kind: 'responses' | 'rate' | 'time' | 'latest'
  className?: string
}) {
  const paths = {
    responses: <path d="M4 7h16M4 12h16M4 17h10" />,
    rate: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </>
    ),
    time: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </>
    ),
    latest: (
      <path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
    ),
  }
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn('shrink-0', className)}
    >
      {paths[kind]}
    </svg>
  )
}

/**
 * A summary number on tinted "paper": a soft wash of its colour instead of a white card
 * with a shadow, and a solid icon badge in the same colour.
 */
export function StatCard({
  icon,
  color,
  label,
  value,
  hint,
}: {
  icon: Parameters<typeof StatIcon>[0]['kind']
  color: string
  label: string
  value: string
  hint?: string
}) {
  return (
    <div
      className="rounded-2xl p-4"
      style={{
        // Mixed in OKLab (a straight line between the two colours): OKLCH would travel round
        // the hue wheel from blue to the cream surface and come out beige or pink.
        background: `color-mix(in oklab, ${color} 12%, var(--surface))`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${color} 24%, transparent)`,
      }}
    >
      <span
        className="grid size-9 place-items-center rounded-xl text-white"
        style={{ background: color }}
      >
        <StatIcon kind={icon} />
      </span>
      <p className="mt-3 text-sm text-text-muted">{label}</p>
      <p className="font-display text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-text-muted">{hint}</p>}
    </div>
  )
}
