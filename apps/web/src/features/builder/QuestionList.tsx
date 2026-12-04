import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useEffect, useId, useRef, useState } from 'react'
import { MAX_QUESTIONS, type Question } from '@poppyform/shared'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { HandleIcon } from './Handle'
import { useBuilder, type Selection } from './store'
import { TypePicker } from './TypePicker'
import { useLogicIssues } from './useLogicIssues'

const itemBase =
  'flex w-full items-start gap-2.5 rounded-xl px-2 py-2.5 text-start text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring'
const itemSelected = 'bg-accent/10 shadow-[inset_0_0_0_1px_var(--accent)]'

function SortableQuestion({ question, number }: { question: Question; number: number }) {
  const { t } = useTranslation()
  const selected = useBuilder((s) => s.selected === question.id)
  const rules = useBuilder(
    (s) => s.draft.rules.filter((r) => r.when.questionId === question.id).length,
  )
  const select = useBuilder((s) => s.select)
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'relative flex items-start',
        isDragging && 'z-10 rounded-xl bg-surface shadow-pop',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={t('builder.list.move', { n: number })}
        className="mt-1.5 grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-text-muted/70 hover:text-text focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <HandleIcon />
      </button>
      <button
        type="button"
        aria-current={selected ? 'true' : undefined}
        onClick={() => select(question.id)}
        className={cn(itemBase, selected ? itemSelected : 'hover:bg-surface-muted')}
      >
        <span className="w-5 shrink-0 font-display font-semibold text-text-muted tabular-nums">
          {number}
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              'line-clamp-2 font-medium break-words',
              !question.title && 'text-text-muted',
            )}
          >
            <bdi>{question.title || t('builder.list.untitled')}</bdi>
          </span>
          <span className="text-xs text-text-muted">
            {t(`questionTypes.${question.type}.label`)}
            {question.required && ` · ${t('builder.list.required')}`}
            {rules > 0 && (
              <span title={t('builder.list.rules', { count: rules })}>
                {' · '}
                <span aria-hidden>↪</span>
                <span className="sr-only">{t('builder.list.hasRules')}</span> {rules}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  )
}

function ScreenItem({ id, label, detail }: { id: Selection; label: string; detail: string }) {
  const selected = useBuilder((s) => s.selected === id)
  const select = useBuilder((s) => s.select)
  return (
    <button
      type="button"
      aria-label={`${label}, ${detail}`}
      aria-current={selected ? 'true' : undefined}
      onClick={() => select(id)}
      className={cn(itemBase, 'ps-9', selected ? itemSelected : 'hover:bg-surface-muted')}
    >
      <span className="min-w-0">
        <span className="font-medium">{label}</span>
        <span className="block text-xs text-text-muted">{detail}</span>
      </span>
    </button>
  )
}

function AddQuestion() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const count = useBuilder((s) => s.draft.questions.length)
  const addQuestion = useBuilder((s) => s.addQuestion)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLElement>('ul button')?.focus()
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (count >= MAX_QUESTIONS) {
    return (
      <p className="px-2 text-sm text-text-muted">
        {t('builder.list.max', { count: MAX_QUESTIONS })}
      </p>
    )
  }

  return (
    <div ref={root} className="relative">
      <Button
        variant="secondary"
        className="w-full"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden className="text-lg leading-none">
          +
        </span>
        {t('builder.list.add')}
      </Button>
      {open && (
        <div
          id={panelId}
          className="absolute end-0 bottom-full start-0 z-20 mb-2 rounded-2xl border border-border bg-surface p-1.5 shadow-pop"
        >
          <TypePicker
            compact
            onPick={(type) => {
              addQuestion(type)
              setOpen(false)
            }}
          />
        </div>
      )}
    </div>
  )
}

export function QuestionList({ onOpenLogic }: { onOpenLogic: () => void }) {
  const { t } = useTranslation()
  const questions = useBuilder((s) => s.draft.questions)
  const logicIssues = useLogicIssues().count
  const welcomeOn = useBuilder((s) => s.draft.screens.welcome.enabled)
  const moveQuestion = useBuilder((s) => s.moveQuestion)
  const sensors = useSensors(
    // A few pixels of movement before a drag starts, so a click on the handle stays a click.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = questions.findIndex((q) => q.id === active.id)
    const to = questions.findIndex((q) => q.id === over.id)
    if (from !== -1 && to !== -1) moveQuestion(from, to)
  }

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <h2 className="px-2 pt-1 text-xs font-semibold tracking-wide text-text-muted uppercase">
        {t('builder.list.heading')} <span className="tabular-nums">{questions.length}</span>
      </h2>
      {logicIssues > 0 && (
        <div
          aria-live="polite"
          className="rounded-2xl bg-warning-soft px-3 py-2.5 text-sm text-warning"
        >
          <p className="font-medium">{t('builder.list.logicNeeds', { count: logicIssues })}</p>
          <p className="mt-0.5 text-pretty">{t('builder.list.logicWhy')}</p>
          <button
            type="button"
            onClick={onOpenLogic}
            className="mt-1 rounded-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t('builder.list.checkLogic')}
          </button>
        </div>
      )}
      <nav aria-label={t('builder.list.outline')} className="-mx-1 flex-1 overflow-y-auto px-1">
        <ScreenItem
          id="welcome"
          label={t('builder.list.welcome')}
          detail={welcomeOn ? t('builder.list.on') : t('builder.list.off')}
        />
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext
            items={questions.map((q) => q.id)}
            strategy={verticalListSortingStrategy}
          >
            <ol className="my-1 flex flex-col gap-0.5">
              {questions.map((q, i) => (
                <SortableQuestion key={q.id} question={q} number={i + 1} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
        <ScreenItem
          id="thankYou"
          label={t('builder.list.thankYou')}
          detail={t('builder.list.thankYouDetail')}
        />
      </nav>
      <AddQuestion />
    </div>
  )
}
