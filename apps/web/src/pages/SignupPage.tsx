import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PASSWORD_MIN, registerSchema } from '@poppyform/shared'
import { Input } from '@/components/ui/Input'
import { AuthLayout, authLink } from '@/features/auth/AuthLayout'
import { apiFieldErrors, zodFieldErrors, type FieldErrors } from '@/features/auth/fieldErrors'
import { safeNext, useRegister } from '@/features/auth/queries'

export function SignupPage() {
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
    const parsed = registerSchema.safeParse({ name, email, password })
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
      title="Create your account"
      subtitle="Free, and your first form is a minute away."
      error={message}
      submitLabel="Create account"
      pending={register.isPending}
      onSubmit={submit}
      note={
        <>
          By creating an account you agree to the{' '}
          <Link to="/terms" className={authLink}>
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className={authLink}>
            Privacy policy
          </Link>
          .
        </>
      }
      footer={
        <>
          Already have an account?{' '}
          <Link
            to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className={authLink}
          >
            Log in
          </Link>
        </>
      }
    >
      <Input
        label="Name"
        autoComplete="name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
      />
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
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN} characters.`}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
      />
    </AuthLayout>
  )
}
