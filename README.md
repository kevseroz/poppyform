# Poppyform

Forms people enjoy filling in. Build one-question-at-a-time forms and surveys, add logic that skips questions that don't apply, give them your own look, share a link or QR code, and read the answers on clear charts.

**Live:** [www.poppyform.com](https://www.poppyform.com) · **Demo:** one click on the landing page, no sign-up · **Case study:** [docs/case-study.md](docs/case-study.md)

![The form builder: question list, live preview and settings](docs/screenshots/builder.png)

## Features

- **Builder:** 10 question types, drag to reorder, live desktop/phone preview, autosave with undo and redo.
- **Templates:** 10 ready-made forms (questions, logic, theme) in every language, with the season's ones first, e.g. a holiday party RSVP and a year-end check-in in December.
- **Logic:** "if the answer is X, go to question 5" rules. They only jump forward, and broken rules block publishing.
- **Themes:** 12 presets (six named after flowers), or your own background, text and accent colors, font, corners and background style. Softer shades are derived and checked for contrast.
- **Publishing with versions:** each publish freezes a copy. Edits stay private until you publish again, and every response keeps the version it answered.
- **Fill page:** one question per screen, keyboard shortcuts, progress along the person's own path, spam honeypot.
- **Results:** totals, completion rate, median time, a chart per question (NPS included), a searchable response list and CSV export.
- **Languages:** the app in English, Turkish, Spanish and Arabic (right to left), picked from a menu or the browser and saved on the account. Each form has its own language for the people filling it in, and every template exists in each language.
- **Privacy:** no analytics or tracking, a Privacy and Terms page, and owners can delete their account with everything in it.
- **Demo accounts:** "Try the demo" creates a private account with 4 sample forms and ~300 responses. It is deleted after 24 hours by a nightly job.

| Fill page (phone)                                                | Results                                                    | Themes                                         |
| ---------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| ![Filling in a form on a phone](docs/screenshots/fill-phone.png) | ![Results with an NPS chart](docs/screenshots/results.png) | ![The Design tab](docs/screenshots/design.png) |

## Stack

- **Web:** React 19, Vite, TypeScript, Tailwind CSS 4, React Router, TanStack Query, Zustand, dnd-kit, Motion, Radix Select, react-i18next
- **API:** Node.js, Express 5, TypeScript, Zod, Prisma 7 with node-postgres
- **Database:** PostgreSQL on Neon
- **Shared package:** Zod schemas, the answer checks, the logic engine and their messages in each language, used by both the browser and the API
- **Tests:** Vitest (unit), Cypress (end to end)
- **Hosting:** Vercel (web), Render (API), Neon (database), GitHub Actions (CI and the nightly demo cleanup)

## Architecture

```
apps/web ──(/api/* rewrite on Vercel, Vite proxy locally)──► apps/api ──► Neon Postgres
    │                                                            │
    └──────────── both import packages/shared ───────────────────┘
```

- **One origin.** The browser only talks to the website; `/api/*` is forwarded to the API. The session cookie is first-party, `httpOnly` and `SameSite=Lax`.
- **Shared rules.** Question types, answer validation and the logic engine live in `packages/shared`. The error someone sees while filling in a form is the one the server would give.
- **Messages by key.** Checks return a message key with values, not a sentence; the browser shows it in the app's language and the API translates it for the `Accept-Language` it receives.
- **Drafts and versions.** `Form.draftContent` (questions, rules, screens, theme) is saved whole, with a revision number for conflict detection (409). Publishing copies it into a `FormVersion`; `Response` rows point at the version they answered.
- **Results in SQL.** Counts, medians, choice buckets and "latest 5 answers" are computed with `GROUP BY`, `percentile_cont` and window functions, so the API returns numbers instead of rows. CSV export streams in batches.

More detail, including the alternatives considered at each step, is in [docs/notes.md](docs/notes.md).

```
apps/web          React app
apps/api          Express API, Prisma schema and migrations, demo seeding
packages/shared   Schemas, answer checks, logic engine, messages, theme colors (+ unit tests)
cypress/          End-to-end test and the screenshot script
docs/             Notes, design decisions, deploy guide, screenshots
```

## Run locally

Requires Node 22.

```bash
npm install
neon env pull        # writes DATABASE_URL and DATABASE_URL_UNPOOLED to .env.local (needs `neon login`)
echo "JWT_SECRET=$(openssl rand -base64 48)" > apps/api/.env
npm run dev
```

The web app runs on http://localhost:5173 and the API on http://localhost:4000. The API uses Neon's pooled `DATABASE_URL`; Prisma migrations use the direct `DATABASE_URL_UNPOOLED`.

## Tests

```bash
npm test           # unit tests: logic engine, answer checks, theme contrast
npm run test:e2e   # Cypress, with `npm run dev` running: sign up → build → publish → fill in → see the answer
```

The end-to-end test runs against the real database and deletes the account it creates. `npm run screenshots` regenerates the README and case study images from a fresh demo account.

## Deploy

See [docs/deploy.md](docs/deploy.md): GitHub, then the API on Render (`render.yaml`), then the website on Vercel (`apps/web/vercel.json`).

## API

| Request                                           | What it does                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `GET /health`                                     | API and database status                                                                                      |
| `POST /auth/register`                             | Create an account and log in                                                                                 |
| `POST /auth/login`                                | Log in                                                                                                       |
| `POST /auth/logout`                               | Log out                                                                                                      |
| `GET /auth/me`                                    | The logged-in user                                                                                           |
| `PATCH /auth/me`                                  | Change account settings: the language (`{ "locale": "tr" }`)                                                 |
| `DELETE /auth/me`                                 | Delete the account and all its forms and responses (asks for the password; not for demo accounts)            |
| `POST /auth/demo`                                 | Create a private demo account with sample data and log in (5 per hour per IP)                                |
| `GET /forms`                                      | List forms, newest edit first                                                                                |
| `POST /forms`                                     | Create a form, blank or from a `templateId`                                                                  |
| `GET /forms/:id`                                  | One form with its draft questions                                                                            |
| `PATCH /forms/:id`                                | Rename, archive or restore; or save the draft (`draftContent` + `baseRevision`, 409 if it changed elsewhere) |
| `DELETE /forms/:id`                               | Delete for good                                                                                              |
| `POST /forms/:id/duplicate`                       | Copy as a new draft                                                                                          |
| `POST /forms/:id/publish`                         | Freeze the draft as a new version and make it live                                                           |
| `POST /forms/:id/unpublish`                       | Stop accepting responses                                                                                     |
| `GET /forms/:id/summary`                          | Totals, completion rate and per-question results (`?range=7d\|30d\|90d\|all`)                                |
| `GET /forms/:id/responses`                        | Responses, paged and searchable (`?page&pageSize&q&range`)                                                   |
| `DELETE /forms/:id/responses/:rid`                | Delete one response                                                                                          |
| `GET /forms/:id/responses.csv`                    | Download responses as CSV                                                                                    |
| `GET /public/forms/:slug`                         | The live version of a form (no login)                                                                        |
| `POST /public/forms/:slug/responses`              | Start a response                                                                                             |
| `POST /public/forms/:slug/responses/:id/complete` | Send the answers                                                                                             |

## Scripts

| Command                            | What it does                                     |
| ---------------------------------- | ------------------------------------------------ |
| `npm run dev`                      | Start API and web together                       |
| `npm run build`                    | Build the web app                                |
| `npm run typecheck`                | Type-check every workspace                       |
| `npm test`                         | Unit tests                                       |
| `npm run test:e2e`                 | Cypress end-to-end test (needs `npm run dev`)    |
| `npm run screenshots`              | Regenerate the screenshots (needs `npm run dev`) |
| `npm run lint`                     | Lint with oxlint                                 |
| `npm run format`                   | Format with Prettier                             |
| `npm run demo:cleanup -w apps/api` | Delete expired demo accounts (run nightly in CI) |
