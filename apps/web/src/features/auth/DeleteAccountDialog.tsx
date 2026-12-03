import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { User } from '@poppyform/shared'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Input'
import { ApiError } from '@/lib/api'
import { useDeleteAccount } from './queries'

/** Deletes the account for good. Real accounts type their password first; demos don't have one. */
export function DeleteAccountDialog({
  user,
  open,
  onClose,
}: {
  user: User
  open: boolean
  onClose: () => void
}) {
  const remove = useDeleteAccount()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const demo = user.demoExpiresAt !== null

  function close() {
    setPassword('')
    remove.reset()
    onClose()
  }

  function confirm() {
    remove.mutate(demo ? {} : { password }, {
      onSuccess: () => navigate('/', { replace: true }),
    })
  }

  const fieldError =
    remove.error instanceof ApiError ? remove.error.issues?.password?.[0] : undefined

  return (
    <ConfirmDialog
      open={open}
      title={demo ? 'Delete this demo now?' : 'Delete your account?'}
      confirmLabel="Delete account"
      pending={remove.isPending}
      error={fieldError ? undefined : remove.error?.message}
      onConfirm={confirm}
      onClose={close}
    >
      <p>
        Your account, all your forms and all their responses are deleted right away. This can’t be
        undone.
      </p>
      {!demo && (
        <div className="mt-4 text-text">
          <Input
            label="Your password"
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
      )}
    </ConfirmDialog>
  )
}
