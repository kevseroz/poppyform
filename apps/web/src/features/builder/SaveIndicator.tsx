import { Button } from '@/components/ui/Button'
import type { SaveStatus } from './useAutosave'

export function SaveIndicator({
  status,
  titleError,
}: {
  status: SaveStatus
  titleError: string | null
}) {
  const text = (() => {
    if (titleError) return <span className="font-medium text-danger">{titleError}</span>
    switch (status.kind) {
      case 'saved':
        return (
          <span className="text-text-muted">
            <span className="text-success">✓</span> Saved
          </span>
        )
      case 'pending':
      case 'saving':
        return <span className="text-text-muted">Saving…</span>
      case 'retrying':
        return <span className="font-medium text-warning">{status.message}</span>
      case 'invalid':
        return <span className="font-medium text-danger">Not saved: {status.message}</span>
      case 'conflict':
        return <span className="font-medium text-danger">{status.message}</span>
    }
  })()

  return (
    <div aria-live="polite" className="flex min-w-0 items-center gap-2 text-sm">
      <span className="truncate">{text}</span>
      {status.kind === 'conflict' && (
        <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      )}
    </div>
  )
}
