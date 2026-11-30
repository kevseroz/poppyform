import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { N, Notes } from './Note'

const questions = [
  { type: 'Welcome', title: 'Help us make Formbloom better' },
  { type: 'NPS', title: 'How likely are you to recommend us to a friend?' },
  { type: 'Single choice', title: 'How did you hear about us?' },
  { type: 'Rating', title: 'How easy was it to build your first form?' },
  { type: 'Long text', title: 'What should we improve first? Tell us anything, big or small.' },
  { type: 'Email', title: 'Can we follow up with you?' },
  { type: 'Thank you', title: 'Thanks, that really helps!' },
]
const tabs = ['Questions', 'Logic', 'Theme', 'Share', 'Responses']

function Toggle({ label, initial }: { label: string; initial: boolean }) {
  const [on, setOn] = useState(initial)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setOn(!on)}
      className="flex w-full items-center justify-between gap-3 rounded-lg py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-ring"
    >
      {label}
      <span
        className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150 ${on ? 'bg-accent' : 'bg-border'}`}
      >
        <span
          className={`size-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${on ? 'translate-x-4' : ''}`}
        />
      </span>
    </button>
  )
}

function Handle() {
  return (
    <svg
      width="10"
      height="16"
      viewBox="0 0 10 16"
      fill="currentColor"
      aria-hidden
      className="shrink-0 text-text-muted/60"
    >
      {[3, 8, 13].flatMap((y) => [
        <circle key={`a${y}`} cx="3" cy={y} r="1.2" />,
        <circle key={`b${y}`} cx="7" cy={y} r="1.2" />,
      ])}
    </svg>
  )
}

export function Builder() {
  const [selected, setSelected] = useState(2)

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-border bg-bg shadow-card">
        {/* Top bar */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-2.5">
          <span className="text-sm text-text-muted">← Forms</span>
          <span className="font-display font-semibold">Customer feedback survey</span>
          <span className="flex items-center gap-1.5 text-sm text-text-muted">
            <span className="text-success">✓</span> Saved <N n={1} />
          </span>
          <nav className="mx-auto flex items-center gap-1" aria-label="Builder sections">
            {tabs.map((t, i) => (
              <span
                key={t}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${i === 0 ? 'bg-text text-bg' : 'text-text-muted'}`}
              >
                {t}
              </span>
            ))}
            <N n={2} className="ml-1" />
          </nav>
          <div className="flex items-center gap-2">
            <span className="flex gap-1 text-text-muted" aria-label="Undo and redo">
              <span className="grid size-9 place-items-center rounded-full">↶</span>
              <span className="grid size-9 place-items-center rounded-full opacity-40">↷</span>
            </span>
            <N n={3} />
            <Button variant="secondary" size="sm">
              Preview
            </Button>
            <Button size="sm">Publish changes</Button>
            <N n={4} />
          </div>
        </div>

        <div className="grid min-h-[40rem] grid-cols-[17rem_1fr_19rem]">
          {/* Left: question list */}
          <aside className="flex flex-col border-r border-border bg-surface p-3">
            <p className="flex items-center gap-2 px-2 pb-2 text-xs font-semibold tracking-wide text-text-muted uppercase">
              Questions <N n={5} />
            </p>
            <ol className="flex flex-col gap-1">
              {questions.map((q, i) => {
                const numbered = i > 0 && i < questions.length - 1
                return (
                  <li key={q.title}>
                    <button
                      type="button"
                      onClick={() => setSelected(i)}
                      className={`flex w-full items-start gap-2.5 rounded-xl px-2 py-2.5 text-left text-sm transition-colors duration-150 ${
                        selected === i
                          ? 'bg-accent/10 shadow-[inset_0_0_0_1px_var(--accent)]'
                          : 'hover:bg-surface-muted'
                      }`}
                    >
                      <span className="mt-0.5">
                        {numbered ? <Handle /> : <span className="block w-2.5" />}
                      </span>
                      <span className="w-5 shrink-0 font-display font-semibold text-text-muted tabular-nums">
                        {numbered ? i : ''}
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 font-medium">{q.title}</span>
                        <span className="text-xs text-text-muted">{q.type}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="mt-3 rounded-2xl border border-dashed border-border p-3">
              <p className="flex items-center gap-2 pb-2 text-sm font-medium">
                + Add question <N n={6} />
              </p>
              <div className="grid grid-cols-2 gap-1 text-xs text-text-muted">
                {[
                  'Short text',
                  'Long text',
                  'Email',
                  'Number',
                  'Single choice',
                  'Multiple choice',
                  'Dropdown',
                  'Rating',
                  'NPS',
                  'Date',
                  'Yes / No',
                ].map((t) => (
                  <span key={t} className="rounded-lg bg-surface-muted px-2 py-1.5">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </aside>

          {/* Center: live preview */}
          <section className="flex flex-col bg-surface-muted p-5">
            <div className="flex items-center justify-between pb-4">
              <span className="flex items-center gap-2 text-sm font-medium text-text-muted">
                Live preview <N n={7} />
              </span>
              <span className="flex rounded-full bg-surface p-1 text-xs font-medium shadow-[0_0_0_1px_var(--border)]">
                <span className="rounded-full bg-text px-3 py-1 text-bg">Desktop</span>
                <span className="px-3 py-1 text-text-muted">Phone</span>
              </span>
            </div>
            <div
              className="flex flex-1 flex-col rounded-2xl p-10 shadow-card"
              style={{ background: 'oklch(0.975 0.012 75)', color: 'oklch(0.25 0.02 40)' }}
            >
              <div className="h-1 rounded-full" style={{ background: 'oklch(0.9 0.02 65)' }}>
                <div
                  className="h-full w-2/5 rounded-full"
                  style={{ background: 'oklch(0.55 0.15 35)' }}
                />
              </div>
              <div className="my-auto max-w-lg">
                <p className="text-sm font-semibold" style={{ color: 'oklch(0.55 0.15 35)' }}>
                  2 →
                </p>
                <p className="mt-2 text-2xl font-semibold text-balance">
                  How did you hear about us?
                </p>
                <div className="mt-6 flex flex-col gap-2">
                  {['Social media', 'A friend told me', 'Search engine', 'Other'].map((o, i) => (
                    <span
                      key={o}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
                      style={{
                        background: 'oklch(0.55 0.15 35 / 0.08)',
                        boxShadow: 'inset 0 0 0 1px oklch(0.55 0.15 35 / 0.35)',
                      }}
                    >
                      <span
                        className="grid size-6 place-items-center rounded-md text-xs font-bold"
                        style={{ boxShadow: 'inset 0 0 0 1px oklch(0.55 0.15 35 / 0.5)' }}
                      >
                        {String.fromCharCode(65 + i)}
                      </span>
                      {o}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Right: settings */}
          <aside className="flex flex-col gap-4 border-l border-border bg-surface p-4">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-text-muted uppercase">
              Question settings <N n={8} />
            </p>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Type</span>
              <span className="flex h-11 items-center justify-between rounded-xl border border-border px-3.5 text-sm">
                Single choice <span className="text-text-muted">▾</span>
              </span>
            </div>
            <Input label="Question" defaultValue="How did you hear about us?" />
            <Input label="Description" placeholder="Optional help text" />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Options</span>
              {['Social media', 'A friend told me', 'Search engine'].map((o) => (
                <span
                  key={o}
                  className="flex h-10 items-center gap-2 rounded-xl border border-border px-2.5 text-sm"
                >
                  <Handle /> <span className="flex-1">{o}</span>{' '}
                  <span className="text-text-muted">×</span>
                </span>
              ))}
              <span className="px-1 text-sm font-medium text-accent">+ Add option</span>
            </div>
            <div className="flex flex-col border-t border-border pt-3">
              <Toggle label="Required" initial />
              <Toggle label="Add an “Other” option" initial />
              <Toggle label="Shuffle options" initial={false} />
            </div>
            <p className="flex items-start gap-2 rounded-xl bg-surface-muted p-3 text-sm text-text-muted">
              <span>
                1 logic rule uses this question.{' '}
                <span className="font-medium text-accent">Open Logic →</span>
              </span>
              <N n={9} />
            </p>
            <Button variant="danger" size="sm" className="mt-auto self-start">
              Delete question
            </Button>
          </aside>
        </div>
      </div>

      <Notes
        items={[
          'Autosave. Every change is saved after a short pause (debounce, then PATCH). The label goes “Saving…” → “Saved”, and shows “Offline, will retry” if the request fails. There is no Save button.',
          'One builder, five tabs. Logic and Theme edit the same draft; Share has the link, QR code and unpublish; Responses opens the summary.',
          'Undo and redo (Ctrl+Z / Ctrl+Shift+Z) for every change in the builder, not only text edits.',
          'Before the first publish the button says “Publish”. Once published, edits stay in the draft and respondents keep seeing the old version until “Publish changes”. The button is quiet when there is nothing new to publish.',
          'Drag a question by its handle to reorder. Welcome and Thank you screens stay pinned to the top and bottom. Clicking a question selects it for the preview and settings.',
          'Add question opens the type list. The new question is added under the selected one and selected right away, with its title field focused.',
          'The preview is the real fill screen in the form’s own theme, showing the selected question. Desktop / Phone switches its width.',
          'Settings change with the question type: choices for choice questions, min/max for numbers, scale labels for ratings.',
          'If a question is used by a logic rule, deleting it or changing its type first asks for confirmation and names the rule that will break.',
          'Desktop first. Below about 1,024px the settings panel becomes a drawer, and on phones the builder shows the list and opens one question at a time.',
        ]}
      />
    </div>
  )
}
