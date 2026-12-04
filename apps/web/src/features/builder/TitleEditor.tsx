import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FORM_TITLE_MAX, translate, type FormDetail } from '@poppyform/shared'
import { useUpdateForm } from '@/features/forms/queries'
import { currentLocale } from '@/i18n'
import { ApiError } from '@/lib/api'

/** The form's name, edited in place. Enter or leaving the field saves; Esc cancels. */
export function TitleEditor({
  form,
  onError,
}: {
  form: FormDetail
  onError: (message: string | null) => void
}) {
  const { t } = useTranslation()
  const update = useUpdateForm()
  const [title, setTitle] = useState(form.title)
  const [saved, setSaved] = useState(form.title)

  function save() {
    const next = title.trim()
    if (next === saved) return setTitle(saved)
    if (!next) {
      onError(translate(currentLocale(), 'fields.titleRequired'))
      return setTitle(saved)
    }
    onError(null)
    update.mutate(
      { id: form.id, title: next },
      {
        onSuccess: (f) => {
          setTitle(f.title)
          setSaved(f.title)
        },
        onError: (err) =>
          onError(err instanceof ApiError ? (err.issues?.title?.[0] ?? err.message) : err.message),
      },
    )
  }

  // The field is as wide as its text: an invisible copy of the title sizes the grid cell
  // and the input fills it. A fixed-width field left a gap before the status badge.
  const text = 'border border-transparent px-2.5 font-display text-lg font-semibold'
  return (
    <span className="inline-grid min-w-0 max-w-full sm:max-w-80">
      <span
        aria-hidden
        className={`${text} invisible col-start-1 row-start-1 h-0 overflow-hidden whitespace-pre`}
      >
        {title || t('builder.untitledForm')}
      </span>
      <input
        aria-label={t('builder.formTitle')}
        // The builder's Ctrl+Z is for questions; the title keeps the browser's own undo.
        data-native-undo
        dir="auto"
        value={title}
        maxLength={FORM_TITLE_MAX}
        // No built-in width (browsers default to ~20 characters); the copy above sets it.
        size={1}
        placeholder={t('builder.untitledForm')}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            setTitle(saved)
            onError(null)
            requestAnimationFrame(() => (e.target as HTMLInputElement).blur())
          }
        }}
        className={`${text} col-start-1 row-start-1 h-10 w-full min-w-0 truncate rounded-xl bg-transparent text-text hover:border-border focus-visible:border-border focus-visible:bg-surface focus-visible:outline-none`}
      />
    </span>
  )
}
