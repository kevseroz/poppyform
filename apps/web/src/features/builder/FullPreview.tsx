import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PublicForm } from '@poppyform/shared'
import { CloseIcon, RestartIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { Fill } from '@/pages/FillPage'
import { useBuilder } from './store'

type Device = 'desktop' | 'phone'

/**
 * The form exactly as people will fill it in, full screen and clickable: the real fill page
 * with the current draft, its theme and its logic. Nothing is sent or saved.
 */
export default function FullPreview({ title, onClose }: { title: string; onClose: () => void }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const [device, setDevice] = useState<Device>('desktop')
  // Restarting remounts the form, which clears its answers.
  const [run, setRun] = useState(0)
  const draft = useBuilder((s) => s.draft)
  // A snapshot: edits made later show up the next time the preview opens.
  const [form] = useState<PublicForm>(() => ({
    slug: 'preview',
    versionId: 'preview',
    title,
    content: draft,
  }))

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={t('builder.previewButton')}
      // Undo/redo shortcuts belong to the builder, not to the form being tried out.
      data-native-undo
      className="m-0 h-dvh max-h-none w-dvw max-w-none bg-surface-muted p-0 text-text backdrop:bg-transparent"
    >
      <div className="flex h-full flex-col">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-surface px-3 py-2 sm:px-4">
          <div className="min-w-0">
            <p className="font-semibold">{t('builder.previewButton')}</p>
            <p className="hidden text-sm text-text-muted sm:block">
              {t('builder.preview.fullHint')}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <fieldset className="flex rounded-full bg-surface-muted p-1 text-xs font-medium">
              <legend className="sr-only">{t('builder.preview.size')}</legend>
              {(['desktop', 'phone'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={device === d}
                  onClick={() => setDevice(d)}
                  className={cn(
                    'rounded-full px-3 py-1 focus-visible:outline-2 focus-visible:outline-ring',
                    device === d ? 'bg-text text-bg' : 'text-text-muted hover:text-text',
                  )}
                >
                  {t(`builder.preview.${d}`)}
                </button>
              ))}
            </fieldset>
            <Button variant="ghost" size="sm" onClick={() => setRun((r) => r + 1)}>
              <RestartIcon size={16} />
              <span className="hidden sm:inline">{t('builder.preview.restart')}</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => ref.current?.close()}>
              <CloseIcon size={16} />
              {t('common.close')}
            </Button>
          </div>
        </header>
        <div
          className={cn(
            'grid min-h-0 flex-1 place-items-center',
            device === 'phone' && 'p-4 sm:p-6',
          )}
        >
          <div
            key={run}
            // A transform makes this box the frame for the form's fixed progress bar and
            // arrow buttons, so they stay inside the preview instead of the whole window.
            style={{ transform: 'translateZ(0)' }}
            className={cn(
              'h-full w-full overflow-hidden',
              device === 'phone' &&
                'max-h-[52rem] max-w-[24rem] rounded-[2rem] border-[6px] border-text/85 shadow-pop',
            )}
          >
            <Fill form={form} preview />
          </div>
        </div>
      </div>
    </dialog>
  )
}
