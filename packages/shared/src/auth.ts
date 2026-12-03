import { z } from 'zod'

export const PASSWORD_MIN = 8
/** bcrypt only reads the first 72 bytes; longer passwords would silently be cut. */
export const PASSWORD_MAX = 72

const email = z.string().trim().toLowerCase().pipe(z.email('Enter an email like name@example.com.'))

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tell us your name.')
    .max(80, 'Keep your name under 80 characters.'),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
    .refine(
      (p) => new TextEncoder().encode(p).length <= PASSWORD_MAX,
      'That password is too long.',
    ),
})
export type RegisterInput = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
})
export type LoginInput = z.infer<typeof loginSchema>

/** Deleting an account asks for the password again. Demo accounts have none, so it's optional. */
export const deleteAccountSchema = z.object({
  password: z.string().max(200).optional(),
})
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>

export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  /** Set for "Try the demo" accounts: when the account and its forms are deleted. */
  demoExpiresAt: z.iso.datetime().nullable(),
})
export type User = z.infer<typeof userSchema>
