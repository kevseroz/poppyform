import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { useDemo } from './queries'

/** One click to a private demo account with sample forms and responses. */
export function DemoButton({ className, label }: { className?: string; label?: string }) {
  const { t } = useTranslation()
  const demo = useDemo()
  const navigate = useNavigate()
  const [slow, setSlow] = useState(false)

  // The free API host sleeps when idle and takes a while to wake. Say so instead of
  // leaving people staring at a spinner.
  useEffect(() => {
    if (!demo.isPending) return
    const timer = setTimeout(() => setSlow(true), 4000)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [demo.isPending])

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Button
        loading={demo.isPending}
        onClick={() => demo.mutate(undefined, { onSuccess: () => navigate('/forms') })}
      >
        {demo.isPending ? t('demo.settingUp') : (label ?? t('demo.try'))}
      </Button>
      <p aria-live="polite" className="max-w-xs text-sm text-pretty text-text-muted">
        {demo.isError ? (
          <span className="text-danger">{demo.error.message}</span>
        ) : slow ? (
          t('demo.waking')
        ) : null}
      </p>
    </div>
  )
}
