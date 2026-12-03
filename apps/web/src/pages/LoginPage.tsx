import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { loginSchema } from '@poppyform/shared'
import { Input } from '@/components/ui/Input'
import { AuthLayout, authLink } from '@/features/auth/AuthLayout'
import { apiFieldErrors, zodFieldErrors, type FieldErrors } from '@/features/auth/fieldErrors'
import { safeNext, useLogin } from '@/features/auth/queries'

export function LoginPage() {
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
      title="Welcome back"
      subtitle="Log in to see your forms and their answers."
      error={message}
      submitLabel="Log in"
      pending={login.isPending}
      onSubmit={submit}
      footer={
        <>
          New to Poppyform?{' '}
          <Link
            to={`/signup${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className={authLink}
          >
            Create an account
          </Link>
        </>
      }
    >
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
      />
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
      />
    </AuthLayout>
  )
}
