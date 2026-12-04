import { describe, expect, it } from 'vitest'
import { emptyDraftContent, type Question } from './content'
import { publishProblems, validateAnswer } from './answers'
import { translate } from './messages'

/** The check's message in English, as the tests read it. */
const v = (q: Question, value: unknown) => {
  const m = validateAnswer(q, value)
  return m && translate('en', m)
}

const base = { id: 'q_aaaa', title: 'T', description: '', required: true }
const opts = [
  { id: 'o_aaaa', label: 'A' },
  { id: 'o_bbbb', label: 'B' },
  { id: 'o_cccc', label: 'C' },
]
const num = { ...base, type: 'number', min: 1, max: 10, integer: true } as const
const sc = {
  ...base,
  type: 'single_choice',
  options: opts,
  allowOther: false,
  shuffle: false,
} as const
const mc = {
  ...base,
  type: 'multiple_choice',
  options: opts,
  allowOther: true,
  shuffle: false,
  minSelected: 2,
  maxSelected: 2,
} as const
const stars = { ...base, type: 'rating', scale: 'stars', lowLabel: '', highLabel: '' } as const

describe('validateAnswer', () => {
  it('required empty text', () =>
    expect(v({ ...base, type: 'short_text', placeholder: '', maxLength: null }, '   ')).toEqual(
      'This question needs an answer.',
    ))
  it('optional empty is fine', () =>
    expect(
      v(
        { ...base, required: false, type: 'short_text', placeholder: '', maxLength: null },
        undefined,
      ),
    ).toEqual(null))
  it('text over max length', () =>
    expect(v({ ...base, type: 'short_text', placeholder: '', maxLength: 3 }, 'abcd')).toEqual(
      'Keep it under 3 characters.',
    ))
  it('email ok', () =>
    expect(v({ ...base, type: 'email', placeholder: '' }, ' ada@example.com ')).toEqual(null))
  it('email bad', () =>
    expect(v({ ...base, type: 'email', placeholder: '' }, 'ada.example.com')).toEqual(
      'Enter an email like name@example.com.',
    ))
  it('number ok', () => expect(v(num, 7)).toEqual(null))
  it('number decimal when integer', () => expect(v(num, 2.5)).toEqual('Enter a whole number.'))
  it('number under min', () => expect(v(num, 0)).toEqual('Enter 1 or more.'))
  it('number as string rejected', () => expect(v(num, '7')).toEqual('Enter a number.'))
  it('single ok', () => expect(v(sc, { optionId: 'o_bbbb' })).toEqual(null))
  it('single unknown option', () =>
    expect(v(sc, { optionId: 'o_zzzz' })).toEqual('Pick one of the options.'))
  it('single other when not allowed', () =>
    expect(v(sc, { other: 'x' })).toEqual('Pick one of the options.'))
  it('single other allowed', () =>
    expect(v({ ...sc, allowOther: true }, { other: 'Podcast' })).toEqual(null))
  it('single other empty = empty', () =>
    expect(v({ ...sc, allowOther: true }, { other: '  ' })).toEqual(
      'This question needs an answer.',
    ))
  it('multiple exactly 2', () => expect(v(mc, { optionIds: ['o_aaaa', 'o_cccc'] })).toEqual(null))
  it('multiple other counts', () =>
    expect(v(mc, { optionIds: ['o_aaaa'], other: 'X' })).toEqual(null))
  it('multiple too few', () =>
    expect(v(mc, { optionIds: ['o_aaaa'] })).toEqual('Choose at least 2.'))
  it('multiple too many', () =>
    expect(v(mc, { optionIds: ['o_aaaa', 'o_bbbb', 'o_cccc'] })).toEqual('Choose at most 2.'))
  it('multiple duplicate ids', () =>
    expect(v(mc, { optionIds: ['o_aaaa', 'o_aaaa'] })).toEqual('Pick each option once.'))
  it('multiple none = empty', () =>
    expect(v(mc, { optionIds: [] })).toEqual('This question needs an answer.'))
  it('dropdown ok', () =>
    expect(v({ ...base, type: 'dropdown', options: opts }, 'o_cccc')).toEqual(null))
  it('stars 5 ok', () => expect(v(stars, 5)).toEqual(null))
  it('stars 0 rejected', () => expect(v(stars, 0)).toEqual('Pick a score from 1 to 5.'))
  it('nps 0 ok', () => expect(v({ ...stars, scale: 'nps' }, 0)).toEqual(null))
  it('nps 11 rejected', () =>
    expect(v({ ...stars, scale: 'nps' }, 11)).toEqual('Pick a score from 0 to 10.'))
  it('date ok', () => expect(v({ ...base, type: 'date' }, '2026-11-30')).toEqual(null))
  it('date Feb 31 rejected', () =>
    expect(v({ ...base, type: 'date' }, '2026-02-31')).toEqual('Pick a real date.'))
  it('yes/no false is an answer', () => expect(v({ ...base, type: 'yes_no' }, false)).toEqual(null))
  it('yes/no string rejected', () =>
    expect(v({ ...base, type: 'yes_no' }, 'yes')).toEqual('Pick yes or no.'))
})

describe('publishProblems', () => {
  it('publish: empty form', () =>
    expect(publishProblems(emptyDraftContent()).map((p) => translate('en', p.message))).toEqual([
      'Add at least one question.',
    ]))
  it('publish: no title + same option', () => {
    const draft = emptyDraftContent()
    const q: Question = {
      ...sc,
      title: ' ',
      options: [
        { id: 'o_aaaa', label: 'A' },
        { id: 'o_bbbb', label: ' a ' },
      ],
    }
    draft.questions.push(q)
    expect(publishProblems(draft).map((p) => translate('en', p.message))).toEqual([
      'Question 1 needs a title.',
      'Question 1 has the same option twice.',
    ])
  })
})
