import { Router } from 'express'
import { z } from 'zod'
import {
  createFormSchema,
  draftContentSchema,
  emptyDraftContent,
  FORM_TITLE_MAX,
  updateFormSchema,
  type FormDetail,
  type FormSummary,
} from '@formbloom/shared'
import { currentUserId, requireAuth } from '../auth/requireAuth'
import { prisma } from '../db'
import { Prisma } from '../generated/prisma/client'
import { HttpError, parseBody } from '../http'
import { newSlug } from './slug'

const summarySelect = {
  id: true,
  title: true,
  slug: true,
  status: true,
  draftRevision: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.FormSelect

type FormRow = Prisma.FormGetPayload<{ select: typeof summarySelect }>

function toSummary(form: FormRow): FormSummary {
  return {
    ...form,
    createdAt: form.createdAt.toISOString(),
    updatedAt: form.updatedAt.toISOString(),
  }
}

/**
 * Stored JSON is parsed again on the way out: it fills in defaults for fields added later
 * (e.g. screens) and guarantees the builder never receives something it can't render.
 */
function readDraft(raw: unknown, formIdForLog: string) {
  const parsed = draftContentSchema.safeParse(raw)
  if (parsed.success) return parsed.data
  console.error(`Form ${formIdForLog} has an unreadable draft`, parsed.error.issues)
  return emptyDraftContent()
}

/** A malformed id can't match any row, so it is a 404 like any other unknown id. */
function formId(raw: string) {
  const id = z.uuid().safeParse(raw)
  if (!id.success) throw new HttpError(404, 'Not found')
  return id.data
}

/**
 * Insert with a fresh random slug. A collision is astronomically unlikely, but the unique
 * index is the real guarantee, so retry a few times instead of checking first (no race).
 */
async function createWithSlug(data: Omit<Prisma.FormUncheckedCreateInput, 'slug'>) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.form.create({ data: { ...data, slug: newSlug() }, select: summarySelect })
    } catch (err) {
      const slugTaken = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'
      if (!slugTaken || attempt >= 2) throw err
    }
  }
}

export const formsRouter = Router()

// Every forms route needs a logged-in user, and every query is limited to their forms.
// Someone else's form gets the same 404 as a form that doesn't exist, so ids can't be probed.
formsRouter.use(requireAuth)

formsRouter.get('/', async (req, res) => {
  const forms = await prisma.form.findMany({
    where: { ownerId: currentUserId(req) },
    select: summarySelect,
    orderBy: { updatedAt: 'desc' },
  })
  res.json(forms.map(toSummary))
})

formsRouter.post('/', async (req, res) => {
  const input = parseBody(createFormSchema, req.body)
  const form = await createWithSlug({ title: input.title, ownerId: currentUserId(req) })
  res.status(201).location(`/forms/${form.id}`).json(toSummary(form))
})

formsRouter.get('/:id', async (req, res) => {
  const form = await prisma.form.findFirst({
    where: { id: formId(req.params.id), ownerId: currentUserId(req) },
    select: { ...summarySelect, draftContent: true },
  })
  if (!form) throw new HttpError(404, 'Not found')
  const { draftContent, ...summary } = form
  const body: FormDetail = { ...toSummary(summary), draftContent: readDraft(draftContent, form.id) }
  res.json(body)
})

formsRouter.patch('/:id', async (req, res) => {
  const id = formId(req.params.id)
  const ownerId = currentUserId(req)
  const { draftContent, baseRevision, ...fields } = parseBody(updateFormSchema, req.body)

  if (draftContent === undefined) {
    const form = await prisma.form.update({
      where: { id, ownerId },
      data: fields,
      select: summarySelect,
    })
    res.json(toSummary(form))
    return
  }

  // Optimistic concurrency: the UPDATE only matches if nobody saved since baseRevision.
  // The check and the write are one SQL statement, so two saves can't both pass.
  try {
    const form = await prisma.form.update({
      where: { id, ownerId, draftRevision: baseRevision },
      // Validated by draftContentSchema above; Prisma just needs it typed as JSON.
      data: {
        ...fields,
        draftContent: draftContent as Prisma.InputJsonValue,
        draftRevision: { increment: 1 },
      },
      select: summarySelect,
    })
    res.json(toSummary(form))
  } catch (err) {
    if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')) throw err
    const exists = await prisma.form.findFirst({ where: { id, ownerId }, select: { id: true } })
    if (!exists) throw new HttpError(404, 'Not found')
    throw new HttpError(
      409,
      'This form was changed somewhere else (another tab?). Reload to get the latest version.',
    )
  }
})

formsRouter.delete('/:id', async (req, res) => {
  await prisma.form.delete({
    where: { id: formId(req.params.id), ownerId: currentUserId(req) },
  })
  res.status(204).end()
})

formsRouter.post('/:id/duplicate', async (req, res) => {
  const ownerId = currentUserId(req)
  const source = await prisma.form.findFirst({
    where: { id: formId(req.params.id), ownerId },
  })
  if (!source) throw new HttpError(404, 'Not found')

  // The copy is always a fresh draft with its own link, even if the original is published.
  const form = await createWithSlug({
    title: `Copy of ${source.title}`.slice(0, FORM_TITLE_MAX),
    theme: source.theme as Prisma.InputJsonValue,
    draftContent: source.draftContent as Prisma.InputJsonValue,
    ownerId,
  })
  res.status(201).location(`/forms/${form.id}`).json(toSummary(form))
})
