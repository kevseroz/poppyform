import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { draftContentSchema, formSummarySchema, type FormDetail } from '@formbloom/shared'
import { formKeys } from '@/features/forms/queries'
import { api, ApiError } from '@/lib/api'
import { builderStore } from './store'

export type SaveStatus =
  | { kind: 'saved' }
  | { kind: 'pending' } // changed, waiting for the pause in typing
  | { kind: 'saving' }
  | { kind: 'retrying'; message: string }
  | { kind: 'invalid'; message: string } // can't be saved until a setting is fixed
  | { kind: 'conflict'; message: string } // saved elsewhere since we loaded

const DEBOUNCE_MS = 800
const MAX_RETRY_MS = 30_000

/**
 * Saves the draft 800 ms after the last change, one request at a time. Changes made while a
 * save is running go out in the next one. Network/server errors retry with backoff; a 409
 * stops saving so another tab's work is never overwritten.
 */
export function useAutosave(formId: string, initialRevision: number) {
  const qc = useQueryClient()
  const [status, setStatus] = useState<SaveStatus>({ kind: 'saved' })

  const revision = useRef(initialRevision)
  const savedVersion = useRef(builderStore.getState().version)
  const inFlight = useRef(false)
  const stopped = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const retryMs = useRef(2000)

  useEffect(() => {
    const dirty = () => builderStore.getState().version !== savedVersion.current

    function schedule(ms: number) {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(save, ms)
    }

    function requestBody() {
      const { draft } = builderStore.getState()
      const checked = draftContentSchema.safeParse(draft)
      return checked.success
        ? {
            ok: true as const,
            body: { draftContent: checked.data, baseRevision: revision.current },
          }
        : {
            ok: false as const,
            message: checked.error.issues[0]?.message ?? 'A setting is not valid.',
          }
    }

    async function save() {
      if (inFlight.current || stopped.current || !dirty()) return
      const request = requestBody()
      if (!request.ok) {
        setStatus({ kind: 'invalid', message: request.message })
        return
      }
      const version = builderStore.getState().version
      inFlight.current = true
      setStatus({ kind: 'saving' })
      try {
        const saved = formSummarySchema.parse(
          await api(`/forms/${formId}`, { method: 'PATCH', body: request.body }),
        )
        revision.current = saved.draftRevision
        savedVersion.current = version
        retryMs.current = 2000
        // Keep the cached copy current, so coming back to this page starts from it.
        qc.setQueryData<FormDetail>(formKeys.detail(formId), (old) =>
          old ? { ...old, ...saved, draftContent: request.body.draftContent } : old,
        )
        void qc.invalidateQueries({ queryKey: formKeys.all, exact: true })
        if (dirty()) schedule(0)
        else setStatus({ kind: 'saved' })
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          stopped.current = true
          setStatus({ kind: 'conflict', message: err.message })
        } else if (err instanceof ApiError && err.status === 400) {
          setStatus({ kind: 'invalid', message: err.message })
        } else if (err instanceof ApiError && err.status === 401) {
          stopped.current = true // the global handler sends the user to log in
        } else {
          setStatus({ kind: 'retrying', message: 'Couldn’t save. Retrying…' })
          schedule(retryMs.current)
          retryMs.current = Math.min(retryMs.current * 2, MAX_RETRY_MS)
        }
      } finally {
        inFlight.current = false
      }
    }

    /** Last chance when leaving: fire the save and let the browser finish it in the background. */
    function flush() {
      window.clearTimeout(timer.current)
      if (!dirty() || stopped.current || inFlight.current) return
      const request = requestBody()
      if (!request.ok) return
      void api(`/forms/${formId}`, { method: 'PATCH', body: request.body, keepalive: true }).catch(
        () => {},
      )
    }

    const unsubscribe = builderStore.subscribe((state, prev) => {
      if (state.version === prev.version || stopped.current) return
      setStatus({ kind: 'pending' })
      schedule(DEBOUNCE_MS)
    })
    window.addEventListener('pagehide', flush)

    return () => {
      unsubscribe()
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [formId, qc])

  return status
}
