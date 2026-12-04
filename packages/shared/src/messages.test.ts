import { describe, expect, it } from 'vitest'
import { loginSchema } from './auth'
import { pickLocale } from './locales'
import { msg, translate } from './messages'

describe('messages', () => {
  it('picks the language from a header or navigator.languages', () => {
    expect(pickLocale('tr-TR,tr;q=0.9,en;q=0.8')).toBe('tr')
    expect(pickLocale(['de-DE', 'en-GB'])).toBe('en')
    expect(pickLocale(['fr'])).toBe('en')
    expect(pickLocale(undefined)).toBe('en')
  })

  it('fills in values, formats numbers for the language and nests messages', () => {
    expect(translate('tr', msg('answer.tooLong', { max: 5000 }))).toBe(
      '5.000 karakterden kısa tut.',
    )
    expect(translate('en', msg('answer.tooLong', { max: 5000 }))).toBe(
      'Keep it under 5,000 characters.',
    )
    const rule = msg('publish.ruleOn', { n: 3, problem: msg('logic.backwards') })
    expect(translate('tr', rule)).toBe(
      '3. sorudaki bir mantık kuralı: Geriye atlıyor. Daha sonraki bir soru seç.',
    )
  })

  it('translates Zod messages, which are keys, and leaves other text alone', () => {
    const issue = loginSchema.safeParse({ email: 'ada@example.com', password: '' }).error!
      .issues[0]!
    expect(translate('tr', issue.message)).toBe('Şifreni gir.')
    expect(translate('tr', 'Invalid input')).toBe('Invalid input')
  })
})
