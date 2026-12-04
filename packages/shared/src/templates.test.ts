import { describe, expect, it } from 'vitest'
import { publishProblems } from './answers'
import { draftContentSchema } from './content'
import { LOCALES } from './locales'
import { ruleWarnings } from './logic'
import { findTemplate, formTemplates, templatesFor } from './templates'

describe('form templates', () => {
  const all = LOCALES.flatMap((locale) => formTemplates(locale).map((t) => ({ locale, ...t })))

  it.each(all)('$locale: $title is valid and ready to publish', (t) => {
    expect(draftContentSchema.parse(t.content)).toEqual(t.content)
    expect(t.content.locale).toBe(t.locale)
    expect(publishProblems(t.content)).toEqual([])
    expect([...ruleWarnings(t.content).values()]).toEqual([])
  })

  it('have unique ids, the same in every language', () => {
    const ids = formTemplates('en').map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    const shape = (locale: (typeof LOCALES)[number]) =>
      formTemplates(locale).map((t) => [t.id, t.content.questions.map((q) => q.id)])
    for (const locale of LOCALES) expect(shape(locale)).toEqual(shape('en'))
    expect(findTemplate('contact-form')?.title).toBe('Contact form')
    expect(findTemplate('contact-form', 'tr')?.title).toBe('İletişim formu')
    expect(findTemplate('nope')).toBeUndefined()
  })

  it('puts the season’s templates first', () => {
    const december = templatesFor(new Date(2026, 11, 4))
    expect(december.season.map((t) => t.id)).toContain('holiday-party-rsvp')
    expect(december.rest.every((t) => !t.months?.includes(12))).toBe(true)

    const june = templatesFor(new Date(2026, 5, 1), 'tr')
    expect(june.season).toEqual([])
    expect(june.rest).toHaveLength(formTemplates('tr').length)
  })
})
