import {
  DEFAULT_LOCALE,
  END,
  optionLabel,
  operatorsFor,
  type Option,
  type Question,
  type QuestionOf,
  type QuestionType,
  type Rule,
  type Locale,
  type ValueKind,
} from '@poppyform/shared'

const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'

function randomId(prefix: 'q' | 'o') {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return `${prefix}_${Array.from(bytes, (b) => chars[b % chars.length]).join('')}`
}

export const newOption = (label = ''): Option => ({ id: randomId('o'), label })

/** "Option 1", "Option 2" in the form's language: they are the form's own text. */
const defaultOptions = (locale: Locale) => [
  newOption(optionLabel(locale, 1)),
  newOption(optionLabel(locale, 2)),
]

export function newQuestion(
  type: QuestionType,
  from?: Question,
  locale: Locale = DEFAULT_LOCALE,
): Question {
  const base = {
    id: from?.id ?? randomId('q'),
    title: from?.title ?? '',
    description: from?.description ?? '',
    required: from?.required ?? false,
  }
  // Keep the choices when switching between choice types.
  const keptOptions = from && 'options' in from ? from.options : defaultOptions(locale)
  const keptPlaceholder = from && 'placeholder' in from ? from.placeholder : ''

  switch (type) {
    case 'short_text':
    case 'long_text':
      return { ...base, type, placeholder: keptPlaceholder, maxLength: null }
    case 'email':
      return { ...base, type, placeholder: keptPlaceholder }
    case 'number':
      return { ...base, type, min: null, max: null, integer: false }
    case 'single_choice':
      return { ...base, type, options: keptOptions, allowOther: false, shuffle: false }
    case 'multiple_choice':
      return {
        ...base,
        type,
        options: keptOptions,
        allowOther: false,
        shuffle: false,
        minSelected: null,
        maxSelected: null,
      }
    case 'dropdown':
      return { ...base, type, options: keptOptions }
    case 'rating':
      return { ...base, type, scale: 'stars', lowLabel: '', highLabel: '' }
    case 'date':
    case 'yes_no':
      return { ...base, type }
  }
}

/** A copy with new ids for the question and its options. */
export function cloneQuestion(q: Question): Question {
  const copy = structuredClone(q)
  copy.id = randomId('q')
  if ('options' in copy) {
    ;(copy as QuestionOf<'single_choice'>).options = copy.options.map((o) => newOption(o.label))
  }
  return copy
}

/** A starting value for a rule condition, so a new rule is valid where it can be. */
export function defaultRuleValue(q: Question, kind: ValueKind): Rule['when']['value'] {
  switch (kind) {
    case 'option':
      return 'options' in q ? (q.options[0]?.id ?? null) : null
    case 'boolean':
      return true
    case 'number':
      return q.type === 'rating' ? (q.scale === 'stars' ? 5 : 9) : 0
    case 'text':
      return ''
    case 'date':
      return new Date().toISOString().slice(0, 10)
    case 'none':
      return null
  }
}

export function newRule(q: Question): Rule {
  const first = operatorsFor(q.type)[0]!
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return {
    id: `r_${Array.from(bytes, (b) => chars[b % chars.length]).join('')}`,
    when: { questionId: q.id, operator: first.operator, value: defaultRuleValue(q, first.value) },
    then: { jumpTo: END },
  }
}
