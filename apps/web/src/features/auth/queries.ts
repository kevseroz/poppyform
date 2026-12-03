import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  userSchema,
  type DeleteAccountInput,
  type LoginInput,
  type RegisterInput,
  type User,
} from '@poppyform/shared'
import { api, ApiError } from '@/lib/api'

export const meKey = ['me'] as const

/** The logged-in user, or null when logged out. Never an error for "not logged in". */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: async (): Promise<User | null> => {
      try {
        return userSchema.parse(await api('/auth/me'))
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null
        throw err
      }
    },
    staleTime: 5 * 60_000,
  })
}

function useSessionStart<TInput>(path: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TInput) =>
      userSchema.parse(await api(path, { method: 'POST', body: input })),
    onSuccess: (user) => {
      // Drop anything cached for a previous account before showing this one's data.
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== meKey[0] })
      qc.setQueryData(meKey, user)
    },
  })
}

export const useLogin = () => useSessionStart<LoginInput>('/auth/login')
export const useRegister = () => useSessionStart<RegisterInput>('/auth/register')
/** A private demo account with sample forms, deleted after 24 hours. */
export const useDemo = () => useSessionStart<void>('/auth/demo')

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      qc.clear()
      qc.setQueryData(meKey, null)
    },
  })
}

/** Deletes the account and everything in it, then forgets every cached query. */
export function useDeleteAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: DeleteAccountInput) => api('/auth/me', { method: 'DELETE', body: input }),
    onSuccess: () => {
      qc.clear()
      qc.setQueryData(meKey, null)
    },
  })
}

/**
 * Where to go after logging in. Only same-site paths: "//evil.com" or "https://…"
 * would turn the login page into an open redirect.
 */
export function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/forms'
}
