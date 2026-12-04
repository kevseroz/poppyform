import { z } from 'zod'
import { draftContentSchema } from './content'
import { LOCALES } from './locales'
import type { MsgKey } from './messages'
import { themeSchema } from './theme'

export const formStatusSchema = z.enum(['draft', 'published', 'archived'])
export type FormStatus = z.infer<typeof formStatusSchema>

export const FORM_TITLE_MAX = 120

const title = z
  .string()
  .trim()
  .min(1, 'fields.titleRequired' satisfies MsgKey)
  .max(FORM_TITLE_MAX, 'fields.titleTooLong' satisfies MsgKey)

/** A form as the dashboard sees it. Questions and theme come with the builder (Aşama 3). */
export const formSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  slug: z.string(),
  status: formStatusSchema,
  /** Goes up by one on every draft save. Used to detect saves from an out-of-date copy. */
  draftRevision: z.number().int(),
  /** The draftRevision that was last published, or null if never published. */
  publishedRevision: z.number().int().nullable(),
  /** Finished responses. */
  responseCount: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** The draft's theme, for the dashboard card. Only the forms list includes it. */
  theme: themeSchema.optional(),
})
export type FormSummary = z.infer<typeof formSummarySchema>

/** One form with its questions, for the builder. */
export const formDetailSchema = formSummarySchema.extend({
  draftContent: draftContentSchema,
  liveVersion: z
    .object({ versionNumber: z.number().int(), publishedAt: z.iso.datetime() })
    .nullable(),
})
export type FormDetail = z.infer<typeof formDetailSchema>

export const createFormSchema = z.object({
  title: title.optional(),
  /** Start from a template (see templates.ts) instead of a blank form. */
  templateId: z.string().max(60).optional(),
  /** The new form's language (and its template's). Defaults to the request's language. */
  locale: z.enum(LOCALES).optional(),
})
export type CreateFormInput = z.infer<typeof createFormSchema>

/**
 * Partial update. Draft saves send draftContent + baseRevision: if someone saved since
 * baseRevision (another tab), the API answers 409 instead of overwriting their work.
 * Publishing is not a status change here: it creates a frozen version
 * and has its own endpoint (Aşama 4). So status can only move between draft and archived.
 */
export const updateFormSchema = z
  .object({
    title: title.optional(),
    status: z.enum(['draft', 'archived']).optional(),
    /** The whole draft. Replaces the stored one. */
    draftContent: draftContentSchema.optional(),
    /** The draftRevision this draft was based on. Required with draftContent. */
    baseRevision: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'fields.nothingToChange' satisfies MsgKey)
  .refine((v) => (v.draftContent === undefined) === (v.baseRevision === undefined), {
    message: 'fields.draftNeedsRevision' satisfies MsgKey,
    path: ['baseRevision'],
  })
export type UpdateFormInput = z.infer<typeof updateFormSchema>

/** Error body for every 4xx/5xx response. */
export const apiErrorSchema = z.object({
  error: z.string(),
  issues: z.record(z.string(), z.array(z.string())).optional(),
})
export type ApiErrorBody = z.infer<typeof apiErrorSchema>

/** What the public fill page gets: the live version only, never the draft. */
export const publicFormSchema = z.object({
  slug: z.string(),
  title: z.string(),
  versionId: z.uuid(),
  content: draftContentSchema,
})
export type PublicForm = z.infer<typeof publicFormSchema>
