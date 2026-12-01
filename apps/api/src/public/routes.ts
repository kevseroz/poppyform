import { Router, type Request } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import {
  answersOnPath,
  completeResponseSchema,
  draftContentSchema,
  normaliseAnswer,
  startResponseSchema,
  validateAnswers,
  type AnswerValue,
  type PublicForm,
} from '@formbloom/shared'
import { prisma } from '../db'
import { Prisma } from '../generated/prisma/client'
import { HttpError, parseBody } from '../http'

/**
 * Endpoints for people filling in a form: no login, so they only ever see a published
 * version, and everything they send is checked against that version.
 */
export const publicRouter = Router()

/** 30 per 10 minutes per IP. One counter per route: each person makes one start and one submit. */
const limiter = () =>
  rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res
        .status(429)
        .json({ error: 'Too many submissions from your network. Try again in a few minutes.' })
    },
  })

const closed = () => new HttpError(410, 'This form isn’t accepting responses right now.')

/** The form behind a public link, if it is live. Drafts and archived forms are invisible. */
async function liveForm(slug: string) {
  const form = await prisma.form.findUnique({
    where: { slug },
    select: { id: true, title: true, slug: true, status: true, publishedVersion: true },
  })
  if (!form) throw new HttpError(404, 'Not found')
  if (form.status !== 'published' || !form.publishedVersion) throw closed()
  return { ...form, version: form.publishedVersion }
}

/** A route parameter as a string (Express can't infer it when a limiter runs first). */
const param = (req: Request, name: string) => String(req.params[name] ?? '')

function device(req: Request) {
  return /Mobi|Android|iPhone|iPad/i.test(req.get('user-agent') ?? '') ? 'mobile' : 'desktop'
}

publicRouter.get('/forms/:slug', async (req, res) => {
  const form = await liveForm(param(req, 'slug'))
  const body: PublicForm = {
    slug: form.slug,
    title: form.title,
    versionId: form.version.id,
    content: draftContentSchema.parse(form.version.content),
  }
  // A live form can change when the owner publishes again; don't let caches keep it.
  res.set('Cache-Control', 'no-store').json(body)
})

/** Called at the first answer, so unfinished responses can be counted (completion rate). */
publicRouter.post('/forms/:slug/responses', limiter(), async (req, res) => {
  const { versionId } = parseBody(startResponseSchema, req.body)
  const form = await liveForm(param(req, 'slug'))
  if (versionId !== form.version.id) {
    throw new HttpError(409, 'This form was just updated. Reload the page to get the new version.')
  }
  const response = await prisma.response.create({
    data: { formId: form.id, formVersionId: versionId, meta: { device: device(req) } },
    select: { id: true },
  })
  res.status(201).json(response)
})

publicRouter.post('/forms/:slug/responses/:id/complete', limiter(), async (req, res) => {
  const { answers, website } = parseBody(completeResponseSchema, req.body)
  const id = z.uuid().safeParse(param(req, 'id'))
  if (!id.success) throw new HttpError(404, 'Not found')

  const response = await prisma.response.findFirst({
    where: { id: id.data, form: { slug: param(req, 'slug') } },
    select: {
      completedAt: true,
      form: { select: { status: true } },
      formVersion: { select: { content: true } },
    },
  })
  if (!response) throw new HttpError(404, 'Not found')
  if (response.form.status !== 'published') throw closed()
  if (response.completedAt) throw new HttpError(409, 'These answers were already sent.')

  // Honeypot: a field people can't see. A bot filled it in; tell it "thanks" and keep nothing.
  if (website) {
    res.status(200).json({ ok: true })
    return
  }

  // Check against the version this person saw, which may be older than the live one.
  const content = draftContentSchema.parse(response.formVersion.content)
  const problems = validateAnswers(content, answers)
  if (Object.keys(problems).length) {
    throw new HttpError(400, 'Some answers need another look.', problems)
  }

  // Keep only questions this person was shown: an answer left over from a branch they backed
  // out of (go back, change an answer, take another path) is not theirs to keep.
  const kept = answersOnPath(content, answers)
  const rows = content.questions
    .filter((q) => kept[q.id] !== undefined && kept[q.id] !== null)
    .map((q) => ({
      responseId: id.data,
      questionId: q.id,
      value: normaliseAnswer(kept[q.id] as AnswerValue) as Prisma.InputJsonValue,
    }))

  // Answers and "completed" are written together. The completedAt: null condition makes a
  // double submit (two clicks, two tabs) fail cleanly instead of storing answers twice.
  await prisma.$transaction(async (tx) => {
    const done = await tx.response.updateMany({
      where: { id: id.data, completedAt: null },
      data: { completedAt: new Date() },
    })
    if (done.count === 0) throw new HttpError(409, 'These answers were already sent.')
    await tx.answer.createMany({ data: rows })
  })
  res.status(200).json({ ok: true })
})
