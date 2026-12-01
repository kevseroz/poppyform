import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AppHeader } from '@/components/AppHeader'

/** Screenshots are taken by cypress/e2e/screenshots.cy.ts against the demo account. */
const shot = (name: string) => `/case-study/${name}.png`

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-2xl font-semibold text-balance sm:text-3xl">{title}</h2>
      {children}
    </section>
  )
}

function Figure({ name, alt, caption }: { name: string; alt: string; caption: string }) {
  return (
    <figure className="flex flex-col gap-2">
      <img
        src={shot(name)}
        alt={alt}
        width={1280}
        height={800}
        loading="lazy"
        className="h-auto w-full rounded-2xl bg-surface-muted shadow-card"
      />
      <figcaption className="text-sm text-text-muted">{caption}</figcaption>
    </figure>
  )
}

const decisions: { title: string; why: string; instead: string }[] = [
  {
    title: 'One question per screen',
    why: 'It keeps attention on one thing, works well with a keyboard (Enter, letter keys) and fits a phone without scrolling. A progress bar and a back button make up for not seeing everything at once.',
    instead:
      'A classic long page: faster to scan, but it feels like paperwork, especially on a phone.',
  },
  {
    title: 'Autosave with undo, no Save button',
    why: 'Nobody should lose work to a closed tab. Edits save about a second after typing stops, and undo covers mistakes. A small indicator says “Saved” or “Saving…”.',
    instead: 'A Save button: familiar, but easy to forget.',
  },
  {
    title: 'Publishing makes a frozen copy',
    why: 'Editing a live form could break answers from people halfway through it. Each publish creates a version; every response is tied to the version that person saw, and edits stay private until the owner publishes again.',
    instead:
      'Editing the live form directly: simpler, but old answers could end up matching the wrong questions.',
  },
  {
    title: 'Logic only jumps forward',
    why: '“If they answer X, go to question 5” is easy to understand, and forward-only jumps can never trap someone in a loop. Broken rules (a deleted target, a jump backwards) are flagged and block publishing.',
    instead:
      '“Show this question if…” conditions on every question: flexible, but hard to see the whole flow.',
  },
  {
    title: 'Three colors in, every other shade worked out',
    why: 'Owners pick background, text and accent. Hint text, lines and button text are derived so they always pass contrast checks, and a warning appears when the three chosen colors don’t.',
    instead:
      'A color picker for every element: more control, and an easy way to make an unreadable form.',
  },
  {
    title: 'A chart that fits each question',
    why: 'Bars for choices, a 0–10 column chart and a score for NPS, stars for ratings, average and median for numbers, and the latest quotes for text. Each type answers a different question, so one chart type for all of them would hide something.',
    instead: 'A table of raw answers only: complete, but nobody reads 200 rows.',
  },
  {
    title: 'A warm look instead of default blue',
    why: 'Cream and terracotta, a characterful display font and soft shapes make it feel friendly and different from most SaaS tools. I compared a few directions on sketch pages before building.',
    instead: 'A neutral blue interface: safe, but forgettable.',
  },
]

export function CaseStudy() {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-14 px-4 pt-8 pb-24 sm:px-6 lg:pt-14">
        <header className="flex flex-col gap-4">
          <p className="text-sm font-semibold tracking-wide text-accent uppercase">Case study</p>
          <h1 className="font-display text-4xl leading-tight font-bold tracking-[-0.02em] text-balance sm:text-5xl">
            Formbloom: forms people enjoy filling in
          </h1>
          <p className="text-lg text-pretty text-text-muted">
            A form and survey builder, designed and built end to end: product decisions, interface,
            API, database and deployment.
          </p>
          <dl className="mt-2 grid gap-4 rounded-3xl bg-surface p-5 text-sm shadow-card sm:grid-cols-3">
            <div>
              <dt className="font-semibold">Role</dt>
              <dd className="text-text-muted">Product design and full-stack development</dd>
            </div>
            <div>
              <dt className="font-semibold">Frontend</dt>
              <dd className="text-text-muted">
                React, TypeScript, Tailwind, TanStack Query, Zustand
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Backend</dt>
              <dd className="text-text-muted">Node, Express, Prisma, PostgreSQL (Neon), Zod</dd>
            </div>
          </dl>
        </header>

        <Figure
          name="builder"
          alt="The form builder: question list on the left, live preview in the middle, settings on the right"
          caption="The builder: questions on the left, a live preview in the middle, settings on the right."
        />

        <Section title="The problem">
          <p className="text-pretty">
            Most online forms are one long page of fields. On a phone that means pinching, scrolling
            and losing your place, and many people give up halfway. The tools that do better are
            often expensive or packed with features a café owner or a meetup organizer never needs.
          </p>
          <p className="text-pretty">
            <strong>Who it’s for:</strong> small businesses collecting feedback, people running
            events, and product teams sending quick surveys. They want something that looks good
            without a designer and answers they can understand without a spreadsheet.
          </p>
        </Section>

        <Section title="Goals">
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-pretty marker:text-text-muted">
            <li>
              People filling in a form can finish quickly, on any device, with a keyboard or a
              thumb.
            </li>
            <li>Owners can build a form in minutes and never lose work.</li>
            <li>Owners understand their results at a glance and can still export everything.</li>
          </ol>
        </Section>

        <Section title="Design decisions">
          <div className="flex flex-col gap-4">
            {decisions.map((d) => (
              <article key={d.title} className="rounded-3xl bg-surface p-6 shadow-card">
                <h3 className="font-display text-lg font-semibold">{d.title}</h3>
                <p className="mt-2 text-pretty">{d.why}</p>
                <p className="mt-3 text-sm text-pretty text-text-muted">
                  <span className="font-semibold">Considered instead:</span> {d.instead}
                </p>
              </article>
            ))}
          </div>
        </Section>

        <div className="grid gap-6 sm:grid-cols-2">
          <Figure
            name="fill"
            alt="A form being filled in, one question on the screen"
            caption="Filling in a form: one question at a time."
          />
          <Figure
            name="design"
            alt="The Design tab with theme presets, color fields and a live preview"
            caption="Themes: presets, three colors, font and corners."
          />
          <Figure
            name="logic"
            alt="The Logic tab listing jump rules under each question"
            caption="Logic: jump rules, checked top to bottom."
          />
          <Figure
            name="results"
            alt="The Responses tab with summary numbers and a chart per question"
            caption="Results: a summary and a chart per question."
          />
        </div>

        <Section title="Under the hood">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-pretty marker:text-text-muted">
            <li>
              <strong>One set of rules everywhere.</strong> Question types, answer checks and the
              logic engine live in a shared package used by the browser and the server, so the error
              someone sees while filling in a form is exactly the one the server would give.
            </li>
            <li>
              <strong>Counting in the database.</strong> Results are worked out in SQL (grouping,
              medians, a window function for the latest answers), so the server sends back counts
              instead of thousands of rows.
            </li>
            <li>
              <strong>Safe by default.</strong> Passwords hashed with bcrypt, a session cookie
              scripts can’t read, rate limits on sign-in and submissions, a spam honeypot, and CSV
              exports protected against spreadsheet formulas.
            </li>
            <li>
              <strong>Tested where it matters.</strong> Unit tests for the logic engine, answer
              checks and theme contrast, plus an end-to-end test of the main flow: sign up, build,
              publish, fill in and see the answer.
            </li>
          </ul>
        </Section>

        <Section title="What I’d build next">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-pretty marker:text-text-muted">
            <li>File upload questions and a background image for themes (needs file storage).</li>
            <li>Shared workspaces, so a team can edit forms together.</li>
            <li>Email or Slack notifications for new responses.</li>
            <li>Saving partial answers, so people can come back later.</li>
          </ul>
        </Section>

        <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-surface p-6 shadow-card">
          <p className="flex-1 font-display text-lg font-semibold">Try it with sample data</p>
          <Link
            to="/"
            className="inline-flex h-11 items-center rounded-full bg-accent px-5 font-semibold text-accent-fg transition-[background-color,scale] duration-150 ease-out hover:bg-accent-hover active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Open Formbloom
          </Link>
        </div>
      </main>
    </div>
  )
}
