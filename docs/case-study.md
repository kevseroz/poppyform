# Poppyform: forms people enjoy filling in

A form and survey builder, designed and built end to end: product decisions, interface, API,
database and deployment.

**Live:** [www.poppyform.com](https://www.poppyform.com) (try the demo, no sign-up)

| Role                                      | Frontend                                             | Backend                                       |
| ----------------------------------------- | ---------------------------------------------------- | --------------------------------------------- |
| Product design and full-stack development | React, TypeScript, Tailwind, TanStack Query, Zustand | Node, Express, Prisma, PostgreSQL (Neon), Zod |

![The builder: questions on the left, a live preview in the middle, settings on the right](screenshots/builder.png)

## The problem

Most online forms are one long page of fields. On a phone that means pinching, scrolling and
losing your place, and many people give up halfway. The tools that do better are often expensive
or packed with features a café owner or a meetup organizer never needs.

**Who it's for:** small businesses collecting feedback, people running events, and product teams
sending quick surveys. They want something that looks good without a designer and answers they
can understand without a spreadsheet.

## Goals

1. People filling in a form can finish quickly, on any device, with a keyboard or a thumb.
2. Owners can build a form in minutes and never lose work.
3. Owners understand their results at a glance and can still export everything.

## Design decisions

### One question per screen

It keeps attention on one thing, works well with a keyboard (Enter, letter keys) and fits a phone
without scrolling. A progress bar and a back button make up for not seeing everything at once.

_Considered instead:_ a classic long page. Faster to scan, but it feels like paperwork, especially
on a phone.

### Autosave with undo, no Save button

Nobody should lose work to a closed tab. Edits save about a second after typing stops, and undo
covers mistakes. A small indicator says "Saved" or "Saving…".

_Considered instead:_ a Save button. Familiar, but easy to forget.

### Publishing makes a frozen copy

Editing a live form could break answers from people halfway through it. Each publish creates a
version; every response is tied to the version that person saw, and edits stay private until the
owner publishes again.

_Considered instead:_ editing the live form directly. Simpler, but old answers could end up
matching the wrong questions.

### Logic only jumps forward

"If they answer X, go to question 5" is easy to understand, and forward-only jumps can never trap
someone in a loop. Broken rules (a deleted target, a jump backwards) are flagged and block
publishing.

_Considered instead:_ "Show this question if…" conditions on every question. Flexible, but hard to
see the whole flow.

### Three colors in, every other shade worked out

Owners pick background, text and accent. Hint text, lines and button text are derived so they
always pass contrast checks, and a warning appears when the three chosen colors don't.

_Considered instead:_ a color picker for every element. More control, and an easy way to make an
unreadable form.

### A chart that fits each question

Bars for choices, a 0–10 column chart and a score for NPS, stars for ratings, average and median
for numbers, and the latest quotes for text. Each type answers a different question, so one chart
type for all of them would hide something.

_Considered instead:_ a table of raw answers only. Complete, but nobody reads 200 rows.

### A warm look instead of default blue

Cream and terracotta, a characterful display font and soft shapes make it feel friendly and
different from most SaaS tools. I compared a few directions on sketch pages before building.

_Considered instead:_ a neutral blue interface. Safe, but forgettable.

| Filling in a form                                                           | Themes                                                                            |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![A form being filled in, one question on the screen](screenshots/fill.png) | ![The Design tab with presets, colors and a live preview](screenshots/design.png) |
| **Logic**                                                                   | **Results**                                                                       |
| ![The Logic tab listing jump rules](screenshots/logic.png)                  | ![Summary numbers and a chart per question](screenshots/results.png)              |

## Under the hood

- **One set of rules everywhere.** Question types, answer checks and the logic engine live in a
  shared package used by the browser and the server, so the error someone sees while filling in a
  form is exactly the one the server would give.
- **Counting in the database.** Results are worked out in SQL (grouping, medians, a window
  function for the latest answers), so the server sends back counts instead of thousands of rows.
- **Safe by default.** Passwords hashed with bcrypt, a session cookie scripts can't read, rate
  limits on sign-in and submissions, a spam honeypot, and CSV exports protected against
  spreadsheet formulas.
- **Privacy by design.** No analytics or tracking, only a device type stored with each response,
  and owners can delete their account with everything in it.
- **Tested where it matters.** Unit tests for the logic engine, answer checks and theme contrast,
  plus an end-to-end test of the main flow (sign up, build, publish, fill in, see the answer),
  which also runs against the live site.

## What I'd build next

- File upload questions and a background image for themes (needs file storage).
- Shared workspaces, so a team can edit forms together.
- Email or Slack notifications for new responses.
- Saving partial answers, so people can come back later.
