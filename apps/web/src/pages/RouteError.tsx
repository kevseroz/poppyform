import { useRouteError } from 'react-router'
import { Button } from '@/components/ui/Button'

/**
 * Shown when a page crashes or its code can't load. The common case is a deploy: the
 * browser still has the old page, whose code files no longer exist. A reload fixes it.
 */
export function RouteError() {
  const error = useRouteError()
  const stale =
    error instanceof Error &&
    /dynamically imported module|Importing a module script/i.test(error.message)
  if (import.meta.env.DEV) console.error(error)

  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-md">
        <h1 className="font-display text-3xl font-bold text-balance">
          {stale ? 'Poppyform was just updated' : 'Something broke on this page'}
        </h1>
        <p className="mt-2 text-pretty text-text-muted">
          {stale
            ? 'Reload to get the new version. Your saved work is safe.'
            : 'Reload to try again. Your saved work is safe; if it keeps happening, go back to your forms.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => window.location.reload()}>Reload</Button>
          {!stale && (
            <Button variant="secondary" onClick={() => window.location.assign('/forms')}>
              Your forms
            </Button>
          )}
        </div>
      </div>
    </main>
  )
}
