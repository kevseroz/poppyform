import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { FormDetail } from '@formbloom/shared'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Badge } from '@/components/ui/Badge'
import { Preview } from '@/features/builder/Preview'
import { QuestionList } from '@/features/builder/QuestionList'
import { SaveIndicator } from '@/features/builder/SaveIndicator'
import { Settings } from '@/features/builder/Settings'
import { useBuilder } from '@/features/builder/store'
import { TitleEditor } from '@/features/builder/TitleEditor'
import { useAutosave } from '@/features/builder/useAutosave'
import { useForm } from '@/features/forms/queries'
import { ApiError } from '@/lib/api'

const statusBadge = {
  published: { label: 'Published', tone: 'success' },
  draft: { label: 'Draft', tone: 'warning' },
  archived: { label: 'Archived', tone: 'neutral' },
} as const

const backLink =
  'shrink-0 rounded-full px-2 py-1 text-sm font-medium text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function BuilderPage() {
  const { id = '' } = useParams()
  const form = useForm(id)
  const load = useBuilder((s) => s.load)
  // One token per visit. The editor shows once the store holds the draft loaded by this
  // visit, never a draft left over from an earlier one.
  const [session] = useState(() => crypto.randomUUID())
  const ready = useBuilder((s) => s.session === session)

  // Load only from a fresh fetch, so the editor never starts from an old cached copy.
  useEffect(() => {
    if (!ready && form.data && form.isFetchedAfterMount) {
      load(form.data.id, form.data.draftContent, session)
    }
  }, [ready, form.data, form.isFetchedAfterMount, load, session])

  if (form.isError) {
    const missing = form.error instanceof ApiError && form.error.status === 404
    return (
      <div className="mx-auto max-w-xl px-4 pt-20 text-center">
        <p className="font-display text-2xl font-semibold">
          {missing ? 'This form doesn’t exist' : 'This form didn’t load'}
        </p>
        <p className="mt-1.5 text-text-muted">
          {missing ? 'It may have been deleted, or the link is wrong.' : form.error.message}
        </p>
        <Link to="/forms" className={`${backLink} mt-6 inline-block`}>
          ← Your forms
        </Link>
      </div>
    )
  }

  if (!form.data || !ready) {
    return (
      <div className="grid min-h-dvh place-items-center" aria-label="Loading form">
        <span className="size-6 animate-spin rounded-full border-2 border-accent border-r-transparent" />
      </div>
    )
  }

  return <Builder form={form.data} />
}

function useUndoShortcuts() {
  const undo = useBuilder((s) => s.undo)
  const redo = useBuilder((s) => s.redo)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return
      if ((e.target as HTMLElement).closest('[data-native-undo]')) return
      const key = e.key.toLowerCase()
      // Fields in the builder are driven by the store, so its undo replaces the browser's.
      if (key === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (key === 'y' && e.ctrlKey) {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo])
}

const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
const mod = isMac ? '⌘' : 'Ctrl+'

const iconButton =
  'grid size-9 place-items-center rounded-full text-lg text-text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-35'

function Builder({ form }: { form: FormDetail }) {
  // Read once by useAutosave: the revision the draft was loaded at.
  const status = useAutosave(form.id, form.draftRevision)
  const canUndo = useBuilder((s) => s.past.length > 0)
  const canRedo = useBuilder((s) => s.future.length > 0)
  const undo = useBuilder((s) => s.undo)
  const redo = useBuilder((s) => s.redo)
  const [titleError, setTitleError] = useState<string | null>(null)
  useUndoShortcuts()

  const badge = statusBadge[form.status]

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface px-3 py-2">
        <Link to="/forms" className={backLink}>
          ← Forms
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <TitleEditor form={form} onError={setTitleError} />
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
        <SaveIndicator status={status} titleError={titleError} />
        <div className="flex items-center">
          <button
            type="button"
            className={iconButton}
            onClick={undo}
            disabled={!canUndo}
            aria-label="Undo"
            title={`Undo (${mod}Z)`}
          >
            ↶
          </button>
          <button
            type="button"
            className={iconButton}
            onClick={redo}
            disabled={!canRedo}
            aria-label="Redo"
            title={`Redo (${isMac ? '⇧⌘Z' : 'Ctrl+Shift+Z'})`}
          >
            ↷
          </button>
          <ThemeToggle />
        </div>
      </header>

      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[18rem_minmax(0,1fr)_21rem]">
        <aside
          aria-label="Questions"
          className="border-b border-border bg-surface lg:overflow-y-auto lg:border-r lg:border-b-0"
        >
          <QuestionList />
        </aside>
        <section aria-label="Preview" className="min-h-[32rem] bg-surface-muted lg:overflow-y-auto">
          <Preview />
        </section>
        <aside
          aria-label="Settings"
          className="border-t border-border bg-surface lg:overflow-y-auto lg:border-t-0 lg:border-l"
        >
          <Settings />
        </aside>
      </div>
    </div>
  )
}
