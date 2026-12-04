import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Input'
import { ApiError } from '@/lib/api'
import { useDeleteAccount } from './queries'

/** Deletes the account for good, after the person types their password again. */
export function DeleteAccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const remove = useDeleteAccount()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')

  function close() {
    setPassword('')
    remove.reset()
    onClose()
  }

  function confirm() {
    remove.mutate(
      { password },
      {
        onSuccess: () => navigate('/', { replace: true }),
      },
    )
  }

  const fieldError =
    remove.error instanceof ApiError ? remove.error.issues?.password?.[0] : undefined

  return (
    <ConfirmDialog
      open={open}
      title={t('deleteAccount.title')}
      confirmLabel={t('deleteAccount.confirm')}
      pending={remove.isPending}
      error={fieldError ? undefined : remove.error?.message}
      onConfirm={confirm}
      onClose={close}
    >
      <p>{t('deleteAccount.body')}</p>
      <div className="mt-4 text-text">
        <Input
          label={t('deleteAccount.password')}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && password) confirm()
          }}
          error={fieldError}
        />
      </div>
    </ConfirmDialog>
  )
}
