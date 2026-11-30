import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { N, Notes } from './Note'

const tabs = ['Questions', 'Logic', 'Theme', 'Share', 'Responses']

const nps = [2, 1, 3, 4, 6, 9, 14, 22, 41, 52, 60] // 0–10, 214 answers
const sources = [
  { label: 'A friend told me', n: 88 },
  { label: 'Social media', n: 61 },
  { label: 'Search engine', n: 39 },
  { label: 'Other', n: 18 },
]
const rating = [3, 7, 21, 64, 98] // 1–5 stars, 193 answers
const comments = [
  {
    text: 'Let me copy a question from another form. I rebuild the same “How did you hear about us?” every time.',
    when: '12 min ago',
  },
  { text: 'Dark mode in the builder please!', when: '2 h ago' },
  {
    text: 'The logic tab took me a while to find. Maybe show it when I add a second question?',
    when: 'yesterday',
  },
]

function Card({
  title,
  type,
  meta,
  note,
  children,
}: {
  title: string
  type: string
  meta: string
  note?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-5 rounded-3xl border border-border bg-surface p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-text-muted uppercase">{type}</p>
          <h3 className="mt-1 font-display text-lg leading-snug font-semibold text-balance">
            {title}
          </h3>
        </div>
        <span className="flex shrink-0 items-center gap-2 text-sm text-text-muted tabular-nums">
          {meta} {note}
        </span>
      </header>
      {children}
    </section>
  )
}

export function Summary() {
  const npsTotal = nps.reduce((a, b) => a + b, 0)
  const promoters = nps.slice(9).reduce((a, b) => a + b, 0)
  const detractors = nps.slice(0, 7).reduce((a, b) => a + b, 0)
  const npsScore = Math.round(((promoters - detractors) / npsTotal) * 100)
  const npsMax = Math.max(...nps)
  const srcTotal = sources.reduce((a, s) => a + s.n, 0)
  const ratingTotal = rating.reduce((a, b) => a + b, 0)
  const ratingAvg = rating.reduce((a, n, i) => a + n * (i + 1), 0) / ratingTotal

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-border bg-bg shadow-card">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-2.5">
          <span className="text-sm text-text-muted">← Forms</span>
          <span className="font-display font-semibold">Customer feedback survey</span>
          <Badge tone="success">Published</Badge>
          <nav className="mx-auto flex items-center gap-1" aria-label="Builder sections">
            {tabs.map((t) => (
              <span
                key={t}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${t === 'Responses' ? 'bg-text text-bg' : 'text-text-muted'}`}
              >
                {t}
              </span>
            ))}
          </nav>
        </div>

        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex rounded-full bg-surface-muted p-1 text-sm font-medium">
              <span className="rounded-full bg-surface px-4 py-1.5 shadow-[0_0_0_1px_var(--border)]">
                Summary
              </span>
              <span className="px-4 py-1.5 text-text-muted">All responses</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-sm">
                Last 30 days <span className="text-text-muted">▾</span>
              </span>
              <Button variant="secondary" size="sm">
                Download CSV
              </Button>
              <N n={1} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ['Responses', '214', null],
              ['Completion rate', '87%', <N key="n" n={2} />],
              ['Average time', '1 min 42 s', null],
              ['Latest response', '12 min ago', null],
            ].map(([label, value, note]) => (
              <div key={label as string} className="rounded-2xl bg-surface-muted p-4">
                <p className="flex items-center gap-2 text-sm text-text-muted">
                  {label} {note}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          <Card
            type="NPS · 0 to 10"
            title="How likely are you to recommend us to a friend?"
            meta={`${npsTotal} answers`}
            note={<N n={3} />}
          >
            <div className="flex flex-wrap items-end gap-8">
              <div>
                <p className="font-display text-5xl font-bold tabular-nums">+{npsScore}</p>
                <p className="text-sm text-text-muted">NPS score</p>
              </div>
              <div className="flex flex-1 items-end gap-1.5" style={{ minWidth: '16rem' }}>
                {nps.map((n, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-xs text-text-muted tabular-nums">{n}</span>
                    <div
                      className={`w-full rounded-md ${i >= 9 ? 'bg-success' : i >= 7 ? 'bg-text-muted/40' : 'bg-danger/70'}`}
                      style={{ height: `${Math.max(4, (n / npsMax) * 96)}px` }}
                    />
                    <span className="text-xs font-medium tabular-nums">{i}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-muted">
              <span>
                <span className="font-semibold text-text tabular-nums">
                  {Math.round((promoters / npsTotal) * 100)}%
                </span>{' '}
                promoters (9–10)
              </span>
              <span>
                <span className="font-semibold text-text tabular-nums">
                  {Math.round(((npsTotal - promoters - detractors) / npsTotal) * 100)}%
                </span>{' '}
                passives (7–8)
              </span>
              <span>
                <span className="font-semibold text-text tabular-nums">
                  {Math.round((detractors / npsTotal) * 100)}%
                </span>{' '}
                detractors (0–6)
              </span>
            </p>
          </Card>

          <Card
            type="Single choice"
            title="How did you hear about us?"
            meta={`${srcTotal} answers`}
            note={<N n={4} />}
          >
            <ul className="flex flex-col gap-3">
              {sources.map((s) => (
                <li
                  key={s.label}
                  className="grid grid-cols-[10rem_1fr_5.5rem] items-center gap-4 text-sm"
                >
                  <span className="truncate">{s.label}</span>
                  <span className="h-7 overflow-hidden rounded-lg bg-surface-muted">
                    <span
                      className="block h-full rounded-lg bg-accent"
                      style={{ width: `${(s.n / sources[0]!.n) * 100}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums">
                    <span className="font-semibold">{Math.round((s.n / srcTotal) * 100)}%</span>{' '}
                    <span className="text-text-muted">{s.n}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-sm text-text-muted">8 people skipped this question.</p>
          </Card>

          <Card
            type="Rating · 1 to 5"
            title="How easy was it to build your first form?"
            meta={`${ratingTotal} answers`}
            note={<N n={5} />}
          >
            <div className="flex flex-wrap items-center gap-8">
              <div>
                <p className="font-display text-5xl font-bold tabular-nums">
                  {ratingAvg.toFixed(1)}
                </p>
                <p
                  className="text-sm text-accent"
                  aria-label={`${ratingAvg.toFixed(1)} out of 5 stars`}
                >
                  ★★★★☆
                </p>
              </div>
              <ul className="flex min-w-[16rem] flex-1 flex-col gap-1.5">
                {[...rating].reverse().map((n, j) => (
                  <li
                    key={j}
                    className="grid grid-cols-[2.5rem_1fr_2.5rem] items-center gap-3 text-sm"
                  >
                    <span className="text-text-muted tabular-nums">{5 - j} ★</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
                      <span
                        className="block h-full rounded-full bg-accent"
                        style={{ width: `${(n / ratingTotal) * 100}%` }}
                      />
                    </span>
                    <span className="text-right text-text-muted tabular-nums">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card
            type="Long text"
            title="What should we improve first? Tell us anything, big or small."
            meta="186 answers"
            note={<N n={6} />}
          >
            <ul className="flex flex-col divide-y divide-border">
              {comments.map((c) => (
                <li key={c.when} className="flex flex-col gap-1 py-3 first:pt-0">
                  <p className="max-w-prose text-pretty">“{c.text}”</p>
                  <p className="text-sm text-text-muted">{c.when}</p>
                </li>
              ))}
            </ul>
            <span className="text-sm font-medium text-accent">See all 186 answers →</span>
          </Card>

          <section className="flex items-start gap-3 rounded-3xl border border-dashed border-border p-6 text-sm">
            <div>
              <p className="font-display text-lg font-semibold">Questions no longer in the form</p>
              <p className="mt-1 text-pretty text-text-muted">
                “What is your company size?” was removed in version 3. Its 61 answers from earlier
                versions are kept and shown here.
              </p>
            </div>
            <N n={7} />
          </section>
        </div>
      </div>

      <Notes
        items={[
          'The date range filters every number on the page. Download CSV gives one row per response and one column per question, including removed questions.',
          'Completion rate = finished responses ÷ people who started (answered at least one question). Started-but-unfinished responses are kept so this can be measured.',
          'NPS: the score (promoters minus detractors, as %) plus the 0–10 spread, colored by group. The color never stands alone: each group is also named under the chart with its share.',
          'Choice questions: bars sorted by count, with % and count. % is out of people who answered; skips are listed separately. Multiple choice can add up to more than 100%, and the card says so.',
          'Rating: the average plus the spread for each star. 1–5 star and 0–10 scales share this card.',
          'Text answers: the newest few, then a link to all answers in the table view filtered to this question.',
          'Versions: answers always belong to the version they were given on (FormVersion), so removing or editing a question never breaks old answers. Removed questions move to the bottom.',
          'With no responses yet the page shows the share link and QR code instead of empty charts. With a few responses (under 5) the charts appear, with a note that the numbers are still small.',
        ]}
      />
    </div>
  )
}
