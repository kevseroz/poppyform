import { Router } from 'express'
import { z } from 'zod'
import {
  createFormSchema,
  FORM_TITLE_MAX,
  updateFormSchema,
  type FormSummary,
} from '@formbloom/shared'
import { prisma } from '../db'
import { Prisma } from '../generated/prisma/client'
import { HttpError, parseBody } from '../http'
import { newSlug } from './slug'

const summarySelect = {
  id: true,
  title: true,
  slug: true,
  status: true,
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
async function createWithSlug(data: Omit<Prisma.FormCreateInput, 'slug'>) {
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

formsRouter.get('/', async (_req, res) => {
  const forms = await prisma.form.findMany({
    select: summarySelect,
    orderBy: { updatedAt: 'desc' },
  })
  res.json(forms.map(toSummary))
})

formsRouter.post('/', async (req, res) => {
  const input = parseBody(createFormSchema, req.body)
  const form = await createWithSlug({ title: input.title })
  res.status(201).location(`/forms/${form.id}`).json(toSummary(form))
})

formsRouter.get('/:id', async (req, res) => {
  const form = await prisma.form.findUnique({
    where: { id: formId(req.params.id) },
    select: summarySelect,
  })
  if (!form) throw new HttpError(404, 'Not found')
  res.json(toSummary(form))
})

formsRouter.patch('/:id', async (req, res) => {
  const id = formId(req.params.id)
  const input = parseBody(updateFormSchema, req.body)
  const form = await prisma.form.update({ where: { id }, data: input, select: summarySelect })
  res.json(toSummary(form))
})

formsRouter.delete('/:id', async (req, res) => {
  await prisma.form.delete({ where: { id: formId(req.params.id) } })
  res.status(204).end()
})

formsRouter.post('/:id/duplicate', async (req, res) => {
  const source = await prisma.form.findUnique({ where: { id: formId(req.params.id) } })
  if (!source) throw new HttpError(404, 'Not found')

  // The copy is always a fresh draft with its own link, even if the original is published.
  const form = await createWithSlug({
    title: `Copy of ${source.title}`.slice(0, FORM_TITLE_MAX),
    theme: source.theme as Prisma.InputJsonValue,
    draftContent: source.draftContent as Prisma.InputJsonValue,
  })
  res.status(201).location(`/forms/${form.id}`).json(toSummary(form))
})
