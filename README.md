# Formbloom

Build one-question-per-screen forms and surveys, add conditional logic, theme them, share a link, and read the answers on a dashboard with charts.

Work in progress. The full plan is in `../PLAN.md`.

## Stack

- **Web:** React, Vite, TypeScript, Tailwind CSS, React Router
- **API:** Node.js, Express, TypeScript, Zod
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
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
npm run dev
```

The web app runs on http://localhost:5173 and the API on http://localhost:4000. In development Vite forwards `/api/*` to the API, so the browser only talks to one origin.

## Scripts

| Command             | What it does               |
| ------------------- | -------------------------- |
| `npm run dev`       | Start API and web together |
| `npm run build`     | Build the web app          |
| `npm run typecheck` | Type-check every workspace |
| `npm run lint`      | Lint with oxlint           |
| `npm run format`    | Format with Prettier       |
