import { QUESTION_TYPES, type QuestionType } from '@poppyform/shared'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'

export function TypePicker({
  onPick,
  className,
  compact = false,
}: {
  onPick: (type: QuestionType) => void
  className?: string
  /** One column with tighter rows, for narrow places like the side panel. */
  compact?: boolean
}) {
  const { t } = useTranslation()
  return (
    <ul className={cn('grid', compact ? 'grid-cols-1' : 'grid-cols-2 gap-1.5', className)}>
      {QUESTION_TYPES.map(({ type }) => (
        <li key={type}>
          <button
            type="button"
            onClick={() => onPick(type)}
            className={cn(
              'flex h-full w-full flex-col rounded-xl px-3 text-start transition-colors duration-150 hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring',
              compact ? 'py-1.5' : 'py-2',
            )}
          >
            <span className="text-sm font-medium">{t(`questionTypes.${type}.label`)}</span>
            <span className="text-xs text-text-muted">{t(`questionTypes.${type}.hint`)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
