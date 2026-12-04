import { z } from 'zod'
import type { MsgKey } from './messages'
import { defaultTheme, themeSchema } from './theme'

/**
 * The shape of a form's questions, stored as JSON in Form.draftContent (and, from Aşama 4,
 * frozen in FormVersion.content). The builder, the API and the fill screen all use this
 * one definition, so they can't disagree about what a question looks like.
 */

export const MAX_QUESTIONS = 100
export const MAX_OPTIONS = 50
export const TEXT_MAX = 500

const id = (prefix: string) =>
  z.string().regex(new RegExp(`^${prefix}_[a-z0-9]{4,16}$`), 'fields.invalidId' satisfies MsgKey)

export const optionSchema = z.object({
  id: id('o'),
  label: z.string().max(200),
})
export type Option = z.infer<typeof optionSchema>

const base = {
  id: id('q'),
  title: z.string().max(TEXT_MAX),
  description: z.string().max(TEXT_MAX * 2),
  required: z.boolean(),
}

const options = z.array(optionSchema).min(1).max(MAX_OPTIONS)
const placeholder = z.string().max(100)
const maxLength = z.number().int().min(1).max(10_000).nullable()

export const shortTextSchema = z.object({
  ...base,
  type: z.literal('short_text'),
  placeholder,
  maxLength,
})
export const longTextSchema = z.object({
  ...base,
  type: z.literal('long_text'),
  placeholder,
  maxLength,
})
export const emailSchema = z.object({ ...base, type: z.literal('email'), placeholder })
export const numberSchema = z.object({
  ...base,
  type: z.literal('number'),
  min: z.number().nullable(),
  max: z.number().nullable(),
  integer: z.boolean(),
})
export const singleChoiceSchema = z.object({
  ...base,
  type: z.literal('single_choice'),
  options,
  allowOther: z.boolean(),
  shuffle: z.boolean(),
})
export const multipleChoiceSchema = z.object({
  ...base,
  type: z.literal('multiple_choice'),
  options,
  allowOther: z.boolean(),
  shuffle: z.boolean(),
  minSelected: z.number().int().min(1).nullable(),
  maxSelected: z.number().int().min(1).nullable(),
})
export const dropdownSchema = z.object({ ...base, type: z.literal('dropdown'), options })
export const ratingSchema = z.object({
  ...base,
  type: z.literal('rating'),
  /** stars: 1–5 · nps: 0–10 */
  scale: z.enum(['stars', 'nps']),
  lowLabel: z.string().max(40),
  highLabel: z.string().max(40),
})
export const dateSchema = z.object({ ...base, type: z.literal('date') })
export const yesNoSchema = z.object({ ...base, type: z.literal('yes_no') })

export const questionSchema = z
  .discriminatedUnion('type', [
    shortTextSchema,
    longTextSchema,
    emailSchema,
    numberSchema,
    singleChoiceSchema,
    multipleChoiceSchema,
    dropdownSchema,
    ratingSchema,
    dateSchema,
    yesNoSchema,
  ])
  .superRefine((q, ctx) => {
    if (q.type === 'number' && q.min !== null && q.max !== null && q.min > q.max) {
      ctx.addIssue({
        code: 'custom',
        path: ['max'],
        message: 'fields.maxBelowMin' satisfies MsgKey,
      })
    }
    if (
      q.type === 'multiple_choice' &&
      q.minSelected !== null &&
      q.maxSelected !== null &&
      q.minSelected > q.maxSelected
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxSelected'],
        message: 'fields.maxBelowMin' satisfies MsgKey,
      })
    }
  })
export type Question = z.infer<typeof questionSchema>
export type QuestionType = Question['type']
export type QuestionOf<T extends QuestionType> = Extract<Question, { type: T }>

export const MAX_RULES = 200

export const RULE_OPERATORS = [
  'is',
  'is_not',
  'includes',
  'not_includes',
  'contains',
  'eq',
  'neq',
  'lt',
  'lte',
  'gt',
  'gte',
  'before',
  'after',
  'answered',
  'skipped',
] as const
export type RuleOperator = (typeof RULE_OPERATORS)[number]

/** Where a rule sends people: a later question, or the end (thank-you screen). */
export const END = 'end'

/**
 * "After question X: if its answer <operator> <value>, go to <jumpTo>."
 * References are plain strings on purpose: a draft may point at a deleted question for a
 * while. ruleProblems() finds those, and publishing is blocked until they are fixed.
 */
export const ruleSchema = z.object({
  id: id('r'),
  when: z.object({
    questionId: z.string().max(40),
    operator: z.enum(RULE_OPERATORS),
    value: z.union([z.string().max(500), z.number(), z.boolean(), z.null()]),
  }),
  then: z.object({ jumpTo: z.string().max(40) }),
})
export type Rule = z.infer<typeof ruleSchema>

export const screensSchema = z.object({
  welcome: z.object({
    enabled: z.boolean(),
    title: z.string().max(TEXT_MAX),
    description: z.string().max(TEXT_MAX * 2),
    buttonLabel: z.string().max(40),
  }),
  thankYou: z.object({
    title: z.string().max(TEXT_MAX),
    description: z.string().max(TEXT_MAX * 2),
  }),
})
export type Screens = z.infer<typeof screensSchema>

export const defaultScreens: Screens = {
  welcome: { enabled: false, title: '', description: '', buttonLabel: 'Start' },
  thankYou: { title: 'Thanks for your answers!', description: '' },
}

export const draftContentSchema = z
  .object({
    questions: z.array(questionSchema).max(MAX_QUESTIONS),
    /** Jump rules, checked in order after a question is answered. See logic.ts. */
    rules: z.array(ruleSchema).max(MAX_RULES),
    screens: screensSchema.default(defaultScreens),
    /** Colours, font, corners and background. Forms saved before themes existed get Bloom. */
    theme: themeSchema.default(defaultTheme),
  })
  .superRefine((c, ctx) => {
    const seen = new Set<string>()
    c.questions.forEach((q, i) => {
      if (seen.has(q.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['questions', i, 'id'],
          message: 'fields.duplicateId' satisfies MsgKey,
        })
      }
      seen.add(q.id)
    })
  })
export type DraftContent = z.infer<typeof draftContentSchema>

export const emptyDraftContent = (): DraftContent => ({
  questions: [],
  rules: [],
  screens: structuredClone(defaultScreens),
  theme: defaultTheme(),
})

export const QUESTION_TYPES: { type: QuestionType; label: string; hint: string }[] = [
  { type: 'short_text', label: 'Short text', hint: 'A name, a city, a few words' },
  { type: 'long_text', label: 'Long text', hint: 'Comments and stories' },
  { type: 'email', label: 'Email', hint: 'Checked for a valid address' },
  { type: 'number', label: 'Number', hint: 'Age, amount, quantity' },
  { type: 'single_choice', label: 'Single choice', hint: 'Pick one' },
  { type: 'multiple_choice', label: 'Multiple choice', hint: 'Pick any' },
  { type: 'dropdown', label: 'Dropdown', hint: 'Pick one from a long list' },
  { type: 'rating', label: 'Rating', hint: '1–5 stars or 0–10 NPS' },
  { type: 'date', label: 'Date', hint: 'A day on the calendar' },
  { type: 'yes_no', label: 'Yes / No', hint: 'One quick decision' },
]

export const questionTypeLabel = Object.fromEntries(
  QUESTION_TYPES.map((t) => [t.type, t.label]),
) as Record<QuestionType, string>
