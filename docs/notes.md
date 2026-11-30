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
