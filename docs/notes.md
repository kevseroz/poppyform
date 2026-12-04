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

## Aşama 2: Accounts

**What we did**

- **User table** and `Form.ownerId`, in three migrations:
  1. `add_users`: add `User` and an optional `ownerId`.
  2. Existing forms without an owner were deleted (they were test forms).
  3. `require_form_owner`: make `ownerId` required.

  This **expand → backfill → contract** order is how a column is made required on a table that already has rows. A single "add required column" fails as soon as one row exists. Deleting a user deletes their forms (`onDelete: Cascade`).

- **Sign up / log in:** the password is hashed with bcrypt (cost 12). The server then signs a JWT (`sub` = user id, 7 days, HS256) and puts it in a cookie: `HttpOnly`, `Secure` in production, `SameSite=Lax`.
- **`requireAuth` middleware:** reads the cookie and verifies the token with the algorithm pinned, then puts `userId` on the request. Without a valid token it answers 401.
- **Authorization:** every forms query has `ownerId: <you>` in its `where`. Someone else's form is a 404 because the query simply finds nothing. That is safer than loading the form and then checking the owner, because there's no code path that can forget the check.
- **Endpoints:**

  | Request               | Success             | Errors                          |
  | --------------------- | ------------------- | ------------------------------- |
  | `POST /auth/register` | 201 + cookie        | 400, **409** (email taken), 429 |
  | `POST /auth/login`    | 200 + cookie        | 400, 401, **429**               |
  | `POST /auth/logout`   | 204, cookie cleared |                                 |
  | `GET /auth/me`        | 200, the user       | 401                             |
  | every `/forms` route  | as before           | **401** when logged out         |

- **Web:**
  - `useMe()` asks the server who is logged in (`null` when nobody).
  - `<RequireAuth>` wraps the private pages and redirects to `/login?next=…`.
  - Any 401 anywhere marks the user logged out, so an expired session goes back to log-in.
  - Log-out clears all cached data, so the next account never sees the previous one's forms.

**Why**

- **httpOnly cookie, not localStorage:** JavaScript on the page can read localStorage, so one XSS bug would leak every token. An httpOnly cookie can't be read by scripts at all.
- **SameSite=Lax + JSON only:** the browser doesn't send the cookie on cross-site POSTs, and the API refuses form-encoded bodies (415). Together they block CSRF without a CSRF token.
- **Same message for wrong email and wrong password**, and bcrypt runs even when the email doesn't exist (against a dummy hash). Neither the text nor the response time tells an attacker whether an email has an account.
- **bcrypt cost 12** ≈ 250 ms per check: fine for one login, very slow for a million guesses. The 72-byte limit is enforced, because bcrypt would silently ignore the rest of a longer password.
- **Rate limit:** 10 tries per 15 minutes per IP on log-in and sign-up. Successful log-ins don't count.
- **`next` is checked** (`/forms`, never `//evil.com`), so the log-in page can't be used as an open redirect.
- **Algorithm pinned** to HS256 when verifying, so a token claiming `alg: none` is rejected (tested).

**Alternatives**

- **Database sessions** (a `Session` table, cookie holds a random id): log-out and "log out everywhere" take effect at once. The cost is a database read on every request. A JWT can't be revoked before it expires (7 days here).
- **Short access token + refresh token:** limits the damage of a stolen token, but adds rotation logic.
- **Argon2id** instead of bcrypt: the newer recommendation, but it needs a native module. bcryptjs is pure JS and deploys anywhere.
- **Neon Auth / Auth.js / Clerk:** ready-made and safer to ship, but the point of this stage was to learn how auth works by building it.
- **Deployment note (Aşama 8):** the browser must talk to one site, so Vercel will forward `/api/*` to Render. Set `TRUST_PROXY=2` there so the rate limiter sees the real client IP.

## Aşama 3: Builder

**What we did**

- **Question format** (`packages/shared/src/content.ts`): a Zod _discriminated union_ on `type`. Ten question types share `id / title / description / required`, and each adds its own settings: options, min/max, scale and so on. The same schema checks the draft in the browser (before saving) and on the server (on every PATCH). TypeScript narrows on `q.type`, so `q.options` only exists where it should.
- **Saving:** `PATCH /forms/:id { draftContent, baseRevision }` replaces the whole draft.
  - The `UPDATE … WHERE id = $1 AND ownerId = $2 AND draftRevision = $3` matches only if nobody saved in between. The revision then goes up by one.
  - If it doesn't match, the answer is **409 Conflict** and the builder stops saving and asks to reload.
  - This is **optimistic concurrency**: no locks are held. A stale write is just refused, atomically, in one SQL statement.
- **Autosave** (`useAutosave`):
  - It waits 800 ms after the last change (debounce) and keeps one request in flight. Edits made during a save go out in the next one.
  - Network or 5xx errors retry with exponential backoff (2 s → 30 s). A 400 or 409 never retries, because sending it again can't help.
  - On leaving the page, a last `fetch(…, { keepalive: true })` lets the request finish after the tab is gone.
- **Undo / redo** (Zustand store):
  - Every change stores the previous draft, up to 100 steps.
  - Edits to the same field within one second count as one step, so typing a sentence is one undo, not one per letter.
  - Undo and redo are just other changes, so autosave saves them too.
- **Drag to reorder:** dnd-kit, with a pointer sensor (4 px before a drag starts, so clicks stay clicks) and a keyboard sensor (Space, the arrow keys, then Space).
- **Preview:** built from the same components the public fill screen will use in Aşama 4. Answer choices are real radio and checkbox inputs, visually hidden inside styled labels.
- **Code splitting:** the builder page and its libraries load only when a form is opened. The main bundle went from 560 kB to 475 kB.

**Why**

- **Whole-draft PATCH instead of an endpoint per question:**
  - one request and one validation, and a half-saved form is impossible;
  - the order of questions is just the array order, with no position columns to keep consistent;
  - the cost is sending a few KB per save, which is fine.
- **Ids made in the browser** (`q_…`, `o_…`): the builder can add, select and reorder questions without waiting for the server. Logic rules and answers can point at ids that never change.
- **The JSON is validated on the way out too** (`GET` parses it again). Old drafts get new defaults, such as `screens`, without a data migration.
- **Revision counter over timestamps:** clocks can be equal or wrong; a counter can't.

**Alternatives**

- **Per-question endpoints / JSON Patch:** smaller requests, but more endpoints, ordering problems and partial failures.
- **Real-time collaboration** (CRDTs such as Yjs): two people editing at once, merged automatically. Far beyond this project; 409 + reload is the honest simple version.
- **Saving undo history on the server:** survives a reload, but history is a feature of the editing session, not of the form.
- **Questions in their own table:** easy to query, but every save turns into many inserts, updates and deletes. Answers will get their own table in Aşama 4, because that is where SQL grouping matters.

## Aşama 4: Publishing and the fill page

**What we did**

- **Versioning:** publishing copies the draft into a new `FormVersion` (1, 2, 3…), which is never edited again. `Form.publishedVersionId` points at the live one, and `Form.publishedRevision` remembers which draft revision it came from. The builder compares that with `draftRevision` to show "Publish changes".
- **Publish is one transaction:**
  1. Read the draft.
  2. Check it is complete (`publishProblems`: titles, option labels, no duplicate options).
  3. Create version N+1.
  4. Point the form at it.

  Two publishes at once both try to create N+1, and the `@@unique([formId, versionNumber])` index lets only one win (the other gets 409). Publishing with nothing new returns the current state instead of an identical version.

- **Responses** belong to the version the person saw (`Response.formVersionId`). If you publish version 3 while someone is halfway through version 2, they finish and their answers are checked and stored against version 2. Deleting or renaming a question later never breaks old answers.
- **Public endpoints** (`/public/...`, no login):

  | Request                                           | Success                                              | Errors                                       |
  | ------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------- |
  | `GET /public/forms/:slug`                         | the **live version only**, `Cache-Control: no-store` | 404, **410** closed                          |
  | `POST /public/forms/:slug/responses`              | 201 `{ id }`, at the first answer                    | 409 version changed, 410, 429                |
  | `POST /public/forms/:slug/responses/:id/complete` | 200                                                  | 400 per question, 409 already sent, 410, 429 |

- **One validator, two places:** `validateAnswer(question, value)` lives in `packages/shared`. The fill page runs it before moving on; the API runs it again on submit, against the stored version. The person sees exactly the errors the server would return, and a hand-made request can't skip the checks.
- **Exactly-once submit:** `UPDATE Response SET completedAt = now() WHERE id = $1 AND completedAt IS NULL` and the answer inserts run in one transaction. A double click or a second tab gets 0 rows updated, so a 409, never duplicate answers.
- **Abuse protection:**
  - 30 starts and 30 submissions per 10 minutes per IP.
  - A **honeypot**: a hidden `website` field. Bots fill it in; the API answers "ok" and stores nothing, so the bot doesn't learn it was caught.
  - Every answer is length-limited.
- **Fill page** (`/f/:slug`):
  - One question per screen, moving with Motion (250 ms in, 150 ms out; only a fade with "reduce motion").
  - Keyboard: Enter moves on (Ctrl/⌘+Enter in long text), letters pick options, Y/N, digits for ratings. A click on a single choice moves on after 350 ms; arrow keys never do, so keyboard users can look through the options.
  - Answers are kept in `sessionStorage` per tab, so a refresh doesn't lose them.
  - "Shuffle options" gets one random order per person, kept for the visit.
- **Size:** the public page loads only what it needs. `LazyMotion` cut its chunk from 151 kB to 100 kB.

**Why**

- **A copy per version instead of editing in place:** a published form is a contract with the people filling it. Copying the JSON is cheap, and it makes "which questions did this person see?" a simple lookup.
- **The start request:** without it, people who give up never reach the server, and the completion rate (Aşama 6) would always be 100%.
- **410 Gone for closed forms:** the form exists, it just isn't open. That's different from 404 (wrong link), and the page says so.
- **Draft forms answer 410 on the public link, not their draft:** the public link can never show something unpublished.

**Alternatives**

- **One submit request with no start:** simpler, but no drop-off or completion data.
- **Save each answer as it's given** (server-side partial responses): drop-off per question becomes possible (a "later" item in the plan), at the cost of a request per question.
- **CAPTCHA:** stronger against bots, but it adds friction for every real person. Honeypot + rate limit first; a CAPTCHA only if spam actually shows up.
- **Long-lived HTTP caching of the public form** (with versioned URLs): faster, but `no-store` is the safe default while forms change often.

## Aşama 5: Conditional logic

**What we did**

- **Rule format** (in the draft's `rules` array): `when { questionId, operator, value } → then { jumpTo }`, where `jumpTo` is a later question id or `"end"`. The operators depend on the question type: is/is not, includes, =/</>, contains, before/after, plus answered/skipped for every type.
- **One engine in `packages/shared/logic.ts`**, used in two places:
  - `nextIndex(content, i, answers)`: after question i, the first matching rule wins; with no match it's question i+1. The fill page uses it to move on.
  - `pathFor(content, answers)`: the list of questions this person actually went through. The API uses it to require answers **only on the path**, and to drop answers to questions that were skipped. That happens when someone goes back and changes an answer that sends them down another branch.
- **Rules only jump forward.** A loop needs a backward edge, so with forward-only jumps every path ends, by construction. There's no cycle detection to get wrong.
- **Broken rules:** `ruleProblems()` finds rules whose question, option or target was deleted, whose question changed type, or that point backwards after a reorder.
  - Drafts still save, so you can fix things later.
  - `publishProblems()` includes them, so a broken rule can't go live.
  - The engine skips broken rules instead of following them.
- **Builder:** a Logic tab with one card per question: "If the answer [is] [Social media] go to [Question 4]". The menus only offer valid choices. Rules can be reordered (first match wins), and a question's own rules are deleted with it (undo brings both back).
- **Fill page:**
  - "Back" uses a history stack, so it retraces the person's actual path.
  - The progress bar and question numbers follow the path.
  - The button says "Submit" when the next step is the end.
- **Tests:** Vitest, `npm test`. 47 tests: each operator, first-match-wins, jumps to the end, paths, broken references, required-only-on-path, dropping off-path answers, plus the answer validator.

**Why**

- **The same engine on both sides** means the browser and the server can never disagree about which questions were shown. If the server had its own copy of the rules, a person could get a "required" error for a question they never saw.
- **Answers are checked against the path, not the whole form:** a skipped required question must not block a submit, and answers from an abandoned branch must not end up in the results.
- **Broken rules are allowed in drafts but not in published forms:** editing shouldn't be blocked halfway (you delete a question, then fix its rules), but respondents must never meet a broken jump.

**Alternatives**

- **Backward jumps + cycle detection** (depth-first search for a back edge): more flexible ("loop until confirmed"), but every edit needs a graph check, and the form becomes hard to understand.
- **"Show if" conditions on each question** instead of jumps: easy for simple cases, but many conditions spread over many questions are hard to see at a glance. One kind of rule, in one place, keeps it simple.
- **AND/OR condition groups:** more powerful. Two rules (OR) or nested jumps cover most real forms for now.

## Aşama 6: Responses and analysis

**What we did**

- **Summary** (`GET /forms/:id/summary?range=7d|30d|90d|all`): six SQL queries run in parallel, each one aggregating in the database:
  - **Totals:** `count(*)` started, `count("completedAt")` finished, and the **median** time to finish with `percentile_cont(0.5) WITHIN GROUP (…) FILTER (WHERE completed)`. The median, so one tab left open overnight doesn't wreck the "typical time".
  - **Answers per question:** `GROUP BY "questionId"`.
  - **Choice buckets:** `CASE` picks the option id out of the JSON answer (`value->>'optionId'`, or `__other`), then `GROUP BY question, bucket`.
  - **Multiple choice:** `CROSS JOIN LATERAL jsonb_array_elements_text(value->'optionIds')` unnests the picks so each option counts once per response.
  - **Numbers:** `avg`, median, `min`, `max` over `(value #>> '{}')::numeric`.
  - **Latest written answers:** `row_number() OVER (PARTITION BY "questionId" ORDER BY "completedAt" DESC) <= 5`, a window function to get the newest 5 per question in one query.

  NPS is computed from the 0–10 counts: % promoters (9–10) minus % detractors (0–6).

- **Across versions:** the question list is the latest version's questions, then any questions only older versions had (marked "removed", with their old answers). Each answer is formatted with **the version that person saw**, so a renamed option still shows the label they actually picked.
- **List** (`GET /forms/:id/responses?page&pageSize&q&range`): `LIMIT/OFFSET` pages plus a `count(*)` for "1–25 of 214". Search runs `EXISTS (… value::text ILIKE $1)` with LIKE wildcards escaped, so searching "50%" means the text "50%".
- **Delete one response** (spam): `DELETE … WHERE id = $1 AND formId = $2`. The form id in the condition is what stops deleting someone else's response.
- **CSV** (`GET /forms/:id/responses.csv`): streamed in batches of 500 with a cursor, so memory stays flat no matter how many responses there are.
  - A UTF-8 BOM, so Excel shows ç/ş/ğ correctly.
  - RFC 4180 quoting (commas, quotes, line breaks).
  - **CSV injection** defused: a cell starting with `= + - @` gets a leading `'`, because a spreadsheet would otherwise run `=HYPERLINK(...)` typed by a stranger.
- **Dashboard cards** show finished-response counts, via Prisma's filtered relation count (`_count: { responses: { where: { completedAt: { not: null } } } }`), one query for the whole list.
- **All SQL uses tagged templates** (`prisma.$queryRaw\`… ${value}\``), so values are always sent as parameters, never pasted into the SQL text. No SQL injection even with raw queries.
- **Web:** a Responses tab in the builder with Summary (stat tiles and a chart per question) and All responses (a table with search, pages and a response detail with delete). Charts use Recharts, loaded only when the tab opens. Colors were checked with a palette validator for color-blind separation and contrast in both light and dark mode.

**Why**

- **Aggregate in the database, not in Node:** sending 10,000 answers to Node to count them moves a lot of data for six numbers. `GROUP BY` sends back only the counts.
- **Six focused queries instead of one giant one:** each one is readable and uses the right JSON operator for its answer type. They run in parallel, so the page waits for the slowest one, not the sum.
- **Offset pagination for this table:** the owner wants page numbers and a total, and the list barely changes while they look. Cursor pagination (used for the CSV) is better for huge or fast-changing lists and infinite scroll.

**Alternatives**

- **Pre-computed counters** (update a summary row on every submit): instant reads, but every submit does extra writes and the counters can drift. Only worth it at a much larger scale.
- **Materialized views** refreshed on a schedule: fast, but slightly stale numbers.
- **Full-text search** (`tsvector`) instead of `ILIKE`: faster and smarter for large text, but overkill for one form's answers.
- **Generating the CSV in the browser** from the API data: no extra endpoint, but the browser would have to download every response first.

## Aşama 7: Themes

**What we did**

- **Theme shape** (`packages/shared/src/theme.ts`), validated by Zod:
  ```json
  {
    "colors": { "background": "#fcf6ee", "text": "#2a1e1a", "accent": "#b8492e" },
    "font": "figtree",
    "radius": "soft",
    "backgroundStyle": "plain"
  }
  ```
  Font, corners and background are **enums**, not free text, so nobody can save a font we don't serve or inject CSS through a theme value. Colours must match `#rrggbb`.
- **Stored inside `draftContent`**, next to questions, rules and screens. With `themeSchema.default(...)`, drafts and versions saved before themes existed are read as the Bloom theme, so there was no data migration.
- **Dropped the unused `Form.theme` column** (a migration). Every row held the default `{}`, which I checked before dropping it.
- **Three colours in, seven out:** `deriveColors()` works out muted text, lines, button text and the error colour from the owner's three colours:
  - **Muted text** is mixed from text and background in **OKLab** (a colour space where equal steps look equal), starting soft and stepping toward the text colour until it reaches **4.5:1 contrast** (WCAG AA).
  - **Button text** is whichever of the theme's own colours (or white/black) reads best on the accent.
  - **Readability warnings** (text vs. background, accent vs. background, button text) show in the Design tab. They warn but don't block publishing.
- **CSS variables:** `<FormTheme>` turns a theme into `--f-bg`, `--f-text`, `--f-accent`, `--f-radius`… on one wrapper. The question components only use those variables, so the fill page and the builder preview restyle without any component knowing about themes. Dark themes also set `color-scheme: dark`, so native date pickers and dropdowns turn dark too.
- **Fonts:** self-hosted with Fontsource (no Google Fonts request, so no visitor IPs go to a third party). The 3 extra fonts are lazy `import()`s, so each is its own small chunk downloaded only when a form uses it.
- **6 presets**, authored in OKLCH and converted to hex. A test checks that every preset passes the contrast rules.
- **Design tab:** preset cards, three colour fields (picker plus hex box), font list drawn in each font, corners and background toggles, and a live preview. Colour dragging is one undo step (the store's 1-second grouping).

**Why**

- **In the draft, not its own column:** the theme gets autosave, undo/redo, the 409 conflict check and versioning for free. A published form only changes look when the owner clicks Publish, like question edits.
- **Derived shades instead of 7 colour pickers:** fewer choices for the owner, and the derived shades are guaranteed readable. Seven free colours make it easy to build an unreadable form.
- **CSS variables instead of a theme object passed through props:** one place sets them and every nested element can use them; changing a theme doesn't re-render the question components through props.

**Alternatives**

- **A separate theme column and endpoint:** theme changes go live instantly, but that means a second save path and its own conflict handling, and the public form could change look mid-response.
- **Free CSS / custom font URLs:** most flexible, but a security risk (CSS injection, tracking pixels in `url()`), and slow for respondents.
- **Background image upload:** left out, because it needs file storage (S3/R2) and image resizing.
- **Storing OKLCH instead of hex:** nicer for maths, but the browser colour picker speaks hex, and the conversion is cheap.

## Aşama 8: Polish and launch

**What we did**

- **"Try the demo": a private demo account per visitor** (`POST /auth/demo`).
  - It creates a user with `demoExpiresAt` set 24 hours ahead, 4 published forms (each with its own theme) and about 300 responses, all built in memory and written in **one transaction** with bulk inserts (`createMany`). Locally it takes about 2.5 s.
  - The made-up respondents come from a **seeded random generator**, so every demo has the same believable data. Every generated answer is checked with the same `validateAnswers()` the real submit endpoint uses, so a mistake in the sample data fails loudly instead of producing broken charts. That check caught one bug while I built it.
  - The demo session cookie expires when the demo does. Demo users get a random password hash nobody knows, so the only way in is that cookie.
  - Rate limit: 5 demos per hour per IP, since each writes a few hundred rows.
- **Nightly cleanup:** a GitHub Actions workflow on a cron schedule (`0 3 * * *`) runs `npm run demo:cleanup`, which is one `DELETE FROM "User" WHERE "demoExpiresAt" < now()`. Forms, versions, responses and answers go with it through `ON DELETE CASCADE`. Each new demo also runs the cleanup in the background, as a backup.
- **Landing page** with a live form preview (the real fill-page components) and a theme switcher, plus a **case study page**.
- **QR code** in the Share tab: drawn as one SVG `<path>` from the QR matrix (no HTML injection), with a PNG download drawn on a canvas.
- **Dashboard cards** show each form's theme. The list reads only `"draftContent"->'theme'` in SQL, not the whole draft.
- **Error page** for crashed or stale pages (after a deploy, old code files disappear; a reload fixes it).
- **Mobile pass** using Cypress screenshots at phone size: the builder header was squeezing the title to nothing, so on phones the title now gets its own row and the tab row scrolls.
- **Cypress end-to-end test:** sign up → build two questions → publish → open the public link → answer → see the response in the results. It runs against the real API and database and deletes its account afterwards (a Cypress `task` with a parameterised `DELETE`).
- **Screenshot script:** a second Cypress spec opens a demo account and saves the README and case study images, so they can be regenerated after any UI change.
- **CI:** GitHub Actions runs typecheck, lint, unit tests and the build on every push.
- **Deploy config:** `render.yaml` (API; migrations run in the build step over the direct connection), `apps/web/vercel.json` (`/api/*` rewrite to Render plus the SPA fallback), and a step-by-step `docs/deploy.md`.
- **Dependency fix:** `npm audit` reported a high-severity ReDoS bug in `effect`, which the Prisma CLI depends on. I pinned the patched 3.x version through an npm override, and checked that generate and migrate still work.

**Why**

- **A demo per visitor instead of one shared demo account:** with a shared account, visitors would see each other's edits, could leave rude content for the next person, and would keep hitting "edited in another tab" conflicts. Separate accounts cost a few hundred rows each, and the nightly job removes them.
- **Cleanup in GitHub Actions instead of inside the API:** Render's free instance sleeps when idle, so a timer inside the app could miss its slot. A scheduled workflow always runs and costs nothing.
- **A Vercel rewrite instead of calling Render directly:** the browser sees one site, so the session cookie is first-party and `SameSite=Lax` works. Calling another domain would need `SameSite=None` cookies and CORS with credentials, and some browsers block third-party cookies.
- **Testing against the real database:** the test covers what users actually hit (SQL, migrations, cookies). The trade-off is that it needs the dev servers running, so CI runs unit tests only.

**Alternatives**

- **A seed script that resets one shared demo account nightly:** simpler, but it has the shared-account problems above.
- **node-cron inside the API, or Render Cron Jobs:** the first is unreliable on a sleeping instance; the second is a paid feature.
- **A test database (a Neon branch) for Cypress in CI:** the right next step. Neon branches are copy-on-write, so CI could create one per run and delete it afterwards.
- **Playwright instead of Cypress:** faster, with more browsers. The plan asked for Cypress, and it's widely used in job descriptions.

### Launch

**What happened**

- **Renamed to Poppyform:** the old name was taken. The domain is `poppyform.com`; `poppyform.com` and `http://` permanently redirect (308) to `https://www.poppyform.com`, which is what Vercel recommends.
- **Live setup:** GitHub (public repo, CI) → Render (API, Frankfurt, next to the Neon database) → Vercel (website, custom domain). DNS is on Cloudflare: two `CNAME` records, set to "DNS only" so Vercel can issue the HTTPS certificate.
- **Checked on the live site:** the same Cypress end-to-end test passes against `https://www.poppyform.com`.
- **Commit emails:** before making the repo public, I rewrote all commits to use GitHub's private no-reply address, so a personal email isn't exposed in the history.

**A deploy bug worth telling**

- The first Vercel build failed with `tsc: command not found`. With the Root Directory set to `apps/web`, Vercel installed only that folder's dependencies, but TypeScript lives in the root `package.json`, so it wasn't there.
- Fix: `vercel.json` tells Vercel to install and build from the repo root (`cd ../.. && npm ci`, `npm run build`), the same way CI does. I reproduced Vercel's exact commands in a fresh clone before pushing.
- Lesson: in a monorepo, a hosting platform's "root directory" changes where dependencies are installed, not just where the build runs.

### After launch: product, not portfolio

**What changed**

- **The case study left the app.** It's a story for recruiters, not something a product shows its users. It now lives in `docs/case-study.md`, with its screenshots in `docs/screenshots/`, and the README links to it.
- **Privacy and Terms pages,** linked from the landing page footer, the sign-up form ("By creating an account you agree to…") and every public form ("Privacy" next to "Made with Poppyform"). Contact: hello@poppyform.com. The Privacy page says that hosting providers process the data and some are outside Turkey, as GDPR and KVKK require, without naming companies or locations.
- **Delete account:** in the account menu, after typing the password again. Demo accounts don't get the option: nobody knows their password and they delete themselves after 24 hours. Deleting removes the user row, and the forms, versions, responses and answers go with it through `ON DELETE CASCADE`.

**Why**

- **No consent checkbox for the email:** under GDPR and KVKK, data needed to provide the service (an email to log in) is allowed without consent. What the law does require is telling people what's collected (the Privacy page) and letting them delete it (the delete button). A checkbox is needed only for extras like newsletters or tracking, and there are none.
- **No cookie banner:** the only cookie is the login session, which is strictly necessary. No analytics.
- **Password before deleting:** a session left open on a shared computer shouldn't be enough to wipe someone's work. A wrong password returns 400 with a field error, not 401, because the app treats any 401 as "logged out". Wrong guesses share the login rate limit.

**Alternatives**

- **Soft delete (a `deletedAt` column and a grace period):** lets people undo, but the data isn't really gone, which works against the reason for the button. Hard delete is simpler and honest; the dialog says it can't be undone.
- **Email confirmation before deleting:** safer still, but Poppyform doesn't send email yet.

### Builder feedback: preview, logic after reordering, icons

**What changed**

- **Full-screen preview:** a Preview button in the builder header (and "Full screen" on the side preview) opens the form exactly as people see it, without the builder around it: the real fill page with the current draft, its theme and its logic, on desktop or a phone frame. Nothing is sent or saved; Restart clears the answers.
- **Logic after moving questions:** rules point to a question, not a number, so moving questions never breaks the data. It can make a rule useless, though: "if ≥ 7, go to _What do you like most_" skipped "What went wrong" only while that question sat in between. A new check, `ruleWarnings`, flags rules whose target now comes right after anyway. The Logic tab shows a count, the rule is highlighted with what happened, and a notice above the question list links to it.
- **Icons:** undo, redo and the fill page's arrows were text characters (↶ ↷ ↑ ↓), thin and font-dependent. They're now SVG icons on one grid with one stroke weight.

**Why**

- **Reuse the fill page for the preview** instead of building a second renderer: a preview that's "almost" the real thing is how bugs hide. The fill component got a `preview` flag that skips the network and tab storage. A CSS transform on the frame makes the fill page's fixed progress bar and buttons stay inside the preview.
- **A warning, not a block:** a rule that skips nothing is harmless, maybe even intended. Publishing stays allowed; broken rules (backwards, deleted target) still block it.

**Alternatives**

- **Rewriting rules automatically after a move:** the app can't know whether the owner wanted to keep the target question or the "skip one question" behaviour. Pointing it out and letting them choose is safer.
- **Rules that follow positions ("skip the next question"):** survive moves in some cases but break in others, and are harder to read.

### Dropdowns in Poppyform's style

- **What:** the builder's dropdowns (question type, logic rules, preview target, results range) were native `<select>` menus. On a Mac the browser draws those with the system menu and accent colour (purple), which no CSS can change. They're now one `Dropdown` component built on Radix Select: our surface, radius, shadow and a terracotta check on the chosen item.
- **Why Radix:** a listbox that's correct for keyboard (arrows, type-to-jump, Esc), focus and screen readers is a lot of edge cases. Radix is unstyled, so the look is ours, and it's widely used and maintained.
- **Kept native:** the "Dropdown" question that visitors fill in. On phones the system picker (a scroll wheel or sheet) is easier than any custom menu, especially for long lists.
- **Testing note:** Cypress's synthetic mouse press doesn't carry the pointer details Radix checks, so tests open menus with the keyboard and click the option.

### Brand touches: flower loader, flower themes, landing motion

- **Flower loader:** every spinner is now the Poppyform flower. Its five petals bloom in one by one around the centre, then fade in the same order (one CSS animation, staggered with delays). It uses `currentColor`, so it's terracotta on pages, white inside buttons and the form's own accent on a themed form. With reduced motion it's a still flower.
- **Six flower themes:** Poppy, Lilac, Rose, Daisy, Lotus and Iris (a second dark theme), making 12. Each one passes the same readability test as the originals (text, hints and the error colour at 4.5:1). The landing page shows six contrasting ones; the Design tab shows all.
- **Landing motion:** the hero rises in on load in order (headline, text, buttons, preview); sections and cards further down slide up as they scroll into view, staggered. An IntersectionObserver marks each one once. Content is only hidden after the script has run, so it's never stuck invisible, and nothing moves with reduced motion.
- **Empty Logic tab:** a card explaining what logic does, with a "Go to questions" button.

### Editor vs Preview

- **The problem:** the middle panel was called "Preview" but you could type into its title and description, while the placeholder couldn't be edited and the answer box still took answers. Nobody could tell what a click would do.
- **The rule now: Editor = change it, Preview = try it.** The middle panel is the **Editor**: everything the owner wrote is typed into in place (title, description, placeholder, option labels, rating labels, welcome title/description/button text, thank-you text), and "+ Add option" adds a choice. Answer controls only show the look and take no input; the OK button is `inert`. The **Preview** button opens the full-screen, clickable form.
- **Design tab:** look-only, since it's about the theme.
- **How:** one `EditableAnswer` per question type next to the real `Answer`, sharing the same styles, and every edit goes through the same store action as the sidebar, so undo and autosave behave identically.
- **Logic labels:** number conditions read as words with the symbol in brackets ("is at least (≥)"), since the rule reads as a sentence.
- **Database waits:** Prisma's default 2 s wait to start a transaction failed demo creation while the free Neon database was slow; it's now 10 s.

### Results: colour, a real table, and a showcase

**What changed**

- **Charts redrawn in HTML/CSS** (Recharts removed; the results bundle went from ~380 kB to 16 kB):
  - every answer option keeps one colour from the 8-slot validated palette, chosen by its place in the form, so sorting never repaints it; "Other" and options past 8 are neutral;
  - single choice: a share strip (part of the whole) above the bars; yes/no: two big percentages and one split strip; stars: one hue from light to dark;
  - NPS: the score, the three groups as one red/grey/blue strip, and a column per score in the same colours;
  - every bar carries its own label, so nothing depends on hovering; bars grow in on load.
- **Summary cards** on tinted "paper" with a solid icon badge. The tint is mixed in OKLab: OKLCH interpolates hue round the wheel, which turned blue-on-cream beige and violet pink.
- **Responses table:** more padding, the hover colour covers the whole row (the sticky first column didn't change before), the whole row opens the response, multiple-choice answers as tags, and a fade on the right edge when there are more columns to scroll to.
- **Landing page:** a results section with sample data drawn by the same components.
- **Two fixes found while testing against a slow database:** form changes no longer wait for the forms list to reload before continuing (opening a new form felt stuck), and a form can only be submitted once at a time (an auto-advance and a click could send it twice).

**Why**

- **HTML over a chart library** here: the charts are bars and strips, which CSS does well, they're readable at any size, and labels are real text (selectable, translatable, accessible).
- **Colour follows the entity, not the rank** (dataviz rule): if colours were assigned after sorting, filtering by date could repaint an option and mislead.

### Templates

**What changed**

- **"New form" opens a picker:** "Blank form" first, then template cards. Each card shows the template's first screen in its own theme and font, the question count, and whether it has logic.
- **10 templates.** Seasonal ones (holiday party RSVP, Secret Santa, year-end team check-in, New Year goals, year-end customer survey) carry the months they're in season and are shown first under "This season"; the rest (event feedback, contact, workshop sign-up, job application, feature request) are useful all year. Several use logic, e.g. "can't make it" skips the rest of the RSVP.
- **Picking one creates an ordinary draft** with a copy of the content, so everything can be edited and nothing is live until it's published.
- **Landing page:** "Start from a template" shows six cards, the season's first. A card links to `/forms?template=<id>`: logged in, the form is created straight away; logged out, sign-up comes first and then returns to the same link.

**How**

- **Templates live in `packages/shared`**, written with small question builders (`shortText`, `single`, `rule`…) that the demo account's forms now use too. A unit test checks every template against the draft schema, the publish checks and the logic warnings, so a broken template fails CI.
- **The client sends only `templateId`;** the API looks it up and copies the content. Nobody can create a form with content the server didn't write, and an unknown id is a 400 with a readable message.
- **Bundle:** the picker is loaded only when someone starts a new form; the shared package is marked side-effect free so pages that don't show templates don't carry them. The landing section adds ~2.4 kB gzipped.

**Why**

- **A blank page is the hardest place to start.** A template shows what a good form looks like (welcome screen, logic, a matching theme) and gets people to "published" faster.
- **Seasonal first, by month:** the right templates show up at the right time without anyone curating them. More seasons can be added by giving a template its months.

### Languages: English and Turkish

**What changed**

- **The whole app speaks Turkish too:** landing page, sign-up, forms list, builder, logic, design, results and the fill page. A language menu (globe icon) sits in the header, on the sign-in pages and in the footer.
- **First visit:** the browser's language decides (Turkish browsers get Turkish), then the person's choice is remembered on the device. Logged in, it's also saved on the account, so another device opens in the same language.
- **API errors come back in the reader's language**, e.g. "E-posta ya da şifre yanlış." for a wrong password. The CSV export's headings and the chart labels ("Other", "Yes", "No") follow too.
- **Numbers, dates and relative times** use the language's rules: `%81` and `1.234` in Turkish, "3 gün önce", Turkish month names in the template picker.

**How**

- **react-i18next** in the web app. English ships with the app; Turkish (7.8 kB gzipped) downloads only when picked. The first render waits for the language, so nobody sees English flash first.
- **Typed keys:** the English catalog is the source of truth and the Turkish one must have the same shape, so a typo in a key or a missing translation is a compile error, not a bug found later.
- **Shared messages by key.** The answer checks, logic warnings, publish problems, Zod field errors and API errors live in `packages/shared` and return a key plus values (`{ key: 'answer.min', values: { min: 5 } }`) instead of an English sentence. The browser shows it in the app's language; the API translates it for the `Accept-Language` the app sends. One catalog for both, like the checks themselves.
- **Account language:** a nullable `User.locale` column (one additive migration) and `PATCH /auth/me`. The account's language is applied once when someone logs in or opens the app, so a background refetch never flips the language mid-session.
- **Turkish details:** search uses Turkish lowercase rules (`I` → `ı`), and `<html lang="tr">` makes CSS uppercase follow Turkish rules (`bilgi` → `BİLGİ`, not `BILGI`).
- **Bundle:** the main bundle grew by about 32 kB gzipped (i18next, react-i18next and the English text).

**Why**

- **A real local market:** a Turkish user should be able to use the product without English. It is also the foundation for Arabic (right-to-left) next.
- **Keys instead of sentences** keep the shared rules in one place: the check that runs in the browser and on the server is the same, and so is its message, in any language.

**Not yet:** the demo forms and the Privacy and Terms pages are still English.

### Each form has its own language, and templates in every language

**What changed**

- **Form language** (Design tab): the language of the buttons, hints and error messages people see while filling in the form. A Turkish form shows "Tamam", "Gönder" and "Bu soru cevap bekliyor." to everyone, whatever language their browser or the app is in.
- **New forms start in the app's language**, including the starter text ("Başla", "Cevapların için teşekkürler!", "Seçenek 1"). Switching the form's language changes starter text nobody edited and leaves the owner's own text alone.
- **Templates in every language:** all 10 templates are written in English and Turkish. Picking one in Turkish creates a Turkish form: questions, options, welcome and thank-you screens.

**How**

- **`locale` lives in the draft** next to questions and theme, so it autosaves, undoes and goes live on publish. Old drafts read as English through the schema default, so no data migration.
- **The fill page and the builder's previews** wrap the form in `FormLanguage`, a copy of the i18n instance set to the form's language. It shares the loaded text, so nothing downloads twice, and the rest of the app keeps its own language. The fill page loads the form's language before showing it, so there is no flash of another language. Requests from the fill page ask the API to answer in the form's language.
- **Templates are written side by side:** `tx('Can you make it?', 'Gelebiliyor musun?')`. A template can't exist in one language and be missing in another, and ids are the same in every language. A unit test checks every template in every language against the schema, the publish checks and the logic warnings.
- **The API creates the form:** the client sends `templateId` and `locale`, and the server copies the template in that language.

**Why**

- **The owner chose the form's language, not the visitor.** A Turkish café's survey should look Turkish to the one tourist with an English phone, just like its questions do.

### Spanish

**What changed:** the app, every shared message and all 10 templates in Spanish (informal "tú", like the English). Spanish browsers get it on their first visit.

**How:** one entry in `LOCALES`, a shared message catalog, a web catalog (7.8 kB gzipped, loaded only when picked) and a third text for each template (`tx(en, tr, es)`). The types made this a checklist: until every key and template text had a Spanish version, the build failed.

**Cost to keep in mind:** templates live in the shared package and every language's version is in the main bundle (about 3 kB gzipped per language). If more languages come, templates should load per language too.

### Arabic and right-to-left

**What changed**

- **Arabic everywhere:** the app, shared messages and all 10 templates. Picking العربية turns the whole layout right to left: the header, side panels, menus, charts and the fill page mirror, and arrows that point along the reading direction (back, undo, the question number arrow) flip.
- **Forms keep their own direction.** An Arabic form is right to left even when the visitor's app is in English, and an English form stays left to right inside the Arabic app.
- **Arabic letters** use IBM Plex Sans Arabic next to every theme font, since the theme fonts have no Arabic.

**How**

- **Logical CSS instead of left/right:** about 60 Tailwind classes changed from `ml-`/`pr-`/`left-`/`text-left`/`border-r` to `ms-`/`pe-`/`start-`/`text-start`/`border-e`, so one stylesheet works in both directions. The few things with no logical version (transform origins, a gradient, the switch thumb, a sticky column's shadow) get an `rtl:` variant.
- **`dir` follows the language:** `<html dir>` is set with the app's language, and the form container sets its own `dir` and `lang`. The `rtl:` variant is redefined with `:dir(rtl)`, so it follows the nearest direction, not any right-to-left ancestor.
- **The owner's text keeps its direction:** question titles, form titles and answers are wrapped in `<bdi>` or `dir="auto"`, so "How often do you visit?" in the Arabic app doesn't end up with its question mark on the wrong side. Emails and links are always left to right.
- **Western digits in Arabic** (`ar-u-nu-latn`): they match the numbers typed into forms and the 0–10 scales.
- **Plurals:** Arabic has six plural forms. Text with a count is worded to read correctly with any number ("الأسئلة: 5"), and i18next falls back to the general form.
- **The font loads only when needed:** its `@font-face` rules cover Arabic letters only (`unicode-range`), so pages without Arabic never download it.

**Why**

- **Right to left is more than translated text.** Building it into the layout (logical properties, `dir` per form) means a fourth or fifth language is now just a catalog and a column of template text.

**Before calling Arabic finished:** a native speaker should read the Arabic text. It was written carefully, but it hasn't been checked by one.

### Privacy and Terms in every language

**What changed:** both pages in English, Turkish, Spanish and Arabic (right to left), following the app's language. Translations show a short note that the English text is the one that applies. The Privacy page now also says that the chosen language is saved on the account and in the browser, which became true with the language feature.

**How:** the legal text lives in `features/legal/text.ts`, one typed object per language (`**bold**` and `{mail}` are filled in when shown), and loads only with these pages (10 kB gzipped). The date is one ISO value shown in each language's date format.

**Why the note:** a translation can drift from the original; saying which version applies avoids two different promises. It's a common practice, not legal advice.
