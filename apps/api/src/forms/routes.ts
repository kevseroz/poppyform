import { Router } from 'express'
import { z } from 'zod'
import {
  createFormSchema,
  defaultTheme,
  draftContentSchema,
  emptyDraftContent,
  findTemplate,
  FORM_TITLE_MAX,
  publishProblems,
  themeSchema,
  updateFormSchema,
  type FormDetail,
  type FormSummary,
  translate,
  type Msg,
} from '@poppyform/shared'
import { currentUserId, requireAuth } from '../auth/requireAuth'
import { prisma } from '../db'
import { Prisma } from '../generated/prisma/client'
import { HttpError, parseBody } from '../http'
import { localeOf } from '../locale'
import { resultsRouter } from './results'
import { newSlug } from './slug'

const summarySelect = {
  id: true,
  title: true,
  slug: true,
  status: true,
  draftRevision: true,
  publishedRevision: true,
  createdAt: true,
  // Finished responses only; started-but-unfinished ones count in the completion rate.
  _count: { select: { responses: { where: { completedAt: { not: null } } } } },
  updatedAt: true,
} satisfies Prisma.FormSelect

type FormRow = Prisma.FormGetPayload<{ select: typeof summarySelect }>

function toSummary({ _count, ...form }: FormRow): FormSummary {
  return {
    ...form,
    responseCount: _count.responses,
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
  if (!id.success) throw new HttpError(404, 'errors.notFound')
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
formsRouter.use('/:id', resultsRouter)

formsRouter.get('/', async (req, res) => {
  const ownerId = currentUserId(req)
  const [forms, themes] = await Promise.all([
    prisma.form.findMany({
      where: { ownerId },
      select: summarySelect,
      orderBy: { updatedAt: 'desc' },
    }),
    // Only the theme, not the whole draft: a form with 100 questions shouldn't make the
    // dashboard download all of them to colour one card.
    prisma.$queryRaw<{ id: string; theme: unknown }[]>`
      SELECT id, "draftContent"->'theme' AS theme FROM "Form" WHERE "ownerId" = ${ownerId}::uuid`,
  ])
  const themeOf = new Map(themes.map((t) => [t.id, themeSchema.safeParse(t.theme).data]))
  res.json(forms.map((f) => ({ ...toSummary(f), theme: themeOf.get(f.id) ?? defaultTheme() })))
})

formsRouter.post('/', async (req, res) => {
  const input = parseBody(createFormSchema, req.body)
  // The app sends the language it's showing; the form (and its template) start in it.
  const locale = input.locale ?? localeOf(req)
  // A template id picks content from the shared list; the client never sends the content.
  const template =
    input.templateId === undefined ? undefined : findTemplate(input.templateId, locale)
  if (input.templateId !== undefined && !template) {
    throw new HttpError(400, 'errors.unknownTemplate', {
      templateId: ['errors.unknownTemplateField'],
    })
  }
  const form = await createWithSlug({
    title: input.title ?? template?.title ?? translate(locale, 'forms.untitled'),
    draftContent: structuredClone(
      template?.content ?? emptyDraftContent(locale),
    ) as Prisma.InputJsonValue,
    ownerId: currentUserId(req),
  })
  res.status(201).location(`/forms/${form.id}`).json(toSummary(form))
})

formsRouter.get('/:id', async (req, res) => {
  const form = await prisma.form.findFirst({
    where: { id: formId(req.params.id), ownerId: currentUserId(req) },
    select: {
      ...summarySelect,
      draftContent: true,
      publishedVersion: { select: { versionNumber: true, publishedAt: true } },
    },
  })
  if (!form) throw new HttpError(404, 'errors.notFound')
  const { draftContent, publishedVersion, ...summary } = form
  const body: FormDetail = {
    ...toSummary(summary),
    draftContent: readDraft(draftContent, form.id),
    liveVersion: publishedVersion && {
      versionNumber: publishedVersion.versionNumber,
      publishedAt: publishedVersion.publishedAt.toISOString(),
    },
  }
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
    if (!exists) throw new HttpError(404, 'errors.notFound')
    throw new HttpError(409, 'errors.changedElsewhere')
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
  if (!source) throw new HttpError(404, 'errors.notFound')

  // The copy is always a fresh draft with its own link, even if the original is published.
  const form = await createWithSlug({
    title: translate(localeOf(req), {
      key: 'forms.copyOf',
      values: { title: source.title },
    }).slice(0, FORM_TITLE_MAX),
    draftContent: source.draftContent as Prisma.InputJsonValue,
    ownerId,
  })
  res.status(201).location(`/forms/${form.id}`).json(toSummary(form))
})

/**
 * Publish: freeze the current draft as version N+1 and make it the one people see.
 * Everything happens in one transaction, so a half-published form can't exist.
 */
formsRouter.post('/:id/publish', async (req, res) => {
  const id = formId(req.params.id)
  const ownerId = currentUserId(req)

  try {
    const form = await prisma.$transaction(async (tx) => {
      const current = await tx.form.findFirst({
        where: { id, ownerId },
        select: { ...summarySelect, draftContent: true },
      })
      if (!current) throw new HttpError(404, 'errors.notFound')
      const { draftContent, ...summary } = current

      // Nothing new since the last publish: don't make an identical version.
      if (current.status === 'published' && current.publishedRevision === current.draftRevision) {
        return summary
      }

      const draft = draftContentSchema.safeParse(draftContent)
      if (!draft.success) throw new HttpError(400, 'errors.draftUnreadable')
      const problems = publishProblems(draft.data)
      if (problems.length) {
        const issues: Record<string, Msg[]> = {}
        for (const p of problems) (issues[p.questionId ?? 'general'] ??= []).push(p.message)
        throw new HttpError(400, 'errors.fixBeforePublish', issues)
      }

      const last = await tx.formVersion.findFirst({
        where: { formId: id },
        orderBy: { versionNumber: 'desc' },
        select: { versionNumber: true },
      })
      const version = await tx.formVersion.create({
        data: {
          formId: id,
          versionNumber: (last?.versionNumber ?? 0) + 1,
          content: draft.data as Prisma.InputJsonValue,
        },
      })
      return tx.form.update({
        where: { id },
        data: {
          status: 'published',
          publishedVersionId: version.id,
          publishedRevision: current.draftRevision,
        },
        select: summarySelect,
      })
    })
    res.json(toSummary(form))
  } catch (err) {
    // Two publishes at once both try to create version N+1; the unique index stops one.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'errors.publishing')
    }
    throw err
  }
})

/** Stop accepting responses. The versions and responses stay; publishing again reopens it. */
formsRouter.post('/:id/unpublish', async (req, res) => {
  const id = formId(req.params.id)
  const ownerId = currentUserId(req)
  const current = await prisma.form.findFirst({ where: { id, ownerId }, select: { status: true } })
  if (!current) throw new HttpError(404, 'errors.notFound')
  const form = await prisma.form.update({
    where: { id, ownerId },
    data: current.status === 'published' ? { status: 'draft' } : {},
    select: summarySelect,
  })
  res.json(toSummary(form))
})
