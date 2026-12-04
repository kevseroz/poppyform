import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PASSWORD_MIN, registerSchema } from '@poppyform/shared'
import { Input } from '@/components/ui/Input'
import { AuthLayout, authLink } from '@/features/auth/AuthLayout'
import { apiFieldErrors, zodFieldErrors, type FieldErrors } from '@/features/auth/fieldErrors'
import { safeNext, useRegister } from '@/features/auth/queries'
import { currentLocale, useMsg } from '@/i18n'

export function SignupPage() {
  const { t } = useTranslation()
  const tm = useMsg()
  const register = useRegister()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState<string | null>(null)

  function submit() {
    setMessage(null)
    const parsed = registerSchema.safeParse({ name, email, password, locale: currentLocale() })
    if (!parsed.success) return setErrors(zodFieldErrors(parsed.error))
    setErrors({})
    register.mutate(parsed.data, {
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
      title={t('auth.signup.title')}
      subtitle={t('auth.signup.subtitle')}
      error={message}
      submitLabel={t('auth.signup.submit')}
      pending={register.isPending}
      onSubmit={submit}
      note={
        <Trans
          i18nKey="auth.signup.agree"
          components={{
            terms: <Link to="/terms" className={authLink} />,
            privacy: <Link to="/privacy" className={authLink} />,
          }}
        />
      }
      footer={
        <Trans
          i18nKey="auth.signup.haveAccount"
          components={{
            link: (
              <Link
                to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}
                className={authLink}
              />
            ),
          }}
        />
      }
    >
      <Input
        label={t('auth.name')}
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name && tm(errors.name)}
      />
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
        autoComplete="new-password"
        hint={t('auth.passwordHint', { count: PASSWORD_MIN })}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password && tm(errors.password)}
      />
    </AuthLayout>
  )
}
