import { useState, type CSSProperties, type ReactNode } from 'react'
import { N, Notes } from './Note'

// One example form theme, picked by the form owner in the Theme tab. Not the app's own colors.
const theme = {
  '--f-bg': 'oklch(0.97 0.02 200)',
  '--f-text': 'oklch(0.25 0.03 220)',
  '--f-muted': 'oklch(0.48 0.03 220)',
  '--f-accent': 'oklch(0.5 0.1 200)',
  '--f-accent-fg': 'oklch(0.98 0.01 200)',
  '--f-track': 'oklch(0.9 0.03 200)',
  '--f-danger': 'oklch(0.5 0.19 25)',
} as CSSProperties

const options = ['Social media', 'A friend told me', 'Search engine', 'Other']

function Frame({
  label,
  className,
  children,
}: {
  label: string
  className: string
  children: ReactNode
}) {
  return (
    <figure className={`flex flex-col gap-2 ${className}`}>
      <figcaption className="text-sm font-medium text-text-muted">{label}</figcaption>
      <div
        style={theme}
        className="relative flex flex-1 flex-col overflow-hidden rounded-[1.75rem] border border-border bg-(--f-bg) text-(--f-text) shadow-card"
      >
        {children}
      </div>
    </figure>
  )
}

function Progress({ value }: { value: number }) {
  return (
    <div className="h-1 bg-(--f-track)">
      <div className="h-full bg-(--f-accent)" style={{ width: `${value * 100}%` }} />
    </div>
  )
}

function Choice({ compact }: { compact?: boolean }) {
  const [picked, setPicked] = useState(1)
  return (
    <div className={`flex flex-col gap-2 ${compact ? '' : 'max-w-sm'}`}>
      {options.map((o, i) => (
        <button
          key={o}
          type="button"
          onClick={() => setPicked(i)}
          className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-left transition-colors duration-150 ${
            picked === i
              ? 'bg-(--f-accent)/20 shadow-[inset_0_0_0_2px_var(--f-accent)]'
              : 'bg-(--f-accent)/8 shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--f-accent)_35%,transparent)]'
          }`}
        >
          <span
            className={`grid size-6 place-items-center rounded-md text-xs font-bold ${
              picked === i
                ? 'bg-(--f-accent) text-(--f-accent-fg)'
                : 'shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--f-accent)_50%,transparent)]'
            }`}
          >
            {String.fromCharCode(65 + i)}
          </span>
          <span className="flex-1">{o}</span>
          {picked === i && <span className="text-(--f-accent)">✓</span>}
        </button>
      ))}
    </div>
  )
}

export function Fill() {
  return (
    <div>
      <div className="flex flex-wrap items-stretch gap-6">
        <Frame label="Desktop · question 2 of 5" className="min-w-[min(100%,36rem)] flex-[2]">
          <Progress value={0.4} />
          <span className="absolute top-4 left-4">
            <N n={1} />
          </span>
          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-10 py-20">
            <p className="flex items-center gap-2 text-sm font-semibold text-(--f-accent)">
              2 → <N n={2} />
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-balance">How did you hear about us?</h2>
            <p className="mt-2 text-(--f-muted)">Pick the one that fits best.</p>
            <div className="mt-8 flex items-start gap-2">
              <div className="flex-1">
                <Choice />
              </div>
              <N n={3} />
            </div>
            <div className="mt-8 flex items-center gap-3">
              <span className="flex h-11 items-center rounded-xl bg-(--f-accent) px-5 font-semibold text-(--f-accent-fg)">
                OK ✓
              </span>
              <span className="text-sm text-(--f-muted)">
                press <kbd className="font-semibold">Enter ↵</kbd>
              </span>
              <N n={4} />
            </div>
          </div>
          <div className="absolute right-4 bottom-4 flex items-center gap-2">
            <N n={5} />
            <span className="rounded-lg bg-(--f-text)/8 px-2.5 py-1.5 text-xs font-medium">
              Made with Formbloom
            </span>
            <span className="flex overflow-hidden rounded-lg bg-(--f-accent) text-(--f-accent-fg)">
              <span className="grid size-8 place-items-center" aria-label="Previous question">
                ↑
              </span>
              <span
                className="grid size-8 place-items-center border-l border-(--f-accent-fg)/25"
                aria-label="Next question"
              >
                ↓
              </span>
            </span>
          </div>
        </Frame>

        <Frame label="Phone · email question with an error" className="w-[22rem] max-w-full">
          <Progress value={0.8} />
          <div className="flex flex-1 flex-col px-6 pt-16 pb-6">
            <p className="text-sm font-semibold text-(--f-accent)">5 →</p>
            <h2 className="mt-2 text-2xl font-semibold text-balance">Can we follow up with you?</h2>
            <p className="mt-2 text-(--f-muted)">We’ll only write about your answers.</p>
            <label className="mt-8 flex flex-col gap-2">
              <span className="sr-only">Email</span>
              <input
                type="email"
                defaultValue="deniz.kaya.gmail.com"
                aria-invalid
                className="h-12 border-b-2 border-(--f-danger) bg-transparent text-xl outline-none"
              />
            </label>
            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-(--f-danger)">
              <span aria-hidden>!</span> This email is missing an @. <N n={6} />
            </p>
            <div className="mt-auto flex items-center gap-2 pt-10">
              <span className="flex h-12 flex-1 items-center justify-center rounded-xl bg-(--f-accent) font-semibold text-(--f-accent-fg)">
                OK
              </span>
              <N n={7} />
            </div>
          </div>
        </Frame>

        <Frame label="Thank-you screen" className="w-[22rem] max-w-full">
          <Progress value={1} />
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-(--f-accent) text-2xl text-(--f-accent-fg)">
              ✓
            </span>
            <h2 className="mt-5 text-2xl font-semibold text-balance">Thanks, that really helps!</h2>
            <p className="mt-2 text-pretty text-(--f-muted)">
              Your answers were sent. You can close this tab.
            </p>
            <span className="mt-8 flex items-center gap-2 text-sm font-medium">
              Make your own form with Formbloom → <N n={8} />
            </span>
          </div>
        </Frame>
      </div>

      <Notes
        items={[
          'A thin progress bar counts questions the person will actually see, so logic jumps don’t make it stall or leap backwards.',
          'One question per screen. On Next, the old question moves up and fades out and the new one comes in from below (about 250 ms). With reduced motion it is a quick fade.',
          'Keyboard: A/B/C… picks an option, the arrow keys move between options, Tab works as usual. Clicking an option in a single-choice question moves on by itself after a short pause.',
          'Enter moves on from any question except long text, where Enter adds a new line and Cmd/Ctrl+Enter moves on.',
          'Up/down buttons go back and forward. Going back keeps the answers. A small badge links to Formbloom (it can be hidden later).',
          'Errors appear under the field in plain words, with an icon as well as color. The server checks the same rules again when the form is sent.',
          'On phones the OK button stays above the keyboard and the home-indicator area. Text inputs are 16px or larger so iOS doesn’t zoom in, and email fields open the email keyboard.',
          'The thank-you screen uses the text from the builder. Answers are sent once, before this screen appears, and a failed send can be retried here.',
          'Everything here uses the form’s own theme (colors, font, corner radius, background image), set through CSS variables. The Formbloom look only shows in the badge.',
        ]}
      />
    </div>
  )
}
