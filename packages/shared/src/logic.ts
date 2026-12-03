import { isEmptyAnswer } from './answers'
import {
  END,
  type DraftContent,
  type Question,
  type QuestionType,
  type Rule,
  type RuleOperator,
} from './content'

/**
 * The logic engine. The fill page uses it to choose the next question; the API uses it to
 * work out which questions a person was actually shown. One implementation, so the two
 * can never disagree about the path.
 *
 * Rules only jump forward, so every path ends: a loop can't be built.
 */

export type ValueKind = 'option' | 'boolean' | 'number' | 'text' | 'date' | 'none'

type OperatorInfo = { operator: RuleOperator; label: string; value: ValueKind }

const presence: OperatorInfo[] = [
  { operator: 'answered', label: 'is answered', value: 'none' },
  { operator: 'skipped', label: 'is skipped', value: 'none' },
]

/** The operators that make sense for a question type, in the order the builder shows them. */
export function operatorsFor(type: QuestionType): OperatorInfo[] {
  switch (type) {
    case 'single_choice':
    case 'dropdown':
      return [
        { operator: 'is', label: 'is', value: 'option' },
        { operator: 'is_not', label: 'is not', value: 'option' },
        ...presence,
      ]
    case 'yes_no':
      return [{ operator: 'is', label: 'is', value: 'boolean' }, ...presence]
    case 'multiple_choice':
      return [
        { operator: 'includes', label: 'includes', value: 'option' },
        { operator: 'not_includes', label: 'doesn’t include', value: 'option' },
        ...presence,
      ]
    case 'number':
    case 'rating':
      return [
        { operator: 'eq', label: 'is equal to (=)', value: 'number' },
        { operator: 'neq', label: 'is not equal to (≠)', value: 'number' },
        { operator: 'lt', label: 'is less than (<)', value: 'number' },
        { operator: 'lte', label: 'is at most (≤)', value: 'number' },
        { operator: 'gt', label: 'is more than (>)', value: 'number' },
        { operator: 'gte', label: 'is at least (≥)', value: 'number' },
        ...presence,
      ]
    case 'short_text':
    case 'long_text':
    case 'email':
      return [
        { operator: 'is', label: 'is', value: 'text' },
        { operator: 'contains', label: 'contains', value: 'text' },
        ...presence,
      ]
    case 'date':
      return [
        { operator: 'before', label: 'is before', value: 'date' },
        { operator: 'after', label: 'is after', value: 'date' },
        ...presence,
      ]
  }
}

export const operatorInfo = (type: QuestionType, operator: RuleOperator) =>
  operatorsFor(type).find((o) => o.operator === operator)

const fold = (s: string) => s.trim().toLocaleLowerCase()

/** Does this answer meet the rule's condition? An unanswered question only meets "is skipped". */
export function matches(q: Question, rule: Rule, answer: unknown): boolean {
  const { operator, value } = rule.when
  const empty = isEmptyAnswer(q, answer)
  if (operator === 'answered') return !empty
  if (operator === 'skipped') return empty
  if (empty) return false

  switch (q.type) {
    case 'single_choice': {
      const picked =
        typeof answer === 'object' && answer && 'optionId' in answer ? answer.optionId : null
      return operator === 'is' ? picked === value : operator === 'is_not' && picked !== value
    }
    case 'dropdown':
      return operator === 'is' ? answer === value : operator === 'is_not' && answer !== value
    case 'yes_no':
      return operator === 'is' && answer === value
    case 'multiple_choice': {
      const ids = (answer as { optionIds?: string[] }).optionIds ?? []
      const has = typeof value === 'string' && ids.includes(value)
      return operator === 'includes' ? has : operator === 'not_includes' && !has
    }
    case 'number':
    case 'rating': {
      if (typeof answer !== 'number' || typeof value !== 'number') return false
      switch (operator) {
        case 'eq':
          return answer === value
        case 'neq':
          return answer !== value
        case 'lt':
          return answer < value
        case 'lte':
          return answer <= value
        case 'gt':
          return answer > value
        case 'gte':
          return answer >= value
        default:
          return false
      }
    }
    case 'short_text':
    case 'long_text':
    case 'email': {
      if (typeof answer !== 'string' || typeof value !== 'string') return false
      if (operator === 'is') return fold(answer) === fold(value)
      return operator === 'contains' && fold(answer).includes(fold(value))
    }
    case 'date':
      // ISO dates (YYYY-MM-DD) sort as text in date order.
      if (typeof answer !== 'string' || typeof value !== 'string') return false
      return operator === 'before' ? answer < value : operator === 'after' && answer > value
  }
}

/** What's wrong with each rule, by rule id. Drafts may have problems; published forms can't. */
export function ruleProblems(content: DraftContent): Map<string, string> {
  const problems = new Map<string, string>()
  const index = new Map(content.questions.map((q, i) => [q.id, i]))

  for (const rule of content.rules) {
    const from = index.get(rule.when.questionId)
    const q = from === undefined ? undefined : content.questions[from]
    if (from === undefined || !q) {
      problems.set(rule.id, 'Its question was deleted.')
      continue
    }
    const info = operatorInfo(q.type, rule.when.operator)
    if (!info) {
      problems.set(rule.id, 'The question’s type changed. Pick the condition again.')
      continue
    }
    const v = rule.when.value
    const badValue =
      (info.value === 'option' && !('options' in q && q.options.some((o) => o.id === v))) ||
      (info.value === 'boolean' && typeof v !== 'boolean') ||
      (info.value === 'number' && (typeof v !== 'number' || !Number.isFinite(v))) ||
      (info.value === 'text' && (typeof v !== 'string' || !v.trim())) ||
      (info.value === 'date' && (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)))
    if (badValue) {
      problems.set(
        rule.id,
        info.value === 'option'
          ? 'Pick an option (the one it used was deleted).'
          : 'Fill in the value.',
      )
      continue
    }
    const target = rule.then.jumpTo
    if (target === END) continue
    const to = index.get(target)
    if (to === undefined) problems.set(rule.id, 'The question it jumps to was deleted.')
    else if (to <= from) problems.set(rule.id, 'It jumps backwards. Pick a later question.')
  }
  return problems
}

/**
 * Rules that work but do nothing: their target is where people go anyway (the very next
 * question, or the end after the last one). Usually left behind after questions were moved.
 * A warning, not a problem: it doesn't block publishing.
 */
export function ruleWarnings(
  content: DraftContent,
  problems: Map<string, string> = ruleProblems(content),
): Map<string, string> {
  const warnings = new Map<string, string>()
  const index = new Map(content.questions.map((q, i) => [q.id, i]))
  for (const rule of content.rules) {
    if (problems.has(rule.id)) continue
    const from = index.get(rule.when.questionId)!
    const to = rule.then.jumpTo === END ? content.questions.length : index.get(rule.then.jumpTo)!
    if (to !== from + 1) continue
    warnings.set(
      rule.id,
      to === content.questions.length
        ? 'This rule skips nothing: the form ends after this question anyway.'
        : `This rule skips nothing: question ${to + 1} comes right after anyway. Did questions move? Pick where it should jump.`,
    )
  }
  return warnings
}

/**
 * Where to go after question `index`: the first matching rule's target, else the next
 * question. Returns questions.length for "the end". Broken rules are ignored.
 */
export function nextIndex(
  content: DraftContent,
  index: number,
  answers: Record<string, unknown>,
  problems: Map<string, string> = ruleProblems(content),
): number {
  const q = content.questions[index]
  if (!q) return content.questions.length
  for (const rule of content.rules) {
    if (rule.when.questionId !== q.id || problems.has(rule.id)) continue
    if (matches(q, rule, answers[q.id])) {
      if (rule.then.jumpTo === END) return content.questions.length
      return content.questions.findIndex((x) => x.id === rule.then.jumpTo)
    }
  }
  return index + 1
}

/** The questions a person goes through with these answers, in order. */
export function pathFor(content: DraftContent, answers: Record<string, unknown>): string[] {
  const problems = ruleProblems(content)
  const path: string[] = []
  let i = 0
  // Forward-only jumps mean at most one visit per question; the bound is a safety net.
  while (i < content.questions.length && path.length <= content.questions.length) {
    path.push(content.questions[i]!.id)
    const next = nextIndex(content, i, answers, problems)
    if (next <= i) break
    i = next
  }
  return path
}

/** Only the answers to questions on the person's path (skipped ones are dropped). */
export function answersOnPath<T>(content: DraftContent, answers: Record<string, T>) {
  const path = new Set(pathFor(content, answers))
  return Object.fromEntries(Object.entries(answers).filter(([id]) => path.has(id)))
}
