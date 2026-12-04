import { Router, type Request } from 'express'
import { z } from 'zod'
import {
  draftContentSchema,
  formatAnswer,
  OTHER_BUCKET,
  rangeSchema,
  responsesQuerySchema,
  translate,
  type DraftContent,
  type FormResultsSummary,
  type Question,
  type QuestionSummary,
  type Range,
  type ResultColumn,
  type ResponsesPage,
} from '@poppyform/shared'
import { currentUserId } from '../auth/requireAuth'
import { prisma } from '../db'
import { Prisma } from '../generated/prisma/client'
import { HttpError } from '../http'
import { localeOf } from '../locale'

/**
 * Results for the form owner: a summary made with SQL aggregation, a paged list of
 * responses, one response, and a CSV export. Mounted under /forms/:id (login required).
 */
export const resultsRouter = Router({ mergeParams: true })

const param = (req: Request, name: string) => String(req.params[name] ?? '')

async function ownedFormId(req: Request) {
  const id = z.uuid().safeParse(param(req, 'id'))
  if (!id.success) throw new HttpError(404, 'errors.notFound')
  const form = await prisma.form.findFirst({
    where: { id: id.data, ownerId: currentUserId(req) },
    select: { id: true, slug: true, title: true },
  })
  if (!form) throw new HttpError(404, 'errors.notFound')
  return form
}

function since(range: Range) {
  const days = { '7d': 7, '30d': 30, '90d': 90, all: null }[range]
  return days === null ? null : new Date(Date.now() - days * 24 * 60 * 60 * 1000)
}

// ---------------------------------------------------------------------------------------
// Questions across versions
// ---------------------------------------------------------------------------------------

type Catalog = {
  /** The latest version's questions in order, then questions only older versions had. */
  columns: ResultColumn[]
  /** The newest definition of each question (titles and option labels). */
  byId: Map<string, Question>
  /** Each version's own content, for formatting a response with the questions it saw. */
  versions: Map<string, { number: number; content: DraftContent }>
}

async function catalog(formId: string): Promise<Catalog> {
  const rows = await prisma.formVersion.findMany({
    where: { formId },
    orderBy: { versionNumber: 'desc' },
    select: { id: true, versionNumber: true, content: true },
  })
  const versions = new Map<string, { number: number; content: DraftContent }>()
  const byId = new Map<string, Question>()
  const columns: ResultColumn[] = []

  rows.forEach((v, i) => {
    const content = draftContentSchema.parse(v.content)
    versions.set(v.id, { number: v.versionNumber, content })
    for (const q of content.questions) {
      const known = byId.get(q.id)
      if (!known) {
        byId.set(q.id, q)
        columns.push({ id: q.id, title: q.title, type: q.type, removed: i > 0 })
      } else if ('options' in known && 'options' in q) {
        // An option deleted in a newer version still needs its old label for old answers.
        const missing = q.options.filter((o) => !known.options.some((k) => k.id === o.id))
        if (missing.length)
          byId.set(q.id, { ...known, options: [...known.options, ...missing] } as Question)
      }
    }
  })
  return {
    columns: [...columns.filter((c) => !c.removed), ...columns.filter((c) => c.removed)],
    byId,
    versions,
  }
}

// ---------------------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------------------

resultsRouter.get('/summary', async (req, res) => {
  const locale = localeOf(req)
  const form = await ownedFormId(req)
  const range = rangeSchema.parse(req.query.range)
  const from = since(range)
  const { columns, byId } = await catalog(form.id)

  // Only finished responses count towards answers; the date filter uses finish time.
  const completed = Prisma.sql`r."formId" = ${form.id}::uuid AND r."completedAt" IS NOT NULL
    ${from ? Prisma.sql`AND r."completedAt" >= ${from}` : Prisma.empty}`
  const ids = (types: Question['type'][]) =>
    columns.filter((c) => types.includes(c.type)).map((c) => c.id)
  const inList = (list: string[]) => (list.length ? Prisma.join(list) : Prisma.sql`NULL`)

  const bucketIds = ids(['single_choice', 'dropdown', 'yes_no', 'rating', 'date'])
  const multiIds = ids(['multiple_choice'])
  const numberIds = ids(['number', 'rating'])
  const textIds = ids(['short_text', 'long_text', 'email', 'single_choice', 'multiple_choice'])

  const [totals, answered, buckets, multi, numbers, latest] = await Promise.all([
    prisma.$queryRaw<
      {
        started: number
        completed: number
        medianSeconds: number | null
        lastCompletedAt: Date | null
      }[]
    >`
      SELECT count(*)::int AS started,
             count(r."completedAt")::int AS completed,
             percentile_cont(0.5) WITHIN GROUP (
               ORDER BY extract(epoch FROM r."completedAt" - r."startedAt")
             ) FILTER (WHERE r."completedAt" IS NOT NULL) AS "medianSeconds",
             max(r."completedAt") AS "lastCompletedAt"
      FROM "Response" r
      WHERE r."formId" = ${form.id}::uuid
        ${from ? Prisma.sql`AND r."startedAt" >= ${from}` : Prisma.empty}`,

    prisma.$queryRaw<{ q: string; n: number }[]>`
      SELECT a."questionId" AS q, count(*)::int AS n
      FROM "Answer" a JOIN "Response" r ON r.id = a."responseId"
      WHERE ${completed}
      GROUP BY 1`,

    // One bucket per distinct answer: an option id, "__other", a number, a date, true/false.
    prisma.$queryRaw<{ q: string; bucket: string; n: number }[]>`
      SELECT a."questionId" AS q,
             CASE WHEN jsonb_typeof(a.value) = 'object'
                  THEN coalesce(a.value->>'optionId', ${OTHER_BUCKET})
                  ELSE a.value #>> '{}' END AS bucket,
             count(*)::int AS n
      FROM "Answer" a JOIN "Response" r ON r.id = a."responseId"
      WHERE ${completed} AND a."questionId" IN (${inList(bucketIds)})
      GROUP BY 1, 2`,

    // Multiple choice: unnest the picked ids so each counts once per response.
    prisma.$queryRaw<{ q: string; bucket: string; n: number }[]>`
      SELECT a."questionId" AS q, picked.id AS bucket, count(*)::int AS n
      FROM "Answer" a JOIN "Response" r ON r.id = a."responseId"
      CROSS JOIN LATERAL (
        SELECT jsonb_array_elements_text(a.value->'optionIds') AS id
        UNION ALL
        SELECT ${OTHER_BUCKET} WHERE coalesce(a.value->>'other', '') <> ''
      ) picked
      WHERE ${completed} AND a."questionId" IN (${inList(multiIds)})
      GROUP BY 1, 2`,

    prisma.$queryRaw<{ q: string; average: number; median: number; min: number; max: number }[]>`
      SELECT a."questionId" AS q,
             avg((a.value #>> '{}')::numeric)::float8 AS average,
             percentile_cont(0.5) WITHIN GROUP (ORDER BY (a.value #>> '{}')::numeric)::float8 AS median,
             min((a.value #>> '{}')::numeric)::float8 AS min,
             max((a.value #>> '{}')::numeric)::float8 AS max
      FROM "Answer" a JOIN "Response" r ON r.id = a."responseId"
      WHERE ${completed} AND jsonb_typeof(a.value) = 'number' AND a."questionId" IN (${inList(numberIds)})
      GROUP BY 1`,

    // The newest 5 written answers per question (text questions, and "Other" on choices).
    prisma.$queryRaw<{ q: string; text: string; at: Date }[]>`
      SELECT q, text, at FROM (
        SELECT a."questionId" AS q,
               CASE WHEN jsonb_typeof(a.value) = 'string' THEN a.value #>> '{}'
                    ELSE a.value->>'other' END AS text,
               r."completedAt" AS at,
               row_number() OVER (PARTITION BY a."questionId" ORDER BY r."completedAt" DESC) AS rn
        FROM "Answer" a JOIN "Response" r ON r.id = a."responseId"
        WHERE ${completed} AND a."questionId" IN (${inList(textIds)})
          AND (jsonb_typeof(a.value) = 'string' OR coalesce(a.value->>'other', '') <> '')
      ) newest
      WHERE rn <= 5
      ORDER BY q, at DESC`,
  ])

  const t = totals[0]!
  const countOf = new Map(answered.map((a) => [a.q, a.n]))
  const bucketsOf = (q: string) => [...buckets, ...multi].filter((b) => b.q === q)

  const questions = columns.map((c): QuestionSummary => {
    const q = byId.get(c.id)!
    const base: QuestionSummary = { ...c, answered: countOf.get(c.id) ?? 0 }
    const written = latest
      .filter((l) => l.q === c.id)
      .map((l) => ({ text: l.text, at: l.at.toISOString() }))

    switch (q.type) {
      case 'single_choice':
      case 'multiple_choice':
      case 'dropdown': {
        const counts = new Map(bucketsOf(c.id).map((b) => [b.bucket, b.n]))
        const choices = q.options.map((o) => ({
          id: o.id,
          label: o.label,
          count: counts.get(o.id) ?? 0,
        }))
        if ('allowOther' in q && (q.allowOther || counts.has(OTHER_BUCKET))) {
          choices.push({
            id: OTHER_BUCKET,
            label: translate(locale, 'answers.other'),
            count: counts.get(OTHER_BUCKET) ?? 0,
          })
        }
        return { ...base, choices, latest: q.type === 'dropdown' ? undefined : written }
      }
      case 'yes_no': {
        const counts = new Map(bucketsOf(c.id).map((b) => [b.bucket, b.n]))
        return {
          ...base,
          choices: [
            { id: 'true', label: translate(locale, 'answers.yes'), count: counts.get('true') ?? 0 },
            {
              id: 'false',
              label: translate(locale, 'answers.no'),
              count: counts.get('false') ?? 0,
            },
          ],
        }
      }
      case 'rating': {
        const values =
          q.scale === 'stars' ? [1, 2, 3, 4, 5] : Array.from({ length: 11 }, (_, i) => i)
        const counts = new Map(bucketsOf(c.id).map((b) => [Number(b.bucket), b.n]))
        const distribution = values.map((value) => ({ value, count: counts.get(value) ?? 0 }))
        const stats = numbers.find((n) => n.q === c.id) ?? null
        let nps: QuestionSummary['nps'] = null
        if (q.scale === 'nps' && base.answered > 0) {
          const sum = (low: number, high: number) =>
            distribution
              .filter((d) => d.value >= low && d.value <= high)
              .reduce((s, d) => s + d.count, 0)
          const promoters = sum(9, 10)
          const detractors = sum(0, 6)
          nps = {
            promoters,
            passives: sum(7, 8),
            detractors,
            score: Math.round(((promoters - detractors) / base.answered) * 100),
          }
        }
        return { ...base, scale: q.scale, distribution, numbers: stats && pick(stats), nps }
      }
      case 'number': {
        const stats = numbers.find((n) => n.q === c.id)
        return { ...base, numbers: stats ? pick(stats) : null }
      }
      case 'date': {
        const top = bucketsOf(c.id)
          .sort((a, b) => b.n - a.n)
          .slice(0, 5)
        return { ...base, choices: top.map((b) => ({ id: b.bucket, label: b.bucket, count: b.n })) }
      }
      case 'short_text':
      case 'long_text':
      case 'email':
        return { ...base, latest: written }
    }
  })

  const body: FormResultsSummary = {
    range,
    totals: {
      started: t.started,
      completed: t.completed,
      completionRate: t.started ? t.completed / t.started : null,
      medianSeconds: t.medianSeconds === null ? null : Number(t.medianSeconds),
      lastCompletedAt: t.lastCompletedAt?.toISOString() ?? null,
    },
    questions,
  }
  res.json(body)
})

const pick = ({
  average,
  median,
  min,
  max,
}: {
  average: number
  median: number
  min: number
  max: number
}) => ({
  average,
  median,
  min,
  max,
})

// ---------------------------------------------------------------------------------------
// Responses: list, one, delete
// ---------------------------------------------------------------------------------------

/** Escape LIKE wildcards so a search for "50%" means the text "50%". */
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`)

resultsRouter.get('/responses', async (req, res) => {
  const locale = localeOf(req)
  const form = await ownedFormId(req)
  const { range, page, pageSize, q } = responsesQuerySchema.parse(req.query)
  const from = since(range)
  const { columns, versions, byId } = await catalog(form.id)

  // Search looks inside the stored answers (typed text, numbers, dates).
  const where = Prisma.sql`r."formId" = ${form.id}::uuid AND r."completedAt" IS NOT NULL
    ${from ? Prisma.sql`AND r."completedAt" >= ${from}` : Prisma.empty}
    ${
      q
        ? Prisma.sql`AND EXISTS (
            SELECT 1 FROM "Answer" a
            WHERE a."responseId" = r.id AND a.value::text ILIKE ${`%${likeEscape(q)}%`}
          )`
        : Prisma.empty
    }`

  // Offset pagination: the owner jumps between numbered pages of a list that rarely changes.
  const [count, page_] = await Promise.all([
    prisma.$queryRaw<
      { total: number }[]
    >`SELECT count(*)::int AS total FROM "Response" r WHERE ${where}`,
    prisma.$queryRaw<{ id: string }[]>`
      SELECT r.id FROM "Response" r WHERE ${where}
      ORDER BY r."completedAt" DESC, r.id
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ])

  const rows = await prisma.response.findMany({
    where: { id: { in: page_.map((p) => p.id) } },
    orderBy: [{ completedAt: 'desc' }, { id: 'asc' }],
    include: { answers: { select: { questionId: true, value: true } } },
  })

  const body: ResponsesPage = {
    columns,
    total: count[0]?.total ?? 0,
    page,
    pageSize,
    items: rows.map((r) => {
      const version = versions.get(r.formVersionId)
      const questionsSeen = new Map(version?.content.questions.map((x) => [x.id, x]))
      return {
        id: r.id,
        completedAt: r.completedAt!.toISOString(),
        startedAt: r.startedAt.toISOString(),
        versionNumber: version?.number ?? 0,
        device: (r.meta as { device?: string }).device ?? 'unknown',
        answers: Object.fromEntries(
          r.answers.map((a) => [
            a.questionId,
            formatAnswer(
              questionsSeen.get(a.questionId) ?? byId.get(a.questionId),
              a.value,
              locale,
            ),
          ]),
        ),
      }
    }),
  }
  res.json(body)
})

resultsRouter.delete('/responses/:rid', async (req, res) => {
  const form = await ownedFormId(req)
  const rid = z.uuid().safeParse(param(req, 'rid'))
  if (!rid.success) throw new HttpError(404, 'errors.notFound')
  const { count } = await prisma.response.deleteMany({ where: { id: rid.data, formId: form.id } })
  if (!count) throw new HttpError(404, 'errors.notFound')
  res.status(204).end()
})

// ---------------------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------------------

/**
 * One CSV field. Quotes when needed (commas, quotes, line breaks), and defuses spreadsheet
 * formulas: a cell starting with = + - @ would run as a formula in Excel ("CSV injection").
 */
export function csvField(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

resultsRouter.get('/responses.csv', async (req, res) => {
  const locale = localeOf(req)
  const form = await ownedFormId(req)
  const range = rangeSchema.parse(req.query.range)
  const from = since(range)
  const { columns, versions, byId } = await catalog(form.id)

  const stamp = new Date().toISOString().slice(0, 10)
  const filename = `${form.slug}-responses-${stamp}.csv`
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.setHeader('Cache-Control', 'no-store')

  const line = (cells: string[]) => cells.map(csvField).join(',') + '\r\n'
  // The BOM tells Excel the file is UTF-8 (otherwise ç, ş, ğ come out garbled).
  res.write(
    '﻿' +
      line([
        translate(locale, 'csv.submittedAt'),
        translate(locale, 'csv.version'),
        translate(locale, 'csv.device'),
        ...columns.map((c) =>
          c.removed
            ? translate(locale, { key: 'csv.removed', values: { title: c.title } })
            : c.title,
        ),
      ]),
  )

  // Stream in batches, so a form with 100,000 responses never sits in memory at once.
  const BATCH = 500
  let cursor: string | undefined
  for (;;) {
    const batch = await prisma.response.findMany({
      where: { formId: form.id, completedAt: from ? { not: null, gte: from } : { not: null } },
      // Oldest first; id breaks ties so the cursor is exact.
      orderBy: [{ completedAt: 'asc' }, { id: 'asc' }],
      take: BATCH,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      include: { answers: { select: { questionId: true, value: true } } },
    })
    for (const r of batch) {
      const version = versions.get(r.formVersionId)
      const seen = new Map(version?.content.questions.map((x) => [x.id, x]))
      const answers = new Map(r.answers.map((a) => [a.questionId, a.value]))
      res.write(
        line([
          r.completedAt!.toISOString().replace('T', ' ').slice(0, 19),
          String(version?.number ?? ''),
          (r.meta as { device?: string }).device ?? '',
          ...columns.map((c) =>
            formatAnswer(seen.get(c.id) ?? byId.get(c.id), answers.get(c.id), locale),
          ),
        ]),
      )
    }
    if (batch.length < BATCH) break
    cursor = batch.at(-1)!.id
  }
  res.end()
})
