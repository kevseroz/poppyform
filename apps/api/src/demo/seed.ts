import { randomUUID } from 'node:crypto'
import {
  answersOnPath,
  normaliseAnswer,
  validateAnswers,
  type AnswerValue,
} from '@poppyform/shared'
import { DUMMY_HASH } from '../auth/password'
import { prisma } from '../db'
import type { Prisma } from '../generated/prisma/client'
import { newSlug } from '../forms/slug'
import { demoForms } from './forms'
import { rng } from './rng'

/** Demo accounts live this long; the nightly cleanup deletes them after that. */
export const DEMO_HOURS = 24

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/**
 * A fresh, private demo account with published forms and their responses.
 *
 * Everything is built in memory first, then written in one transaction with bulk inserts
 * (about a dozen statements for ~300 responses), so a half-made demo can never exist.
 */
export async function createDemoAccount() {
  const now = Date.now()
  const userId = randomUUID()
  const forms: Prisma.FormCreateManyInput[] = []
  const versions: Prisma.FormVersionCreateManyInput[] = []
  const responses: Prisma.ResponseCreateManyInput[] = []
  const answers: Prisma.AnswerCreateManyInput[] = []

  demoForms.forEach((demo, i) => {
    const r = rng(2026 + i)
    const formId = randomUUID()
    const versionId = randomUUID()
    const publishedAt = new Date(now - demo.ageDays * DAY)
    const content = demo.content as unknown as Prisma.InputJsonValue

    forms.push({
      id: formId,
      ownerId: userId,
      title: demo.title,
      slug: newSlug(),
      status: 'published',
      draftContent: content,
      draftRevision: 1,
      publishedRevision: 1,
      createdAt: new Date(publishedAt.getTime() - DAY),
      // The dashboard lists newest first; keep the order of demoForms.
      updatedAt: new Date(now - i * MINUTE),
    })
    versions.push({ id: versionId, formId, versionNumber: 1, content, publishedAt })

    for (let n = 0; n < demo.responses; n++) {
      const responseId = randomUUID()
      // More responses recently than at launch, like a real form being shared around.
      // The first one arrived within the last hour or two, so "Latest response" looks alive.
      const age = n === 0 ? r.int(5, 100) * MINUTE : demo.ageDays * DAY * r.next() ** 1.5
      const startedAt = new Date(Math.max(publishedAt.getTime(), now - age - 10 * MINUTE))
      const completed = n === 0 || r.chance(demo.completion)
      responses.push({
        id: responseId,
        formId,
        formVersionId: versionId,
        startedAt,
        completedAt: completed ? new Date(startedAt.getTime() + r.int(40, 420) * 1000) : null,
        meta: { device: r.chance(0.6) ? 'mobile' : 'desktop' },
      })
      // Like real submissions: unfinished responses have no answers stored.
      if (!completed) continue

      const given = answersOnPath(demo.content, demo.answer(r))
      const problems = validateAnswers(demo.content, given)
      if (Object.keys(problems).length) {
        throw new Error(`Demo answers for "${demo.title}" are invalid: ${JSON.stringify(problems)}`)
      }
      for (const [questionId, value] of Object.entries(given)) {
        answers.push({
          responseId,
          questionId,
          value: normaliseAnswer(value as AnswerValue) as Prisma.InputJsonValue,
        })
      }
    }
  })

  const [user] = await prisma.$transaction([
    prisma.user.create({
      data: {
        id: userId,
        name: 'Demo',
        // .invalid is a reserved TLD: this address can never belong to anyone.
        email: `demo-${newSlug(12)}@demo.invalid`,
        // A hash of a random password nobody knows: the only way in is the demo session.
        passwordHash: DUMMY_HASH,
        demoExpiresAt: new Date(now + DEMO_HOURS * 60 * MINUTE),
      },
      select: { id: true, name: true, email: true, demoExpiresAt: true, locale: true },
    }),
    prisma.form.createMany({ data: forms }),
    prisma.formVersion.createMany({ data: versions }),
    // A form and its live version point at each other, so the link is set after both exist.
    ...forms.map((f, i) =>
      prisma.form.update({
        where: { id: f.id! },
        data: { publishedVersionId: versions[i]!.id, updatedAt: f.updatedAt },
      }),
    ),
    prisma.response.createMany({ data: responses }),
    prisma.answer.createMany({ data: answers }),
  ])
  return user
}

/** Deletes demo accounts past their time. Forms, versions, responses and answers cascade. */
export async function deleteExpiredDemos() {
  const { count } = await prisma.user.deleteMany({
    where: { demoExpiresAt: { lt: new Date() } },
  })
  return count
}
