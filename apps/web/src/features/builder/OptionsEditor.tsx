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
import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { MAX_OPTIONS, type Option } from '@poppyform/shared'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { newOption } from './factory'
import { HandleIcon } from './Handle'

function OptionRow({
  option,
  index,
  onlyOne,
  inputRef,
  onLabel,
  onRemove,
  onKeyDown,
  onPaste,
}: {
  option: Option
  index: number
  onlyOne: boolean
  inputRef: (el: HTMLInputElement | null) => void
  onLabel: (label: string) => void
  onRemove: () => void
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void
  onPaste: (e: ClipboardEvent<HTMLInputElement>) => void
}) {
  const { t } = useTranslation()
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: option.id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex h-11 items-center gap-1 rounded-xl border border-border bg-surface pr-1 pl-1 focus-within:outline-2 focus-within:outline-ring',
        isDragging && 'z-10 shadow-pop',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={t('builder.options.move', { n: index + 1 })}
        className="grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md text-text-muted/70 hover:text-text focus-visible:outline-2 focus-visible:outline-ring"
        {...attributes}
        {...listeners}
      >
        <HandleIcon />
      </button>
      <input
        ref={inputRef}
        aria-label={t('builder.options.option', { n: index + 1 })}
        value={option.label}
        maxLength={200}
        onChange={(e) => onLabel(e.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        placeholder={t('builder.options.option', { n: index + 1 })}
        className="h-full min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none sm:text-sm"
      />
      <button
        type="button"
        aria-label={t('builder.options.remove', { n: index + 1 })}
        disabled={onlyOne}
        onClick={onRemove}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-lg text-text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-ring disabled:invisible"
      >
        ×
      </button>
    </li>
  )
}

/**
 * Enter adds an option below, Backspace on an empty option removes it, and pasting several
 * lines makes one option per line.
 */
export function OptionsEditor({
  options,
  onChange,
}: {
  options: Option[]
  onChange: (options: Option[], group?: string) => void
}) {
  const { t } = useTranslation()
  /** The option to focus once it is on screen (a new one, or the neighbour of a removed one). */
  const focusNext = useRef<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const full = options.length >= MAX_OPTIONS

  function insertAfter(index: number, labels: string[] = ['']) {
    const room = MAX_OPTIONS - options.length
    const added = labels.slice(0, room).map((l) => newOption(l))
    if (!added.length) return
    onChange(options.toSpliced(index + 1, 0, ...added))
    focusNext.current = added.at(-1)!.id
  }

  function remove(index: number) {
    if (options.length <= 1) return
    const neighbour = options[index - 1] ?? options[index + 1]
    onChange(options.toSpliced(index, 1))
    if (neighbour) focusNext.current = neighbour.id
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = options.findIndex((o) => o.id === active.id)
    const to = options.findIndex((o) => o.id === over.id)
    const next = [...options]
    const [moved] = next.splice(from, 1)
    if (moved) next.splice(to, 0, moved)
    onChange(next)
  }

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{t('builder.options.legend')}</legend>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={options.map((o) => o.id)} strategy={verticalListSortingStrategy}>
          <ol className="flex flex-col gap-1.5">
            {options.map((o, i) => (
              <OptionRow
                key={o.id}
                option={o}
                index={i}
                onlyOne={options.length === 1}
                inputRef={(el) => {
                  // Inline ref callbacks run after every render, so the target gets focus as soon as it exists.
                  if (el && focusNext.current === o.id) {
                    focusNext.current = null
                    el.focus()
                  }
                }}
                onLabel={(label) =>
                  onChange(
                    options.map((x) => (x.id === o.id ? { ...x, label } : x)),
                    `option:${o.id}`,
                  )
                }
                onRemove={() => remove(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (!full) insertAfter(i)
                  } else if (e.key === 'Backspace' && o.label === '' && options.length > 1) {
                    e.preventDefault()
                    remove(i)
                  }
                }}
                onPaste={(e) => {
                  const lines = e.clipboardData
                    .getData('text')
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .filter(Boolean)
                  if (lines.length < 2) return
                  e.preventDefault()
                  // The first line fills this option if it's empty; the rest become new options.
                  if (o.label === '') {
                    const [first, ...rest] = lines
                    const filled = options.map((x) => (x.id === o.id ? { ...x, label: first! } : x))
                    const added = rest
                      .slice(0, MAX_OPTIONS - options.length)
                      .map((l) => newOption(l))
                    onChange(filled.toSpliced(i + 1, 0, ...added))
                  } else {
                    insertAfter(i, lines)
                  }
                }}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {full ? (
        <p className="px-1 text-sm text-text-muted">
          {t('builder.options.max', { count: MAX_OPTIONS })}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => insertAfter(options.length - 1)}
          className="w-fit rounded-lg px-1 py-1 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t('builder.options.add')}
        </button>
      )}
      <p className="px-1 text-xs text-text-muted">{t('builder.options.tip')}</p>
    </fieldset>
  )
}
