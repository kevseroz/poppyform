import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { QuestionSummary } from '@formbloom/shared'

/*
 * Chart rules (dataviz skill): one series → one colour and no legend box; bars ≤ 24px thick
 * with a 4px rounded end; values in text tokens at the bar tip; hairline, recessive axes;
 * a hover tooltip on every mark. Colours are the validated --chart-* / --nps-* tokens.
 */

const percent = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)
const short = (s: string, max = 28) => (s.length > max ? `${s.slice(0, max - 1)}…` : s)

/** Typed by shape, so it fits every chart's tooltip regardless of its value types. */
function TooltipBox({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly { payload?: unknown }[]
}) {
  const item = payload?.[0]?.payload as { label: string; count: number; share: number } | undefined
  if (!active || !item) return null
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-sm shadow-pop">
      <p className="font-medium">{item.label}</p>
      <p className="text-text-muted tabular-nums">
        {item.count} {item.count === 1 ? 'answer' : 'answers'} · {item.share}%
      </p>
    </div>
  )
}

/** Choice questions: horizontal bars, most picked first ("Other" and Yes/No keep their place). */
export function ChoiceBars({ q }: { q: QuestionSummary }) {
  const choices = q.choices ?? []
  const keepOrder = q.type === 'yes_no' || q.type === 'date'
  const sorted = keepOrder
    ? choices
    : [
        ...choices.filter((c) => c.id !== '__other').sort((a, b) => b.count - a.count),
        ...choices.filter((c) => c.id === '__other'),
      ]
  const data = sorted.map((c) => ({
    label: c.label || 'Untitled option',
    count: c.count,
    share: percent(c.count, q.answered),
  }))

  return (
    <figure aria-label={`${q.title}: answers per option`}>
      <div style={{ height: data.length * 40 + 8 }}>
        <ResponsiveContainer>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 88, bottom: 4, left: 0 }}
            accessibilityLayer
          >
            <XAxis type="number" hide domain={[0, 'dataMax']} />
            <YAxis
              type="category"
              dataKey="label"
              width={150}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={{ fill: 'var(--text)', fontSize: 14 }}
              tickFormatter={(v: string) => short(v, 20)}
            />
            <Tooltip content={TooltipBox} cursor={{ fill: 'var(--surface-muted)' }} />
            <Bar
              dataKey="count"
              fill="var(--chart-bar)"
              barSize={20}
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="count"
                position="right"
                className="tabular-nums"
                fill="var(--text-muted)"
                fontSize={13}
                formatter={(v: unknown) => {
                  const n = Number(v)
                  return `${n} · ${percent(n, q.answered)}%`
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {q.type === 'multiple_choice' && (
        <figcaption className="mt-2 text-sm text-text-muted">
          People could pick more than one, so the shares add up to more than 100%.
        </figcaption>
      )}
    </figure>
  )
}

const npsGroup = (v: number) => (v >= 9 ? 'promoter' : v >= 7 ? 'passive' : 'detractor')

/** 0–10: one column per score, coloured by group; the groups are named underneath. */
export function NpsColumns({ q }: { q: QuestionSummary }) {
  const data = (q.distribution ?? []).map((d) => ({
    label: `Score ${d.value}`,
    value: d.value,
    count: d.count,
    share: percent(d.count, q.answered),
  }))
  return (
    <figure aria-label={`${q.title}: answers per score from 0 to 10`}>
      <div className="h-44">
        <ResponsiveContainer>
          <BarChart
            data={data}
            margin={{ top: 20, right: 0, bottom: 0, left: 0 }}
            barCategoryGap={2}
            accessibilityLayer
          >
            <XAxis
              dataKey="value"
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={{ fill: 'var(--text-muted)', fontSize: 13 }}
            />
            <YAxis hide domain={[0, 'dataMax']} />
            <Tooltip content={TooltipBox} cursor={{ fill: 'var(--surface-muted)' }} />
            <Bar dataKey="count" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.value} fill={`var(--nps-${npsGroup(d.value)})`} />
              ))}
              <LabelList
                dataKey="count"
                position="top"
                fill="var(--text-muted)"
                fontSize={12}
                className="tabular-nums"
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

/** Stars: one bar per star count, 5 at the top. */
export function StarBars({ q }: { q: QuestionSummary }) {
  const data = [...(q.distribution ?? [])]
    .reverse()
    .map((d) => ({ label: `${d.value} ★`, count: d.count, share: percent(d.count, q.answered) }))
  return (
    <figure aria-label={`${q.title}: answers per star rating`}>
      <div style={{ height: data.length * 34 + 8 }}>
        <ResponsiveContainer>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 88, bottom: 4, left: 0 }}
            accessibilityLayer
          >
            <XAxis type="number" hide domain={[0, 'dataMax']} />
            <YAxis
              type="category"
              dataKey="label"
              width={44}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              tick={{ fill: 'var(--text-muted)', fontSize: 14 }}
            />
            <Tooltip content={TooltipBox} cursor={{ fill: 'var(--surface-muted)' }} />
            <Bar
              dataKey="count"
              fill="var(--chart-bar)"
              barSize={16}
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="count"
                position="right"
                fill="var(--text-muted)"
                fontSize={13}
                formatter={(v: unknown) => `${Number(v)} · ${percent(Number(v), q.answered)}%`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
