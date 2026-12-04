import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { loginSchema } from '@poppyform/shared'
import { Input } from '@/components/ui/Input'
import { AuthLayout, authLink } from '@/features/auth/AuthLayout'
import { apiFieldErrors, zodFieldErrors, type FieldErrors } from '@/features/auth/fieldErrors'
import { safeNext, useLogin } from '@/features/auth/queries'
import { useMsg } from '@/i18n'

export function LoginPage() {
  const { t } = useTranslation()
  const tm = useMsg()
  const login = useLogin()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<string | null>(null)

  function submit() {
    setMessage(null)
    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) return setErrors(zodFieldErrors(parsed.error))
    setErrors({})
    login.mutate(parsed.data, {
      onSuccess: () => navigate(safeNext(next), { replace: true }),
      onError: (err) => {
        const problems = apiFieldErrors(err)
        setErrors(problems.fields)
        setMessage(problems.message)
      },
    })
  }

  return (
    <AuthLayout
      title={t('auth.login.title')}
      subtitle={t('auth.login.subtitle')}
      error={message}
      submitLabel={t('auth.login.submit')}
      pending={login.isPending}
      onSubmit={submit}
      footer={
        <Trans
          i18nKey="auth.login.newHere"
          components={{
            link: (
              <Link
                to={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`}
                className={authLink}
              />
            ),
          }}
        />
      }
    >
      <Input
        label={t('auth.email')}
        type="email"
        dir="ltr"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email && tm(errors.email)}
      />
      <Input
        label={t('auth.password')}
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password && tm(errors.password)}
      />
    </AuthLayout>
  )
}
