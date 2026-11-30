# Notes

What each stage built, why it was built that way, and what else could have been done. Written to be explained in an interview.

## Aşama 0: Setup

**What we did**

- An npm workspaces monorepo with three packages: `apps/web`, `apps/api`, `packages/shared`.
- `packages/shared` has no build step. Its `exports` point straight at the TypeScript source. Vite compiles it for the web app, and `tsx` runs it for the API.
- The API is split into `app.ts` (builds the Express app) and `index.ts` (starts listening). Tests can then import the app and call it with Supertest without opening a port.
- Environment variables are checked with Zod in `env.ts` when the server starts. A missing or wrong value stops the server at once with a clear message, not later in the middle of a request.
- Express middleware: `helmet` (security headers), `cors` (only the web origin, with cookies allowed for the login cookie in Aşama 2), a JSON body size limit, a JSON 404, and one error handler that never leaks stack traces to the client.
- In development Vite proxies `/api` to the API. The browser sees one origin, so cookies and CORS behave the way they will once both live on one domain.

**Why**

- A monorepo lets the form logic engine (Aşama 5) run the same code in the browser and on the server, so the two can't disagree about which question comes next.
- Validating at the boundary (env, request bodies) with Zod gives runtime checks and TypeScript types from one definition.

**Alternatives**

- pnpm or Turborepo instead of npm workspaces: faster installs and task caching, but one more tool. npm is enough at this size.
- Building `shared` to `dist/`: needed if it were published to npm. Pointing at the source skips a watch step in development.
- ESLint instead of oxlint: more plugins, but much slower. oxlint matches project 1.

## Aşama 1: Form CRUD

**What we did**

- **Database:** Neon Postgres, linked with `neon init` / `neon deploy`. Connection strings live in `.env.local` (never committed).
- **ORM:** Prisma 7. The schema has one model, `Form`, and one migration (`create_forms`). Tables are added stage by stage, each with its own migration.
- **Two connection strings:** the app uses the **pooled** URL (`-pooler`, PgBouncer) through node-postgres. Prisma Migrate uses the **direct** URL, because PgBouncer in transaction mode breaks the session state migrations rely on.
- **REST API** for forms:

  | Request                     | Success                      | Errors   |
  | --------------------------- | ---------------------------- | -------- |
  | `GET /forms`                | 200, newest edit first       |          |
  | `POST /forms`               | **201** + `Location` header  | 400      |
  | `GET /forms/:id`            | 200                          | 404      |
  | `PATCH /forms/:id`          | 200 (title, archive/restore) | 400, 404 |
  | `DELETE /forms/:id`         | **204**, no body             | 404      |
  | `POST /forms/:id/duplicate` | 201, a new draft             | 404      |

- **Validation:** request bodies are checked with Zod schemas from `packages/shared`, the same ones the web app uses. Bad input gets a 400 with the problems listed per field, for example `{"issues":{"title":["Give the form a title."]}}`.
- **Errors:** one error handler turns every failure into JSON. It maps a thrown `HttpError` to its status, Prisma's "record not found" (`P2025`) to 404, and invalid JSON to 400. Anything else is a 500 that is logged but never shows the stack to the client.
- **Web:** TanStack Query caches the form list. After any change, the list query is invalidated and refetched, so every screen agrees with the server.

**Why**

- **Slug:** a random 8-character code, not one made from the title. Renaming never breaks a shared link, and links can't be guessed. The unique index is the real guarantee: on the rare collision the insert fails with `P2002` and we retry, instead of "check, then insert", which has a race.
- **PATCH vs PUT:** PATCH changes only the fields sent. `.strict()` rejects unknown fields, so a client can't sneak in `slug` or `status: "published"`.
- **Publishing isn't a PATCH:** it will create a frozen copy (`FormVersion`) in Aşama 4, which is a different action from editing a field, so it gets its own endpoint.
- **A malformed id is a 404, not a 400 or a 500:** to the client it is just a form that doesn't exist. Without the check, Postgres would throw on the bad uuid and it would surface as a 500.
- **Duplicate on the server:** one request instead of read + create from the browser, and the copy always starts as a draft with its own new link.

**Alternatives**

- **Drizzle** instead of Prisma: closer to SQL, no generate step (project 1 used it). Prisma's schema file and migrations are easier to read for a data model with JSON fields and enums.
- **Auto-increment ids** instead of uuid: shorter, but they reveal how many forms exist and are easy to enumerate.
- **Soft delete** (`deletedAt`): undo becomes possible, but every query has to filter it. Archive already covers "hide it but keep it".
- **Search and pagination on the server:** not needed while one person has tens of forms. They will be needed for the responses table (Aşama 6).
