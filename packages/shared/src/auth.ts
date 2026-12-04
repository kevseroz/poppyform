import { z } from 'zod'
import { LOCALES } from './locales'
import type { MsgKey } from './messages'

/** Zod messages are message keys, translated where they're shown. */
const k = (key: MsgKey) => key

export const PASSWORD_MIN = 8
/** bcrypt only reads the first 72 bytes; longer passwords would silently be cut. */
export const PASSWORD_MAX = 72

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email(k('fields.email')))

export const registerSchema = z.object({
  name: z.string().trim().min(1, k('fields.nameRequired')).max(80, k('fields.nameTooLong')),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, k('fields.passwordShort'))
    .refine((p) => new TextEncoder().encode(p).length <= PASSWORD_MAX, k('fields.passwordLong')),
  /** The language the person was using when they signed up. */
  locale: z.enum(LOCALES).optional(),
})
export type RegisterInput = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  email,
  password: z.string().min(1, k('fields.passwordRequired')),
})
export type LoginInput = z.infer<typeof loginSchema>

/** Deleting an account asks for the password again. */
export const deleteAccountSchema = z.object({
  password: z.string().min(1, k('fields.passwordRequired')).max(200),
})
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>

export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  /** Set for "Try the demo" accounts: when the account and its forms are deleted. */
  demoExpiresAt: z.iso.datetime().nullable(),
  /** The language they chose. Null until they pick one or sign up with one (or unknown). */
  locale: z.enum(LOCALES).nullable().catch(null),
})
export type User = z.infer<typeof userSchema>

/** PATCH /auth/me: account settings. Only the language for now. */
export const updateMeSchema = z.object({ locale: z.enum(LOCALES) })
export type UpdateMeInput = z.infer<typeof updateMeSchema>
