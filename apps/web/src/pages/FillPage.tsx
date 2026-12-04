import { useQuery } from '@tanstack/react-query'
// LazyMotion + m loads only the DOM animation features (~15 kB instead of the full library).
import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import {
  answersOnPath,
  nextIndex,
  pathFor,
  publicFormSchema,
  validateAnswer,
  type AnswerValue,
  type Answers,
  type Msg,
  type PublicForm,
  type Question,
} from '@poppyform/shared'
import { ChevronDownIcon, ChevronUpIcon } from '@/components/icons'
import { FormTheme } from '@/features/form-view/FormTheme'
import {
  displayOptions,
  OTHER,
  QuestionView,
  ThankYouView,
  WelcomeView,
  type AnswerChange,
} from '@/features/form-view/QuestionView'
import { loadLocale, useMsg } from '@/i18n'
import { FormLanguage } from '@/i18n/FormLanguage'
import { api, ApiError } from '@/lib/api'
import { Loader } from '@/components/ui/Loader'

/** -1 = welcome screen, 0…n-1 = questions, n = thank-you screen. */
type Step = number

type Saved = {
  versionId: string
  answers: Answers
  step: Step
  /** The steps visited before this one, so Back retraces the person's own path. */
  history: Step[]
  responseId: string | null
  orders: Record<string, string[]>
}

const storageKey = (slug: string) => `poppyform:fill:${slug}`

/** Answers survive a refresh of this tab. sessionStorage is per tab and gone when it closes. */
function loadSaved(form: PublicForm): Saved | null {
  try {
    const raw = sessionStorage.getItem(storageKey(form.slug))
    const saved = raw ? (JSON.parse(raw) as Saved) : null
    // A new version may have different questions: start over rather than mix them up.
    return saved?.versionId === form.versionId ? saved : null
  } catch {
    return null
  }
}

function shuffled<T>(items: T[]) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

/** One random option order per person, kept for the whole visit. */
function optionOrders(questions: Question[]) {
  const orders: Record<string, string[]> = {}
  for (const q of questions) {
    if ('shuffle' in q && q.shuffle) orders[q.id] = shuffled(q.options.map((o) => o.id))
  }
  return orders
}

export function FillPage() {
  const { t } = useTranslation()
  const { slug = '' } = useParams()
  const form = useQuery({
    queryKey: ['public-form', slug],
    queryFn: async () => {
      const data = publicFormSchema.parse(await api(`/public/forms/${slug}`))
      // Fetch the form's language before showing it, so its buttons don't flash in another.
      await loadLocale(data.content.locale)
      return data
    },
    retry: false,
    refetchOnWindowFocus: false,
  })

  useEffect(() => {
    if (form.data) document.title = form.data.title
  }, [form.data])

  if (form.isPending) {
    return (
      <Shell>
        <Loader size={36} label={t('fill.loading')} className="text-(--f-accent)" />
      </Shell>
    )
  }
  if (form.isError) {
    const status = form.error instanceof ApiError ? form.error.status : 0
    return (
      <Shell>
        <Message
          title={
            status === 404
              ? t('fill.missing')
              : status === 410
                ? t('fill.closed')
                : t('fill.loadFailed')
          }
          body={
            status === 404
              ? t('fill.missingBody')
              : status === 410
                ? t('fill.closedBody')
                : form.error.message
          }
        />
      </Shell>
    )
  }
  return <Fill key={form.data.versionId} form={form.data} />
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <FormTheme className="grid min-h-dvh place-items-center px-6 text-center">{children}</FormTheme>
  )
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-semibold text-balance">{title}</h1>
      <p className="mt-2 text-pretty text-(--f-muted)">{body}</p>
      <MadeWith className="mt-10 flex" />
    </div>
  )
}

function MadeWith({ className }: { className?: string }) {
  const { t } = useTranslation()
  const link =
    'rounded-(--f-radius-sm) px-2.5 py-1.5 text-xs font-medium text-(--f-muted) hover:text-(--f-text) focus-visible:outline-2 focus-visible:outline-(--f-accent)'
  return (
    <div className={`flex-wrap items-center gap-1 ${className ?? ''}`}>
      <Link to="/" className={`${link} bg-(--f-text)/6`}>
        {t('fill.madeWith')}
      </Link>
      <Link to="/privacy" className={link}>
        {t('fill.privacy')}
      </Link>
    </div>
  )
}

function isTyping(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true
  return el instanceof HTMLInputElement && !['radio', 'checkbox'].includes(el.type)
}

/**
 * preview: the builder's full-screen preview. Same screens and logic, but nothing is sent to
 * the server or kept in the tab, and it fills its container instead of the whole window.
 */
export function Fill({ form, preview = false }: { form: PublicForm; preview?: boolean }) {
  // The form's language, not the visitor's app setting: the owner chose it.
  return (
    <FormLanguage locale={form.content.locale}>
      <FillScreens form={form} preview={preview} />
    </FormLanguage>
  )
}

function FillScreens({ form, preview }: { form: PublicForm; preview: boolean }) {
  const { t } = useTranslation()
  const tm = useMsg()
  const { questions, screens } = form.content
  const total = questions.length
  const reduceMotion = useReducedMotion()

  const [saved] = useState(() => (preview ? null : loadSaved(form)))
  const [answers, setAnswers] = useState<Answers>(saved?.answers ?? {})
  const [step, setStep] = useState<Step>(saved?.step ?? (screens.welcome.enabled ? -1 : 0))
  const [history, setHistory] = useState<Step[]>(saved?.history ?? [])
  const [orders] = useState(() => saved?.orders ?? optionOrders(questions))
  const [direction, setDirection] = useState<1 | -1>(1)
  // A check's message (shown in the reader's language) or the API's text.
  const [errors, setErrors] = useState<Record<string, Msg | string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [banner, setBanner] = useState<string | null>(null)

  // Latest answers for timers and key handlers, which outlive the render that made them.
  const answersRef = useRef(answers)
  useLayoutEffect(() => {
    answersRef.current = answers
  })
  const responseId = useRef<string | null>(saved?.responseId ?? null)
  const starting = useRef<Promise<string | null> | null>(null)
  const honeypot = useRef<HTMLInputElement>(null)
  const advanceTimer = useRef<number | undefined>(undefined)
  const sending = useRef(false)

  // Keep progress in this tab until the answers are sent.
  useEffect(() => {
    if (preview) return
    if (step >= total) {
      sessionStorage.removeItem(storageKey(form.slug))
      return
    }
    try {
      const data: Saved = {
        versionId: form.versionId,
        answers,
        step,
        history,
        responseId: responseId.current,
        orders,
      }
      sessionStorage.setItem(storageKey(form.slug), JSON.stringify(data))
    } catch {
      // Private mode or full storage: filling still works, it just won't survive a refresh.
    }
  }, [answers, step, history, orders, form, total, preview])

  /** Tell the server someone started (once), so unfinished responses can be counted. */
  const ensureStarted = useCallback(() => {
    if (preview) return Promise.resolve('preview')
    if (responseId.current) return Promise.resolve(responseId.current)
    starting.current ??= api(`/public/forms/${form.slug}/responses`, {
      locale: form.content.locale,
      method: 'POST',
      body: { versionId: form.versionId },
    })
      .then((r) => {
        responseId.current = (r as { id: string }).id
        return responseId.current
      })
      .catch((err) => {
        starting.current = null
        if (err instanceof ApiError && err.status === 409) setBanner(err.message)
        if (err instanceof ApiError && err.status === 410) setBanner(t('fill.justClosed'))
        return null
      })
    return starting.current
  }, [form.slug, form.versionId, form.content.locale, preview, t])

  const go = useCallback((next: Step, dir: 1 | -1) => {
    window.clearTimeout(advanceTimer.current)
    setDirection(dir)
    setStep(next)
  }, [])

  /** Move forward and remember where we came from. */
  const forward = useCallback(
    (to: Step) => {
      setHistory((h) => [...h, step])
      go(to, 1)
    },
    [go, step],
  )

  const submit = useCallback(async () => {
    if (preview) return go(total, 1)
    // One send at a time: an auto-advance and a click on Submit can land together.
    if (sending.current) return
    sending.current = true
    setSubmitting(true)
    setBanner(null)
    try {
      const id = await ensureStarted()
      if (!id) {
        setBanner((b) => b ?? t('fill.sendFailed'))
        return
      }
      await api(`/public/forms/${form.slug}/responses/${id}/complete`, {
        locale: form.content.locale,
        method: 'POST',
        body: {
          // Only questions on this person's path; answers left from a branch they backed out of go.
          answers: answersOnPath(form.content, answersRef.current),
          website: honeypot.current?.value || undefined,
        },
      })
      go(total, 1)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) return go(total, 1) // already sent
      if (err instanceof ApiError && err.status === 400 && err.issues) {
        // Same validator as the server, so this is rare; take the person to the first problem.
        const issues = err.issues
        setErrors(Object.fromEntries(Object.entries(issues).map(([k, v]) => [k, v[0] ?? ''])))
        const first = questions.findIndex((q) => issues[q.id])
        if (first !== -1) go(first, -1)
        return
      }
      setBanner(err instanceof Error ? err.message : t('common.serverError'))
    } finally {
      sending.current = false
      setSubmitting(false)
    }
  }, [ensureStarted, form.content, form.slug, go, questions, total, preview, t])

  const next = useCallback(() => {
    if (step < 0) return forward(0)
    const q = questions[step]
    if (!q) return
    const error = validateAnswer(q, answersRef.current[q.id])
    if (error) {
      setErrors((e) => ({ ...e, [q.id]: error }))
      return
    }
    // The logic rules decide where to go; with no matching rule it's the next question.
    const to = nextIndex(form.content, step, answersRef.current)
    if (to >= total) void submit()
    else forward(to)
  }, [form.content, forward, questions, step, submit, total])

  const back = () => {
    const previous = history.at(-1)
    if (previous === undefined) return
    setHistory((h) => h.slice(0, -1))
    go(previous, -1)
  }

  const setAnswer =
    (q: Question): AnswerChange =>
    (value, opts) => {
      setAnswers((a) => {
        const nextAnswers = { ...a }
        if (value === undefined) delete nextAnswers[q.id]
        else nextAnswers[q.id] = value
        return nextAnswers
      })
      setErrors((e) => (e[q.id] ? { ...e, [q.id]: '' } : e))
      void ensureStarted()
      // A short pause after a click, so the person sees their pick before moving on.
      if (opts?.advance) {
        window.clearTimeout(advanceTimer.current)
        advanceTimer.current = window.setTimeout(() => nextRef.current(), 350)
      }
    }
  const nextRef = useRef(next)
  useLayoutEffect(() => {
    nextRef.current = next
  })

  // Keyboard: Enter moves on (Ctrl/⌘+Enter in long text), letters pick options, Y/N, digits.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (step >= total || submitting) return
      const target = e.target
      if (e.key === 'Enter') {
        if (target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement) return
        if (target instanceof HTMLTextAreaElement && !(e.metaKey || e.ctrlKey)) return
        e.preventDefault()
        nextRef.current()
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(target) || step < 0) return
      const q = questions[step]
      if (!q) return
      const key = e.key.toLowerCase()
      const change = setAnswer(q)

      if (q.type === 'single_choice' || q.type === 'multiple_choice') {
        const index = key.length === 1 ? key.charCodeAt(0) - 97 : -1
        const option = displayOptions(q, orders[q.id])[index]
        if (!option) return
        e.preventDefault()
        if (q.type === 'single_choice') {
          if (option.id === OTHER) change({ other: '' })
          else change({ optionId: option.id }, { advance: true })
        } else {
          const current = answersRef.current[q.id] as
            { optionIds: string[]; other?: string } | undefined
          const ids = current?.optionIds ?? []
          if (option.id === OTHER) {
            change({ optionIds: ids, ...(current?.other === undefined ? { other: '' } : {}) })
          } else {
            const nextIds = ids.includes(option.id)
              ? ids.filter((x) => x !== option.id)
              : [...ids, option.id]
            change(
              nextIds.length || current?.other !== undefined
                ? { ...current, optionIds: nextIds }
                : undefined,
            )
          }
        }
      } else if (q.type === 'yes_no' && (key === 'y' || key === 'n')) {
        e.preventDefault()
        change(key === 'y', { advance: true })
      } else if (q.type === 'rating' && /^\d$/.test(key)) {
        const n = Number(key)
        if (q.scale === 'stars' ? n >= 1 && n <= 5 : true) {
          e.preventDefault()
          change(n, { advance: true })
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  // Move focus to the new step: straight into the field for typed answers, otherwise to
  // the step itself so screen readers read the new question.
  // A stable ref callback runs once per mounted step (each step is a new keyed element,
  // which mounts only after the previous one has animated out).
  const focusStep = useCallback((root: HTMLDivElement | null) => {
    if (!root) return
    requestAnimationFrame(() => {
      const field = root.querySelector<HTMLElement>(
        'input[data-answer-input]:not([type=date]), textarea[data-answer-input]',
      )
      ;(field ?? root).focus({ preventScroll: true })
    })
  }, [])

  // Progress along this person's path (it changes as their answers change which questions apply).
  const path = pathFor(form.content, answers)
  const current = questions[step]
  const position = current ? Math.max(0, path.indexOf(current.id)) : 0
  const progress = step < 0 ? 0 : step >= total ? 1 : position / path.length
  const isLast = step >= 0 && step < total && nextIndex(form.content, step, answers) >= total
  const offset = reduceMotion ? 0 : 28

  return (
    <FormTheme
      lang={form.content.locale}
      theme={form.content.theme}
      className={preview ? 'flex h-full flex-col overflow-y-auto' : 'flex min-h-dvh flex-col'}
    >
      {/* The real progress element is for screen readers; the bar below is what people see. */}
      <progress
        className="sr-only"
        aria-label={t('fill.progress')}
        max={100}
        value={Math.round(progress * 100)}
      />
      <div aria-hidden className="fixed inset-x-0 top-0 z-10 h-1 bg-(--f-line)">
        <div
          className="h-full origin-left rtl:origin-right bg-(--f-accent) transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {banner && (
        <div
          role="alert"
          className="fixed inset-x-4 top-4 z-20 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-(--f-radius) bg-(--f-text) px-4 py-3 text-sm text-(--f-bg) shadow-lg"
        >
          {banner}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="shrink-0 font-semibold underline"
          >
            {t('common.reload')}
          </button>
        </div>
      )}

      <main className="flex flex-1 flex-col justify-center overflow-hidden px-6 py-16 sm:px-12">
        <LazyMotion features={domAnimation} strict>
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <m.div
              key={step}
              ref={focusStep}
              tabIndex={-1}
              custom={direction}
              initial={{ opacity: 0, y: direction * offset }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] },
              }}
              exit={{
                opacity: 0,
                y: -direction * offset,
                transition: { duration: 0.15, ease: 'easeIn' },
              }}
              className={`mx-auto flex w-full max-w-2xl flex-col outline-none ${step >= total ? 'items-center' : ''}`}
            >
              {step < 0 ? (
                <WelcomeView screen={screens.welcome} onStart={() => forward(0)} />
              ) : step >= total ? (
                <ThankYouView
                  screen={screens.thankYou}
                  footer={preview ? undefined : <MadeWith className="mt-10 flex" />}
                />
              ) : (
                <QuestionView
                  question={questions[step]!}
                  number={position + 1}
                  value={answers[questions[step]!.id] as AnswerValue | undefined}
                  onChange={setAnswer(questions[step]!)}
                  error={errors[questions[step]!.id] ? tm(errors[questions[step]!.id]!) : null}
                  order={orders[questions[step]!.id]}
                  onNext={next}
                  nextLabel={isLast ? t('fill.submit') : t('fill.ok')}
                  pending={submitting}
                />
              )}
            </m.div>
          </AnimatePresence>
        </LazyMotion>
      </main>

      {step >= 0 && step < total && (
        <div className="fixed end-4 bottom-[max(1rem,env(safe-area-inset-bottom))] flex items-center gap-2">
          {!preview && <MadeWith className="hidden sm:flex" />}
          <div className="flex overflow-hidden rounded-(--f-radius-sm) bg-(--f-accent) text-(--f-accent-fg)">
            <button
              type="button"
              aria-label={t('fill.previous')}
              disabled={history.length === 0}
              onClick={back}
              className="grid size-10 place-items-center disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--f-accent-fg)"
            >
              <ChevronUpIcon />
            </button>
            <button
              type="button"
              aria-label={t('fill.next')}
              onClick={next}
              disabled={submitting}
              className="grid size-10 place-items-center border-s border-(--f-accent-fg)/25 disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--f-accent-fg)"
            >
              <ChevronDownIcon />
            </button>
          </div>
        </div>
      )}

      {/* Honeypot: hidden from people and screen readers; only bots fill it in. */}
      {!preview && (
        <input
          ref={honeypot}
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="pointer-events-none absolute -start-[9999px] h-px w-px opacity-0"
        />
      )}
    </FormTheme>
  )
}
