import { z } from 'zod'
import type { Question } from './content'
import { DEFAULT_LOCALE, type Locale } from './locales'
import { translate } from './messages'

/** Time windows the results pages can be filtered by. */
export const RANGES = ['7d', '30d', '90d', 'all'] as const
export type Range = (typeof RANGES)[number]
export const rangeSchema = z.enum(RANGES).catch('all')

export const OTHER_BUCKET = '__other'

/** An answer as plain text: for the table, the response detail and the CSV. */
export function formatAnswer(
  q: Question | undefined,
  value: unknown,
  locale: Locale = DEFAULT_LOCALE,
): string {
  if (value === undefined || value === null) return ''
  const other = (text: string) => translate(locale, { key: 'answers.otherText', values: { text } })
  if (!q) return typeof value === 'string' ? value : JSON.stringify(value)
  const label = (id: unknown) =>
    ('options' in q ? q.options.find((o) => o.id === id)?.label : undefined) ??
    translate(locale, 'answers.deletedOption')

  switch (q.type) {
    case 'single_choice': {
      const v = value as { optionId?: string; other?: string }
      return v.other !== undefined ? other(v.other) : label(v.optionId)
    }
    case 'multiple_choice': {
      const v = value as { optionIds?: string[]; other?: string }
      const parts = (v.optionIds ?? []).map(label)
      if (v.other) parts.push(other(v.other))
      return parts.join('; ')
    }
    case 'dropdown':
      return label(value)
    case 'yes_no':
      if (typeof value !== 'boolean') return ''
      return translate(locale, value ? 'answers.yes' : 'answers.no')
    default:
      return String(value)
  }
}

const questionTypeSchema = z.enum([
  'short_text',
  'long_text',
  'email',
  'number',
  'single_choice',
  'multiple_choice',
  'dropdown',
  'rating',
  'date',
  'yes_no',
])

/** A question as the results pages show it, across every published version. */
export const resultColumnSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: questionTypeSchema,
  /** No longer in the latest version; its old answers are still shown. */
  removed: z.boolean(),
})
export type ResultColumn = z.infer<typeof resultColumnSchema>

export const questionSummarySchema = resultColumnSchema.extend({
  /** Completed responses that answered this question. */
  answered: z.number().int(),
  scale: z.enum(['stars', 'nps']).optional(),
  choices: z
    .array(z.object({ id: z.string(), label: z.string(), count: z.number().int() }))
    .optional(),
  numbers: z
    .object({ average: z.number(), median: z.number(), min: z.number(), max: z.number() })
    .nullable()
    .optional(),
  distribution: z.array(z.object({ value: z.number(), count: z.number().int() })).optional(),
  nps: z
    .object({
      score: z.number().int(),
      promoters: z.number().int(),
      passives: z.number().int(),
      detractors: z.number().int(),
    })
    .nullable()
    .optional(),
  latest: z.array(z.object({ text: z.string(), at: z.iso.datetime() })).optional(),
})
export type QuestionSummary = z.infer<typeof questionSummarySchema>

export const formResultsSummarySchema = z.object({
  range: z.enum(RANGES),
  totals: z.object({
    started: z.number().int(),
    completed: z.number().int(),
    /** completed ÷ started, null with no starts. */
    completionRate: z.number().nullable(),
    /** Typical time to finish, in seconds (median, so one idle tab doesn't skew it). */
    medianSeconds: z.number().nullable(),
    lastCompletedAt: z.iso.datetime().nullable(),
  }),
  questions: z.array(questionSummarySchema),
})
export type FormResultsSummary = z.infer<typeof formResultsSummarySchema>

export const responseRowSchema = z.object({
  id: z.uuid(),
  completedAt: z.iso.datetime(),
  startedAt: z.iso.datetime(),
  versionNumber: z.number().int(),
  device: z.string(),
  /** questionId → the answer as text. */
  answers: z.record(z.string(), z.string()),
})
export type ResponseRow = z.infer<typeof responseRowSchema>

export const responsesPageSchema = z.object({
  columns: z.array(resultColumnSchema),
  items: z.array(responseRowSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
})
export type ResponsesPage = z.infer<typeof responsesPageSchema>

export const responsesQuerySchema = z.object({
  range: rangeSchema,
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(25),
  q: z.string().trim().max(100).catch(''),
})
