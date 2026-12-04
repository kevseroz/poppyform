import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { useMsg } from '@/i18n'
import type { SaveStatus } from './useAutosave'

export function SaveIndicator({
  status,
  titleError,
}: {
  status: SaveStatus
  titleError: string | null
}) {
  const { t } = useTranslation()
  const tm = useMsg()
  const text = (() => {
    if (titleError) return <span className="font-medium text-danger">{titleError}</span>
    switch (status.kind) {
      case 'saved':
        return (
          <span className="text-text-muted">
            <span className="text-success">✓</span> {t('builder.save.saved')}
          </span>
        )
      case 'pending':
      case 'saving':
        return <span className="text-text-muted">{t('builder.save.saving')}</span>
      case 'retrying':
        return <span className="font-medium text-warning">{t('builder.save.retrying')}</span>
      case 'invalid':
        return (
          <span className="font-medium text-danger">
            {t('builder.save.notSaved', {
              message: status.message ? tm(status.message) : t('builder.save.invalidSetting'),
            })}
          </span>
        )
      case 'conflict':
        return <span className="font-medium text-danger">{status.message}</span>
    }
  })()

  return (
    <div aria-live="polite" className="flex min-w-0 items-center gap-2 text-sm">
      <span className="truncate">{text}</span>
      {status.kind === 'conflict' && (
        <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
          {t('common.reload')}
        </Button>
      )}
    </div>
  )
}
