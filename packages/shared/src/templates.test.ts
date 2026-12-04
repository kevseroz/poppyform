import { describe, expect, it } from 'vitest'
import { publishProblems } from './answers'
import { draftContentSchema } from './content'
import { ruleWarnings } from './logic'
import { FORM_TEMPLATES, findTemplate, templatesFor } from './templates'

describe('form templates', () => {
  it.each(FORM_TEMPLATES)('$title is valid and ready to publish', (t) => {
    expect(draftContentSchema.parse(t.content)).toEqual(t.content)
    expect(publishProblems(t.content)).toEqual([])
    expect([...ruleWarnings(t.content).values()]).toEqual([])
  })

  it('have unique ids', () => {
    const ids = FORM_TEMPLATES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(findTemplate('contact-form')?.title).toBe('Contact form')
    expect(findTemplate('nope')).toBeUndefined()
  })

  it('puts the season’s templates first', () => {
    const december = templatesFor(new Date(2026, 11, 4))
    expect(december.season.map((t) => t.id)).toContain('holiday-party-rsvp')
    expect(december.rest.every((t) => !t.months?.includes(12))).toBe(true)

    const june = templatesFor(new Date(2026, 5, 1))
    expect(june.season).toEqual([])
    expect(june.rest).toHaveLength(FORM_TEMPLATES.length)
  })
})
