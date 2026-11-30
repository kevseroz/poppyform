import { z } from 'zod'

export const formStatusSchema = z.enum(['draft', 'published', 'archived'])
export type FormStatus = z.infer<typeof formStatusSchema>

export const FORM_TITLE_MAX = 120

const title = z
  .string()
  .trim()
  .min(1, 'Give the form a title.')
  .max(FORM_TITLE_MAX, `Keep the title under ${FORM_TITLE_MAX} characters.`)

/** A form as the dashboard sees it. Questions and theme come with the builder (Aşama 3). */
export const formSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  slug: z.string(),
  status: formStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type FormSummary = z.infer<typeof formSummarySchema>

export const createFormSchema = z.object({ title: title.optional() })
export type CreateFormInput = z.infer<typeof createFormSchema>

/**
 * Partial update. Publishing is not a status change here: it creates a frozen version
 * and has its own endpoint (Aşama 4). So status can only move between draft and archived.
 */
export const updateFormSchema = z
  .object({
    title: title.optional(),
    status: z.enum(['draft', 'archived']).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Send at least one field to change.')
export type UpdateFormInput = z.infer<typeof updateFormSchema>

/** Error body for every 4xx/5xx response. */
export const apiErrorSchema = z.object({
  error: z.string(),
  issues: z.record(z.string(), z.array(z.string())).optional(),
})
export type ApiErrorBody = z.infer<typeof apiErrorSchema>
