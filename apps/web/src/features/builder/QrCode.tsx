import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { encode } from 'uqr'
import { Button } from '@/components/ui/Button'

/** Pixels per QR module in the downloaded PNG: about 600px wide, sharp enough for print. */
const PNG_SCALE = 16

/**
 * A QR code for the public link, drawn as one SVG path (no HTML injection), always black
 * on white: scanners need the contrast, even in dark mode.
 */
export function QrCode({ url, fileName }: { url: string; fileName: string }) {
  const { t } = useTranslation()
  const { size, data, path } = useMemo(() => {
    const qr = encode(url, { ecc: 'M', border: 2 })
    let d = ''
    qr.data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) d += `M${x} ${y}h1v1h-1z`
      }),
    )
    return { size: qr.size, data: qr.data, path: d }
  }, [url])

  function download() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size * PNG_SCALE
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#000000'
    data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) ctx.fillRect(x * PNG_SCALE, y * PNG_SCALE, PNG_SCALE, PNG_SCALE)
      }),
    )
    canvas.toBlob((blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${fileName}.png`
      link.click()
      URL.revokeObjectURL(link.href)
    }, 'image/png')
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg
        role="img"
        aria-label={t('builder.share.qrLabel', { url })}
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="crispEdges"
        className="size-40 shrink-0 rounded-xl bg-white shadow-[0_0_0_1px_var(--border)]"
      >
        <path d={path} fill="#000" />
      </svg>
      <div className="flex max-w-56 flex-col items-start gap-3">
        <p className="text-sm text-pretty text-text-muted">{t('builder.share.qrHint')}</p>
        <Button variant="secondary" size="sm" onClick={download}>
          {t('builder.share.download')}
        </Button>
      </div>
    </div>
  )
}
