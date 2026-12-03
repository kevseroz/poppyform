import type { CSSProperties } from 'react'
import type { QuestionSummary } from '@poppyform/shared'
import { ChoiceChart, NpsChart, StatCard } from '@/features/results/charts'

/** Sample results, drawn with the same chart components as the real Responses tab. */
const nps: QuestionSummary = {
  id: 'q_show1',
  title: 'How likely are you to recommend us?',
  type: 'rating',
  removed: false,
  scale: 'nps',
  answered: 128,
  distribution: [2, 1, 3, 2, 4, 6, 7, 12, 19, 33, 39].map((count, value) => ({ value, count })),
  nps: { score: 37, promoters: 72, passives: 31, detractors: 25 },
}

const pick: QuestionSummary = {
  id: 'q_show2',
  title: 'What should we build next?',
  type: 'single_choice',
  removed: false,
  answered: 128,
  choices: [
    { id: 'a', label: 'Offline mode', count: 46 },
    { id: 'b', label: 'Calendar sync', count: 35 },
    { id: 'c', label: 'Team spaces', count: 27 },
    { id: 'd', label: 'Dark mode', count: 20 },
  ],
}

const stats = [
  { icon: 'responses', color: 'var(--series-1)', label: 'Responses', value: '128' },
  { icon: 'rate', color: 'var(--series-3)', label: 'Completion rate', value: '84%' },
  { icon: 'time', color: 'var(--series-7)', label: 'Typical time', value: '1 min 12 s' },
] as const

const card = 'rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6'
const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

export function ResultsShowcase() {
  return (
    <section aria-labelledby="results" className="flex flex-col gap-8">
      <div data-reveal className="flex max-w-2xl flex-col gap-2">
        <h2 id="results" className="font-display text-3xl font-semibold text-balance">
          Answers you’ll actually want to read
        </h2>
        <p className="text-pretty text-text-muted">
          Every question gets the chart that fits it, worked out as the responses come in. No
          spreadsheet needed, though there’s a CSV when you want one.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s, i) => (
          <div key={s.label} data-reveal style={delay(i * 90)}>
            <StatCard icon={s.icon} color={s.color} label={s.label} value={s.value} />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[nps, pick].map((q, i) => (
          <div key={q.id} data-reveal style={delay(i * 120)} className={card}>
            <p className="text-xs font-semibold tracking-wide text-text-muted uppercase">
              {q.type === 'rating' ? 'Net Promoter Score' : 'Single choice'}
            </p>
            <h3 className="mt-1 mb-5 font-display text-lg font-semibold">{q.title}</h3>
            {q.type === 'rating' ? <NpsChart q={q} /> : <ChoiceChart q={q} />}
          </div>
        ))}
      </div>
    </section>
  )
}
