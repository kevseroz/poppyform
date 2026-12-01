# Formbloom

Build one-question-per-screen forms and surveys, add conditional logic, theme them, share a link, and read the answers on a dashboard with charts.

Work in progress. The full plan is in `../PLAN.md`.

## Stack

- **Web:** React, Vite, TypeScript, Tailwind CSS, React Router
- **API:** Node.js, Express, TypeScript, Zod, Prisma 7 + node-postgres
- **Database:** PostgreSQL on Neon
- **Shared:** Zod schemas and types used by both sides

## Layout

```
apps/web         React app (Vercel)
apps/api         Express API (Render / Railway)
packages/shared  Shared schemas and types
docs/            Notes and design decisions
```

## Run locally

Requires Node 22.

```bash
npm install
neon env pull        # writes DATABASE_URL and DATABASE_URL_UNPOOLED to .env.local (needs `neon login`)
echo "JWT_SECRET=$(openssl rand -base64 48)" > apps/api/.env
npm run dev
```

The database is Neon Postgres (project `formbloom`, branch `production`), set up from `neon.ts`. The API uses the pooled `DATABASE_URL`; Prisma migrations use the direct `DATABASE_URL_UNPOOLED`.

The web app runs on http://localhost:5173 and the API on http://localhost:4000. In development Vite forwards `/api/*` to the API, so the browser only talks to one origin.

## API

| Request                                           | What it does                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `GET /health`                                     | API and database status                                                                                      |
| `GET /forms`                                      | List forms, newest edit first                                                                                |
| `POST /forms`                                     | Create a form                                                                                                |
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

| Command             | What it does                                     |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Start API and web together                       |
| `npm run build`     | Build the web app                                |
| `npm run typecheck` | Type-check every workspace                       |
| `npm test`          | Run the unit tests (logic engine, answer checks) |
| `npm run lint`      | Lint with oxlint                                 |
| `npm run format`    | Format with Prettier                             |
