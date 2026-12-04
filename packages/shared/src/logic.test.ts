import { describe, expect, it } from 'vitest'
import { publishProblems, validateAnswers } from './answers'
import { emptyDraftContent, END, type DraftContent, type Question, type Rule } from './content'
import { answersOnPath, matches, nextIndex, pathFor, ruleProblems, ruleWarnings } from './logic'
import { msg, translate, type Msg } from './messages'

const en = (m: Msg) => translate('en', m)

const base = { description: '', required: true }
const opts = [
  { id: 'o_fr01', label: 'A friend' },
  { id: 'o_so01', label: 'Social media' },
]

const q = {
  source: {
    ...base,
    id: 'q_src1',
    title: 'How did you hear about us?',
    type: 'single_choice',
    options: opts,
    allowOther: true,
    shuffle: false,
  },
  friend: {
    ...base,
    id: 'q_fri1',
    title: 'What is your friend’s name?',
    type: 'short_text',
    placeholder: '',
    maxLength: null,
  },
  nps: {
    ...base,
    id: 'q_nps1',
    title: 'Would you recommend us?',
    type: 'rating',
    scale: 'nps',
    lowLabel: '',
    highLabel: '',
  },
  why: {
    ...base,
    id: 'q_why1',
    title: 'What went wrong?',
    type: 'long_text',
    placeholder: '',
    maxLength: null,
  },
  email: {
    ...base,
    required: false,
    id: 'q_eml1',
    title: 'Your email?',
    type: 'email',
    placeholder: '',
  },
} satisfies Record<string, Question>

let n = 0
const rule = (
  questionId: string,
  operator: Rule['when']['operator'],
  value: Rule['when']['value'],
  jumpTo: string,
): Rule => ({
  id: `r_test${n++}`,
  when: { questionId, operator, value },
  then: { jumpTo },
})

/** source → friend → nps → why → email, with jumps:
 *  "social media" skips the friend question; NPS ≥ 9 skips "what went wrong". */
function form(rules?: Rule[]): DraftContent {
  return {
    ...emptyDraftContent(),
    questions: [q.source, q.friend, q.nps, q.why, q.email],
    rules: rules ?? [rule('q_src1', 'is', 'o_so01', 'q_nps1'), rule('q_nps1', 'gte', 9, 'q_eml1')],
  }
}

describe('matches', () => {
  const r = (op: Rule['when']['operator'], value: Rule['when']['value']) =>
    rule('x', op, value, END)

  it('choice: is / is not, and "Other" is never an option id', () => {
    expect(matches(q.source, r('is', 'o_fr01'), { optionId: 'o_fr01' })).toBe(true)
    expect(matches(q.source, r('is', 'o_fr01'), { other: 'Podcast' })).toBe(false)
    expect(matches(q.source, r('is_not', 'o_fr01'), { other: 'Podcast' })).toBe(true)
  })

  it('numbers compare, and an unanswered question matches nothing but "is skipped"', () => {
    expect(matches(q.nps, r('gte', 9), 9)).toBe(true)
    expect(matches(q.nps, r('lt', 7), 6)).toBe(true)
    expect(matches(q.nps, r('neq', 5), undefined)).toBe(false)
    expect(matches(q.nps, r('skipped', null), undefined)).toBe(true)
    expect(matches(q.nps, r('answered', null), 0)).toBe(true)
  })

  it('text ignores case and surrounding spaces', () => {
    expect(matches(q.friend, r('is', 'ada'), '  Ada ')).toBe(true)
    expect(matches(q.friend, r('contains', 'LOVE'), 'I love it')).toBe(true)
  })

  it('multiple choice: includes / doesn’t include', () => {
    const mc: Question = {
      ...base,
      id: 'q_mc01',
      title: 'x',
      type: 'multiple_choice',
      options: opts,
      allowOther: false,
      shuffle: false,
      minSelected: null,
      maxSelected: null,
    }
    expect(matches(mc, r('includes', 'o_so01'), { optionIds: ['o_fr01', 'o_so01'] })).toBe(true)
    expect(matches(mc, r('not_includes', 'o_so01'), { optionIds: ['o_fr01'] })).toBe(true)
  })

  it('dates compare in calendar order', () => {
    const d: Question = { ...base, id: 'q_dat1', title: 'x', type: 'date' }
    expect(matches(d, r('before', '2026-12-01'), '2026-11-30')).toBe(true)
    expect(matches(d, r('after', '2026-12-01'), '2026-11-30')).toBe(false)
  })
})

describe('nextIndex and pathFor', () => {
  it('goes to the next question when no rule matches', () => {
    expect(nextIndex(form(), 0, { q_src1: { optionId: 'o_fr01' } })).toBe(1)
  })

  it('follows a matching rule', () => {
    expect(nextIndex(form(), 0, { q_src1: { optionId: 'o_so01' } })).toBe(2)
  })

  it('first matching rule wins', () => {
    const content = form([rule('q_nps1', 'gte', 5, 'q_why1'), rule('q_nps1', 'gte', 9, END)])
    expect(nextIndex(content, 2, { q_nps1: 10 })).toBe(3)
  })

  it('a jump to the end returns questions.length', () => {
    const content = form([rule('q_src1', 'is', 'o_fr01', END)])
    expect(nextIndex(content, 0, { q_src1: { optionId: 'o_fr01' } })).toBe(5)
  })

  it('builds the path a person actually walks', () => {
    expect(pathFor(form(), { q_src1: { optionId: 'o_so01' }, q_nps1: 10 })).toEqual([
      'q_src1',
      'q_nps1',
      'q_eml1',
    ])
    expect(pathFor(form(), { q_src1: { optionId: 'o_fr01' }, q_nps1: 3 })).toEqual([
      'q_src1',
      'q_fri1',
      'q_nps1',
      'q_why1',
      'q_eml1',
    ])
  })

  it('ignores broken rules instead of following them', () => {
    const content = form([rule('q_nps1', 'gte', 9, 'q_src1')]) // backwards
    expect(pathFor(content, { q_nps1: 10 })).toEqual([
      'q_src1',
      'q_fri1',
      'q_nps1',
      'q_why1',
      'q_eml1',
    ])
  })
})

describe('ruleProblems', () => {
  it('flags backward jumps, deleted targets, deleted options and type changes', () => {
    const content = form([
      rule('q_nps1', 'gte', 9, 'q_src1'),
      rule('q_src1', 'is', 'o_fr01', 'q_gone'),
      rule('q_src1', 'is', 'o_gone', END),
      rule('q_nps1', 'contains', 'x', END),
      rule('q_gone', 'answered', null, END),
      rule('q_src1', 'is', 'o_fr01', 'q_nps1'),
    ])
    expect([...ruleProblems(content).values()].map(en)).toEqual([
      'It jumps backwards. Pick a later question.',
      'The question it jumps to was deleted.',
      'Pick an option (the one it used was deleted).',
      'The question’s type changed. Pick the condition again.',
      'Its question was deleted.',
    ])
  })

  it('blocks publishing while a rule is broken', () => {
    const problems = publishProblems(form([rule('q_nps1', 'gte', 9, 'q_src1')]))
    expect(problems.map((p) => en(p.message))).toEqual([
      'A logic rule on question 3: It jumps backwards. Pick a later question.',
    ])
  })
})

describe('ruleWarnings', () => {
  it('warns about a rule that jumps to the next question anyway, e.g. after a reorder', () => {
    const skipWhy = rule('q_nps1', 'gte', 9, 'q_eml1')
    expect(ruleWarnings(form([skipWhy])).size).toBe(0)

    // Move "Your email?" up to right after the NPS question: the jump now skips nothing.
    const moved = form([skipWhy])
    moved.questions = [q.source, q.friend, q.nps, q.email, q.why]
    expect(en(ruleWarnings(moved).get(skipWhy.id)!)).toMatch(/question 4 comes right after anyway/)
    expect(publishProblems(moved)).toEqual([]) // a warning, not a blocker
  })

  it('ignores broken rules (those are problems) and flags a jump to the end from the last question', () => {
    const backwards = rule('q_nps1', 'gte', 9, 'q_src1')
    expect(ruleWarnings(form([backwards])).size).toBe(0)
    const toEnd = rule('q_eml1', 'answered', null, END)
    expect(en(ruleWarnings(form([toEnd])).get(toEnd.id)!)).toMatch(/form ends/)
  })
})

describe('validating a submission along the path', () => {
  it('a required question the logic skipped is not required', () => {
    const answers = { q_src1: { optionId: 'o_so01' }, q_nps1: 10 }
    expect(validateAnswers(form(), answers)).toEqual({})
  })

  it('a required question on the path still is', () => {
    const answers = { q_src1: { optionId: 'o_fr01' }, q_nps1: 3 }
    expect(validateAnswers(form(), answers)).toEqual({
      q_fri1: [msg('answer.required')],
      q_why1: [msg('answer.required')],
    })
  })

  it('drops answers to questions that were skipped (e.g. after going back and changing an answer)', () => {
    const answers = {
      q_src1: { optionId: 'o_so01' },
      q_fri1: 'Ada',
      q_nps1: 10,
      q_why1: 'old text',
    }
    expect(Object.keys(answersOnPath(form(), answers))).toEqual(['q_src1', 'q_nps1'])
  })
})
