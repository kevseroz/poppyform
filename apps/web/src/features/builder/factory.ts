import type { Option, Question, QuestionOf, QuestionType } from '@formbloom/shared'

const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'

function randomId(prefix: 'q' | 'o') {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return `${prefix}_${Array.from(bytes, (b) => chars[b % chars.length]).join('')}`
}

export const newOption = (label = ''): Option => ({ id: randomId('o'), label })

const defaultOptions = () => [newOption('Option 1'), newOption('Option 2')]

export function newQuestion(type: QuestionType, from?: Question): Question {
  const base = {
    id: from?.id ?? randomId('q'),
    title: from?.title ?? '',
    description: from?.description ?? '',
    required: from?.required ?? false,
  }
  // Keep the choices when switching between choice types.
  const keptOptions = from && 'options' in from ? from.options : defaultOptions()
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
