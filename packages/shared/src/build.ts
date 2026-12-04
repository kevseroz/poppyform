import { screensFor, type DraftContent, type Question, type QuestionOf, type Rule } from './content'
import { DEFAULT_LOCALE, type Locale } from './locales'
import { THEME_PRESETS, type Theme } from './theme'

/**
 * Short builders for writing whole forms in code: the demo account's forms and the
 * templates. Each fills in every field its question type needs. `id` must be 4–16
 * lowercase letters or digits; option ids are made from it.
 */

const base = (id: string, title: string, required: boolean, description = '') => ({
  id: `q_${id}`,
  title,
  description,
  required,
})
const opts = (key: string, labels: string[]) =>
  labels.map((label, i) => ({ id: `o_${key}${String.fromCharCode(97 + i)}`, label }))

type Extra<T extends Question['type']> = Partial<Omit<QuestionOf<T>, 'id' | 'type' | 'title'>>

export const shortText = (
  id: string,
  title: string,
  extra: Extra<'short_text'> = {},
): QuestionOf<'short_text'> => ({
  ...base(id, title, true),
  type: 'short_text',
  placeholder: '',
  maxLength: null,
  ...extra,
})
export const longText = (
  id: string,
  title: string,
  extra: Extra<'long_text'> = {},
): QuestionOf<'long_text'> => ({
  ...base(id, title, true),
  type: 'long_text',
  placeholder: '',
  maxLength: null,
  ...extra,
})
export const email = (
  id: string,
  title: string,
  extra: Extra<'email'> = {},
): QuestionOf<'email'> => ({
  ...base(id, title, true),
  type: 'email',
  placeholder: '',
  ...extra,
})
export const number = (
  id: string,
  title: string,
  extra: Extra<'number'> = {},
): QuestionOf<'number'> => ({
  ...base(id, title, true),
  type: 'number',
  min: null,
  max: null,
  integer: false,
  ...extra,
})
export const single = (
  id: string,
  title: string,
  labels: string[],
  extra: Extra<'single_choice'> = {},
): QuestionOf<'single_choice'> => ({
  ...base(id, title, true),
  type: 'single_choice',
  options: opts(id, labels),
  allowOther: false,
  shuffle: false,
  ...extra,
})
export const multi = (
  id: string,
  title: string,
  labels: string[],
  extra: Extra<'multiple_choice'> = {},
): QuestionOf<'multiple_choice'> => ({
  ...base(id, title, true),
  type: 'multiple_choice',
  options: opts(id, labels),
  allowOther: false,
  shuffle: false,
  minSelected: null,
  maxSelected: null,
  ...extra,
})
export const dropdown = (
  id: string,
  title: string,
  labels: string[],
  extra: Extra<'dropdown'> = {},
): QuestionOf<'dropdown'> => ({
  ...base(id, title, true),
  type: 'dropdown',
  options: opts(id, labels),
  ...extra,
})
export const rating = (
  id: string,
  title: string,
  scale: 'stars' | 'nps',
  extra: Extra<'rating'> = {},
): QuestionOf<'rating'> => ({
  ...base(id, title, true),
  type: 'rating',
  scale,
  lowLabel: '',
  highLabel: '',
  ...extra,
})
export const date = (id: string, title: string, extra: Extra<'date'> = {}): QuestionOf<'date'> => ({
  ...base(id, title, true),
  type: 'date',
  ...extra,
})
export const yesNo = (
  id: string,
  title: string,
  extra: Extra<'yes_no'> = {},
): QuestionOf<'yes_no'> => ({
  ...base(id, title, true),
  type: 'yes_no',
  ...extra,
})

/** "After `questionId`: if its answer <operator> <value>, go to `jumpTo`." */
export const rule = (
  id: string,
  questionId: string,
  when: Omit<Rule['when'], 'questionId'>,
  jumpTo: string,
): Rule => ({ id: `r_${id}`, when: { questionId, ...when }, then: { jumpTo } })

export const presetTheme = (id: string): Theme => {
  const preset = THEME_PRESETS.find((p) => p.id === id)
  if (!preset) throw new Error(`Unknown theme preset: ${id}`)
  return structuredClone(preset.theme)
}

/** A whole draft: questions, rules, a theme preset and any screen text that differs. */
export const formContent = (
  questions: Question[],
  rules: Rule[],
  themeId: string,
  screens: {
    welcome?: Partial<DraftContent['screens']['welcome']>
    thankYou?: DraftContent['screens']['thankYou']
  } = {},
  locale: Locale = DEFAULT_LOCALE,
): DraftContent => ({
  questions,
  rules,
  screens: {
    welcome: { ...screensFor(locale).welcome, ...screens.welcome },
    thankYou: { ...(screens.thankYou ?? screensFor(locale).thankYou) },
  },
  theme: presetTheme(themeId),
  locale,
})
