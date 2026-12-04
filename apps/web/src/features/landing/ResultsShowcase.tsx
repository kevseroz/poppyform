import { intlLocale } from '@poppyform/shared'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { QuestionSummary } from '@poppyform/shared'
import { ChoiceChart, NpsChart, StatCard } from '@/features/results/charts'

const card = 'rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6'
const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties

export function ResultsShowcase() {
  const { t, i18n } = useTranslation()

  /** Sample results, drawn with the same chart components as the real Responses tab. */
  const nps: QuestionSummary = {
    id: 'q_show1',
    title: t('home.results.npsQuestion'),
    type: 'rating',
    removed: false,
    scale: 'nps',
    answered: 128,
    distribution: [2, 1, 3, 2, 4, 6, 7, 12, 19, 33, 39].map((count, value) => ({ value, count })),
    nps: { score: 37, promoters: 72, passives: 31, detractors: 25 },
  }

  const pick: QuestionSummary = {
    id: 'q_show2',
    title: t('home.hero.question'),
    type: 'single_choice',
    removed: false,
    answered: 128,
    choices: [
      { id: 'a', label: t('home.hero.offline'), count: 46 },
      { id: 'b', label: t('home.hero.calendar'), count: 35 },
      { id: 'c', label: t('home.hero.teams'), count: 27 },
      { id: 'd', label: t('home.hero.darkMode'), count: 20 },
    ],
  }

  const stats = [
    {
      icon: 'responses',
      color: 'var(--series-1)',
      label: t('home.results.responses'),
      value: '128',
    },
    {
      icon: 'rate',
      color: 'var(--series-3)',
      label: t('home.results.completion'),
      value: (0.84).toLocaleString(intlLocale(i18n.language), { style: 'percent' }),
    },
    {
      icon: 'time',
      color: 'var(--series-7)',
      label: t('home.results.typicalTime'),
      value: t('home.results.typicalTimeValue'),
    },
  ] as const

  return (
    <section aria-labelledby="results" className="flex flex-col gap-8">
      <div data-reveal className="flex max-w-2xl flex-col gap-2">
        <h2 id="results" className="font-display text-3xl font-semibold text-balance">
          {t('home.results.title')}
        </h2>
        <p className="text-pretty text-text-muted">{t('home.results.body')}</p>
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
              {q.type === 'rating' ? t('home.results.nps') : t('home.results.singleChoice')}
            </p>
            <h3 className="mt-1 mb-5 font-display text-lg font-semibold">{q.title}</h3>
            {q.type === 'rating' ? <NpsChart q={q} /> : <ChoiceChart q={q} />}
          </div>
        ))}
      </div>
    </section>
  )
}
