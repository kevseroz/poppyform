import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FormDetail } from '@poppyform/shared'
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
  const { t } = useTranslation()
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
        <h2 className="font-display text-2xl font-semibold">{t('builder.share.title')}</h2>
        <p className="mt-1.5 text-pretty text-text-muted">
          {live
            ? t('builder.share.live')
            : form.liveVersion
              ? t('builder.share.closed')
              : t('builder.share.unpublished')}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="share-link" className="text-sm font-medium">
          {t('builder.share.link')}
        </label>
        <div className="flex gap-2">
          <input
            id="share-link"
            dir="ltr"
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface-muted px-3.5 text-base text-text sm:text-sm"
          />
          <Button variant="secondary" onClick={copy} disabled={!live} aria-live="polite">
            {copied ? t('builder.share.copied') : t('builder.share.copy')}
          </Button>
        </div>
        {form.liveVersion && (
          <p className="text-sm text-text-muted">
            {t('builder.share.version', {
              n: form.liveVersion.versionNumber,
              when: timeAgo(form.liveVersion.publishedAt),
            })}
          </p>
        )}
      </div>

      {live && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">{t('builder.share.qr')}</h3>
          <QrCode url={url} fileName={`poppyform-${form.slug}`} />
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
              {t('builder.share.open')}
            </a>
            <Button
              variant="danger"
              loading={unpublish.isPending}
              onClick={() => unpublish.mutate(form.id)}
            >
              {t('builder.share.stop')}
            </Button>
          </>
        ) : (
          <Button onClick={onPublish} loading={publishing}>
            {form.liveVersion ? t('builder.share.publishAgain') : t('builder.share.publish')}
          </Button>
        )}
      </div>
      {unpublish.error && <p className="text-sm text-danger">{unpublish.error.message}</p>}
    </div>
  )
}
