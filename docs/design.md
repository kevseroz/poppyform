# Design decisions

## App look: decided from the prototype on 2026-11-30

Three directions compared on the dashboard (form list) in a throwaway `/proto.html`, with worst-case content: a two-line title, 12,480 responses, 0-response drafts, an empty account, a search with no results, light and dark.

**Chosen: Bloom.** Warm and friendly, fits the name.

- **Colors:** cream page `oklch(0.975 0.012 75)`, warm near-white surfaces, warm brown-black text `oklch(0.25 0.02 40)`. One accent: terracotta `oklch(0.55 0.15 35)` (dark mode `oklch(0.72 0.13 40)` with dark text on it).
- **Type:** Bricolage Grotesque for headings and big numbers (`.font-display`), Figtree for everything else. Body 15px, inputs 16px.
- **Shape:** pill buttons, chips and search; 1.5rem (`rounded-3xl`) cards with an 8px inner padding so the inner preview radius is 1rem.
- **Form cards** show the form's own theme color as a small preview strip, so the dashboard previews what respondents will see.
- **Status** is a soft tinted pill: green Published, amber Draft, grey Archived.
- **Danger** actions use a soft red (red text on a pale red fill), not a filled red button. Filled red and filled terracotta are too close in hue: a filled Delete would read as the primary action.
- All text and button pairs pass WCAG AA in light and dark (muted text 5.9:1, button text 5.1:1, status pills 5.3:1 or more).

**Rejected, and why:**

- **Quiet** (dense table, cool greys, blue accent, Geist): clean and efficient but anonymous. It looks like every admin tool, so it does little for a portfolio.
- **Editorial** (large Instrument Serif headlines, hairline rows, ink on paper, green accent): the most distinctive, but a display serif is hard to carry into the builder's dense three-panel layout, and the green accent clashes with green "success" states.

## Screen sketches

Rough sketches of the builder, the fill screen and the response summary, in the Bloom look with numbered notes on how each part behaves. They are a dev-only page: run `npm run dev` and open http://localhost:5173/sketches.html. They are not part of the production build.
