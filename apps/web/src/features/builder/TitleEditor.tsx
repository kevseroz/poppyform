import { useState } from 'react'
import { FORM_TITLE_MAX, type FormDetail } from '@formbloom/shared'
import { useUpdateForm } from '@/features/forms/queries'
import { ApiError } from '@/lib/api'

/** The form's name, edited in place. Enter or leaving the field saves; Esc cancels. */
export function TitleEditor({
  form,
  onError,
}: {
  form: FormDetail
  onError: (message: string | null) => void
}) {
  const update = useUpdateForm()
  const [title, setTitle] = useState(form.title)
  const [saved, setSaved] = useState(form.title)

  function save() {
    const next = title.trim()
    if (next === saved) return setTitle(saved)
    if (!next) {
      onError('Give the form a title.')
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

  return (
    <input
      aria-label="Form title"
      // The builder's Ctrl+Z is for questions; the title keeps the browser's own undo.
      data-native-undo
      value={title}
      maxLength={FORM_TITLE_MAX}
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
      className="h-10 w-full min-w-0 truncate rounded-xl border border-transparent bg-transparent px-2.5 font-display text-lg font-semibold text-text hover:border-border focus-visible:border-border focus-visible:bg-surface focus-visible:outline-none sm:max-w-80"
    />
  )
}
