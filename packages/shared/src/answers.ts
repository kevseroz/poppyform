import { z } from 'zod'
import type { DraftContent, Question, QuestionOf } from './content'
import { pathFor, ruleProblems } from './logic'

/**
 * What an answer looks like for each question type, and the one function that decides
 * whether it is acceptable. The fill page calls it before moving on; the API calls it again
 * on submit. Same code, so the person sees exactly the errors the server would give.
 *
 *   short_text, long_text, email  "text"
 *   number, rating                 42
 *   single_choice                  { optionId: "o_…" } or { other: "text" }
 *   multiple_choice                { optionIds: ["o_…"], other?: "text" }
 *   dropdown                       "o_…"
 *   date                           "2026-11-30"
 *   yes_no                         true
 */

/** Text answers are capped even when the question sets no limit. */
export const ANSWER_TEXT_MAX = 10_000

export type SingleChoiceAnswer = { optionId: string } | { other: string }
export type MultipleChoiceAnswer = { optionIds: string[]; other?: string }
export type AnswerValue = string | number | boolean | SingleChoiceAnswer | MultipleChoiceAnswer

export type Answers = Record<string, AnswerValue>

const singleChoiceValue = z.union([
  z.object({ optionId: z.string() }).strict(),
  z.object({ other: z.string() }).strict(),
])
const multipleChoiceValue = z
  .object({ optionIds: z.array(z.string()).max(100), other: z.string().optional() })
  .strict()

const emailFormat = z.email()
const isoDate = /^\d{4}-\d{2}-\d{2}$/

/** No answer given (skipping an optional question is fine; a required one is not). */
export function isEmptyAnswer(q: Question, value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (q.type === 'single_choice' && typeof value === 'object' && 'other' in value) {
    return String((value as { other: unknown }).other).trim() === ''
  }
  if (q.type === 'multiple_choice' && typeof value === 'object') {
    const v = value as Partial<MultipleChoiceAnswer>
    return (v.optionIds?.length ?? 0) === 0 && !(v.other ?? '').trim()
  }
  return false
}

function checkText(q: { maxLength?: number | null }, value: unknown) {
  if (typeof value !== 'string') return 'Type your answer as text.'
  const max = q.maxLength ?? ANSWER_TEXT_MAX
  if (value.length > max) return `Keep it under ${max.toLocaleString('en-US')} characters.`
  return null
}

function checkNumber(q: QuestionOf<'number'>, value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Enter a number.'
  if (q.integer && !Number.isInteger(value)) return 'Enter a whole number.'
  if (q.min !== null && value < q.min) return `Enter ${q.min} or more.`
  if (q.max !== null && value > q.max) return `Enter ${q.max} or less.`
  return null
}

function checkDate(value: unknown) {
  if (typeof value !== 'string' || !isoDate.test(value)) return 'Pick a date.'
  const d = new Date(`${value}T00:00:00Z`)
  // Rejects 2026-02-31: the Date rolls over, so the string no longer matches.
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value)
    return 'Pick a real date.'
  return null
}

/** An error message for this answer, or null when it is fine. */
export function validateAnswer(q: Question, value: unknown): string | null {
  if (isEmptyAnswer(q, value)) return q.required ? 'This question needs an answer.' : null

  switch (q.type) {
    case 'short_text':
    case 'long_text':
      return checkText(q, value)
    case 'email': {
      const text = checkText({ maxLength: 320 }, value)
      if (text) return text
      return emailFormat.safeParse((value as string).trim()).success
        ? null
        : 'Enter an email like name@example.com.'
    }
    case 'number':
      return checkNumber(q, value)
    case 'single_choice': {
      const v = singleChoiceValue.safeParse(value)
      if (!v.success) return 'Pick one option.'
      if ('other' in v.data) {
        if (!q.allowOther) return 'Pick one of the options.'
        return checkText({ maxLength: 500 }, v.data.other)
      }
      return q.options.some((o) => o.id === (v.data as { optionId: string }).optionId)
        ? null
        : 'Pick one of the options.'
    }
    case 'multiple_choice': {
      const v = multipleChoiceValue.safeParse(value)
      if (!v.success) return 'Pick from the options.'
      const ids = new Set(q.options.map((o) => o.id))
      if (new Set(v.data.optionIds).size !== v.data.optionIds.length)
        return 'Pick each option once.'
      if (!v.data.optionIds.every((id) => ids.has(id))) return 'Pick from the options.'
      const other = v.data.other?.trim()
      if (other && !q.allowOther) return 'Pick from the options.'
      if (other && other.length > 500) return 'Keep “Other” under 500 characters.'
      const count = v.data.optionIds.length + (other ? 1 : 0)
      if (q.minSelected !== null && count < q.minSelected)
        return `Choose at least ${q.minSelected}.`
      if (q.maxSelected !== null && count > q.maxSelected) return `Choose at most ${q.maxSelected}.`
      return null
    }
    case 'dropdown':
      return typeof value === 'string' && q.options.some((o) => o.id === value)
        ? null
        : 'Pick one of the options.'
    case 'rating': {
      const [min, max] = q.scale === 'stars' ? [1, 5] : [0, 10]
      return Number.isInteger(value) && (value as number) >= min && (value as number) <= max
        ? null
        : `Pick a score from ${min} to ${max}.`
    }
    case 'date':
      return checkDate(value)
    case 'yes_no':
      return typeof value === 'boolean' ? null : 'Pick yes or no.'
  }
}

/**
 * Check a whole submission against the version it was answered on. Only questions on the
 * person's path count: a question the logic skipped can't be required. Returns problems per
 * question id; an empty object means everything is fine.
 */
export function validateAnswers(content: DraftContent, answers: Record<string, unknown>) {
  const problems: Record<string, string[]> = {}
  const known = new Set(content.questions.map((q) => q.id))
  for (const id of Object.keys(answers)) {
    if (!known.has(id)) problems[id] = ['This question is not in the form.']
  }
  const path = new Set(pathFor(content, answers))
  for (const q of content.questions) {
    if (!path.has(q.id)) continue
    const message = validateAnswer(q, answers[q.id])
    if (message) problems[q.id] = [message]
  }
  return problems
}

/** Trim text so "  hi " and "hi" are stored the same way. */
export function normaliseAnswer(value: AnswerValue): AnswerValue {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'object' && 'other' in value && typeof value.other === 'string') {
    return { ...value, other: value.other.trim() }
  }
  return value
}

/** Things that must be fixed before a draft can go live. */
export function publishProblems(content: DraftContent) {
  const problems: { questionId: string | null; message: string }[] = []
  if (content.questions.length === 0) {
    problems.push({ questionId: null, message: 'Add at least one question.' })
  }
  const numberOf = new Map(content.questions.map((q, i) => [q.id, i + 1]))
  for (const [ruleId, message] of ruleProblems(content)) {
    const rule = content.rules.find((r) => r.id === ruleId)
    const n = rule && numberOf.get(rule.when.questionId)
    problems.push({
      questionId: ruleId,
      message: n ? `A logic rule on question ${n}: ${message}` : `A logic rule: ${message}`,
    })
  }
  content.questions.forEach((q, i) => {
    const n = i + 1
    if (!q.title.trim())
      problems.push({ questionId: q.id, message: `Question ${n} needs a title.` })
    if ('options' in q) {
      if (q.options.some((o) => !o.label.trim())) {
        problems.push({ questionId: q.id, message: `Question ${n} has an empty option.` })
      }
      const labels = q.options.map((o) => o.label.trim().toLocaleLowerCase())
      if (new Set(labels).size !== labels.length) {
        problems.push({ questionId: q.id, message: `Question ${n} has the same option twice.` })
      }
    }
  })
  return problems
}

/** The body of POST /public/forms/:slug/responses/:id/complete. */
export const completeResponseSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
  /** Hidden field. People never see it; bots fill it in. */
  website: z.string().optional(),
})
export type CompleteResponseInput = z.infer<typeof completeResponseSchema>

export const startResponseSchema = z.object({ versionId: z.uuid() })
