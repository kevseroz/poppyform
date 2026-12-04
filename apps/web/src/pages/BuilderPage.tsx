import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import type { FormDetail } from '@poppyform/shared'
import { ArrowLeftIcon, EyeIcon, RedoIcon, UndoIcon } from '@/components/icons'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Badge } from '@/components/ui/Badge'
import { DesignPanel } from '@/features/builder/DesignPanel'
import { LogicPanel } from '@/features/builder/LogicPanel'
import { Preview } from '@/features/builder/Preview'
import { QuestionList } from '@/features/builder/QuestionList'
import { SaveIndicator } from '@/features/builder/SaveIndicator'
import { Settings } from '@/features/builder/Settings'
import { SharePanel } from '@/features/builder/SharePanel'
import { useBuilder } from '@/features/builder/store'
import { TitleEditor } from '@/features/builder/TitleEditor'
import { useAutosave } from '@/features/builder/useAutosave'
import { useLogicIssues } from '@/features/builder/useLogicIssues'
import { useForm, usePublishForm } from '@/features/forms/queries'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { ApiError } from '@/lib/api'
import { Loader } from '@/components/ui/Loader'

// Charts (Recharts) load only when the Responses tab is opened.
const ResultsPanel = lazy(() => import('@/features/results/ResultsPanel'))
// The full-screen preview brings the fill page's animations; load it when first opened.
const FullPreview = lazy(() => import('@/features/builder/FullPreview'))

const statusTone = { published: 'success', draft: 'warning', archived: 'neutral' } as const
const tabs = ['questions', 'logic', 'design', 'share', 'responses'] as const

const backLink =
  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-sm font-medium text-text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function BuilderPage() {
  const { t } = useTranslation()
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
          {missing ? t('builder.missing') : t('builder.loadFailed')}
        </p>
        <p className="mt-1.5 text-text-muted">
          {missing ? t('builder.missingBody') : form.error.message}
        </p>
        <Link to="/forms" className={`${backLink} mt-6 inline-block`}>
          <ArrowLeftIcon size={16} />
          {t('common.yourForms')}
        </Link>
      </div>
    )
  }

  if (!form.data || !ready) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Loader size={36} label={t('builder.loadingForm')} />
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
  const { t } = useTranslation()
  // Read once by useAutosave: the revision the draft was loaded at.
  const { status, saveNow } = useAutosave(form.id, form.draftRevision)
  const publish = usePublishForm()
  const select = useBuilder((s) => s.select)
  const [tab, setTab] = useState<(typeof tabs)[number]>('questions')
  const [problems, setProblems] = useState<{ id: string; message: string }[]>([])
  const canUndo = useBuilder((s) => s.past.length > 0)
  const canRedo = useBuilder((s) => s.future.length > 0)
  const undo = useBuilder((s) => s.undo)
  const redo = useBuilder((s) => s.redo)
  const [titleError, setTitleError] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const hasQuestions = useBuilder((s) => s.draft.questions.length > 0)
  const logicIssues = useLogicIssues().count
  useUndoShortcuts()

  const live = form.status === 'published'
  const unsaved = status.kind !== 'saved'
  const upToDate = live && !unsaved && form.publishedRevision === form.draftRevision

  async function doPublish() {
    setProblems([])
    // Publish exactly what's on screen: make sure the last edits reached the server first.
    if (!(await saveNow())) {
      setProblems([{ id: 'general', message: t('builder.saveFailed') }])
      return
    }
    publish.mutate(form.id, {
      onSuccess: () => setTab('share'),
      onError: (err) => {
        const issues = err instanceof ApiError ? err.issues : undefined
        setProblems(
          issues
            ? Object.entries(issues).flatMap(([id, messages]) =>
                messages.map((message) => ({ id, message })),
              )
            : [{ id: 'general', message: err.message }],
        )
      },
    })
  }

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b sm:gap-x-3 border-border bg-surface px-3 py-2">
        <Link to="/forms" className={backLink} aria-label={t('builder.back')}>
          <ArrowLeftIcon size={16} />
          <span className="max-sm:sr-only">{t('builder.formsShort')}</span>
        </Link>
        {/* On a phone the title gets its own row under the actions, so it is never squeezed. */}
        <div className="order-last flex min-w-0 basis-full items-center gap-2 sm:order-none sm:flex-1 sm:basis-0">
          <TitleEditor form={form} onError={setTitleError} />
          <Badge tone={statusTone[form.status]}>{t(`forms.status.${form.status}`)}</Badge>
        </div>
        <span className="ms-auto sm:ms-0">
          <SaveIndicator status={status} titleError={titleError} />
        </span>
        <div className="flex items-center">
          <button
            type="button"
            className={iconButton}
            onClick={undo}
            disabled={!canUndo}
            aria-label={t('builder.undo')}
            title={t('builder.undoTitle', { keys: `${mod}Z` })}
          >
            <UndoIcon />
          </button>
          <button
            type="button"
            className={iconButton}
            onClick={redo}
            disabled={!canRedo}
            aria-label={t('builder.redo')}
            title={t('builder.redoTitle', { keys: isMac ? '⇧⌘Z' : 'Ctrl+Shift+Z' })}
          >
            <RedoIcon />
          </button>
          <span className="hidden sm:contents">
            <ThemeToggle />
          </span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          aria-label={t('builder.previewButton')}
          // Icon only on phones, so the header still fits on one row.
          className="max-sm:w-9 max-sm:px-0"
          onClick={() => setPreviewing(true)}
          disabled={!hasQuestions}
          title={hasQuestions ? t('builder.previewTitle') : t('builder.addQuestionFirst')}
        >
          <EyeIcon size={16} />
          <span className="max-sm:sr-only">{t('builder.previewButton')}</span>
        </Button>
        <Button
          size="sm"
          onClick={doPublish}
          loading={publish.isPending}
          disabled={upToDate}
          title={upToDate ? t('builder.everythingLive') : undefined}
        >
          {upToDate
            ? t('builder.published')
            : live
              ? t('builder.publishChanges')
              : t('builder.publish')}
        </Button>
      </header>

      <nav
        aria-label={t('builder.sections')}
        className="flex gap-1 overflow-x-auto border-b border-border bg-surface px-3 py-1.5"
      >
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            aria-current={tab === name ? 'page' : undefined}
            onClick={() => setTab(name)}
            className={cn(
              'h-8 shrink-0 rounded-full px-3 text-sm font-medium transition-colors sm:px-3.5 duration-150 focus-visible:outline-2 focus-visible:outline-ring',
              tab === name ? 'bg-text text-bg' : 'text-text-muted hover:text-text',
            )}
          >
            {t(`builder.tabs.${name}`)}
            {name === 'logic' && logicIssues > 0 && (
              <span
                aria-label={t('builder.toCheck', { count: logicIssues })}
                className="ms-1.5 inline-grid size-5 place-items-center rounded-full bg-warning-soft text-xs text-warning tabular-nums"
              >
                {logicIssues}
              </span>
            )}
          </button>
        ))}
      </nav>

      {problems.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-start gap-x-4 gap-y-1 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <p className="font-semibold">{t('builder.fixThese')}</p>
          <ul className="flex flex-1 flex-col gap-1">
            {problems.map((p, i) => (
              <li key={i}>
                {p.id.startsWith('q_') || p.id.startsWith('r_') ? (
                  <button
                    type="button"
                    onClick={() => {
                      // q_… is a question to fix; r_… is a logic rule.
                      if (p.id.startsWith('r_')) return setTab('logic')
                      setTab('questions')
                      select(p.id)
                    }}
                    className="rounded-sm text-start underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {p.message}
                  </button>
                ) : (
                  p.message
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setProblems([])}
            className="font-medium underline underline-offset-4"
          >
            {t('common.dismiss')}
          </button>
        </div>
      )}

      {tab === 'share' ? (
        <div className="flex-1 overflow-y-auto bg-bg">
          <SharePanel form={form} onPublish={doPublish} publishing={publish.isPending} />
        </div>
      ) : tab === 'responses' ? (
        <div className="flex-1 overflow-y-auto bg-bg">
          <Suspense
            fallback={
              <div
                aria-label={t('builder.loadingResults')}
                className="mx-auto mt-8 h-64 max-w-5xl animate-pulse rounded-3xl bg-surface-muted"
              />
            }
          >
            <ResultsPanel form={form} />
          </Suspense>
        </div>
      ) : tab === 'logic' ? (
        <div className="flex-1 overflow-y-auto bg-bg">
          <LogicPanel onOpenQuestions={() => setTab('questions')} />
        </div>
      ) : tab === 'design' ? (
        <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside
            aria-label={t('builder.regions.design')}
            className="order-2 border-t border-border bg-surface lg:order-none lg:overflow-y-auto lg:border-t-0 lg:border-e"
          >
            <DesignPanel />
          </aside>
          <section
            aria-label={t('builder.regions.preview')}
            className="min-h-[32rem] bg-surface-muted lg:overflow-y-auto"
          >
            <Preview design onFullScreen={() => setPreviewing(true)} />
          </section>
        </div>
      ) : (
        <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[18rem_minmax(0,1fr)_21rem]">
          <aside
            aria-label={t('builder.regions.questions')}
            className="border-b border-border bg-surface lg:overflow-y-auto lg:border-e lg:border-b-0"
          >
            <QuestionList onOpenLogic={() => setTab('logic')} />
          </aside>
          <section
            aria-label={t('builder.regions.editor')}
            className="min-h-[32rem] bg-surface-muted lg:overflow-y-auto"
          >
            <Preview onFullScreen={() => setPreviewing(true)} />
          </section>
          <aside
            aria-label={t('builder.regions.settings')}
            className="border-t border-border bg-surface lg:overflow-y-auto lg:border-t-0 lg:border-s"
          >
            <Settings />
          </aside>
        </div>
      )}

      {previewing && (
        <Suspense fallback={null}>
          <FullPreview title={form.title} onClose={() => setPreviewing(false)} />
        </Suspense>
      )}
    </div>
  )
}
