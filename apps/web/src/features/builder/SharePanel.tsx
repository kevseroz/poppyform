import { useState } from 'react'
import type { FormDetail } from '@formbloom/shared'
import { Button } from '@/components/ui/Button'
import { useUnpublishForm } from '@/features/forms/queries'
import { timeAgo } from '@/lib/time'
import { QrCode } from './QrCode'

export function publicUrl(slug: string) {
  return `${window.location.origin}/f/${slug}`
}

export function SharePanel({
  form,
  onPublish,
  publishing,
}: {
  form: FormDetail
  onPublish: () => void
  publishing: boolean
}) {
  const unpublish = useUnpublishForm()
  const [copied, setCopied] = useState(false)
  const url = publicUrl(form.slug)
  const live = form.status === 'published'

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard blocked: the link is selectable in the field.
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-10">
      <div>
        <h2 className="font-display text-2xl font-semibold">Share</h2>
        <p className="mt-1.5 text-pretty text-text-muted">
          {live
            ? 'Anyone with this link can fill in the form. They don’t need an account.'
            : form.liveVersion
              ? 'The form is closed. The link shows “not accepting responses” until you publish again.'
              : 'Publish the form to get a link people can fill in.'}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="share-link" className="text-sm font-medium">
          Link
        </label>
        <div className="flex gap-2">
          <input
            id="share-link"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface-muted px-3.5 text-base text-text sm:text-sm"
          />
          <Button variant="secondary" onClick={copy} disabled={!live} aria-live="polite">
            {copied ? '✓ Copied' : 'Copy'}
          </Button>
        </div>
        {form.liveVersion && (
          <p className="text-sm text-text-muted">
            Version {form.liveVersion.versionNumber}, published{' '}
            {timeAgo(form.liveVersion.publishedAt)}
          </p>
        )}
      </div>

      {live && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">QR code</h3>
          <QrCode url={url} fileName={`formbloom-${form.slug}`} />
        </section>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border pt-6">
        {live ? (
          <>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center rounded-full bg-surface px-5 font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Open form ↗
            </a>
            <Button
              variant="danger"
              loading={unpublish.isPending}
              onClick={() => unpublish.mutate(form.id)}
            >
              Stop accepting responses
            </Button>
          </>
        ) : (
          <Button onClick={onPublish} loading={publishing}>
            {form.liveVersion ? 'Publish again' : 'Publish'}
          </Button>
        )}
      </div>
      {unpublish.error && <p className="text-sm text-danger">{unpublish.error.message}</p>}
    </div>
  )
}
