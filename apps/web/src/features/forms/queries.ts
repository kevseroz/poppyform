import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  formDetailSchema,
  formSummarySchema,
  type CreateFormInput,
  type FormDetail,
  type UpdateFormInput,
} from '@poppyform/shared'
import { currentLocale } from '@/i18n'
import { api } from '@/lib/api'

export const formKeys = {
  all: ['forms'] as const,
  detail: (id: string) => ['forms', id] as const,
}

const formList = formSummarySchema.array()

export function useForms() {
  return useQuery({
    queryKey: formKeys.all,
    queryFn: async () => formList.parse(await api('/forms')),
  })
}

/** One form with its draft. Always refetched on mount: the builder must start from the latest. */
export function useForm(id: string) {
  return useQuery({
    queryKey: formKeys.detail(id),
    queryFn: async () => formDetailSchema.parse(await api(`/forms/${id}`)),
    refetchOnMount: 'always',
  })
}

function useFormMutation<TVars, TData>(fn: (vars: TVars) => Promise<TData>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      // Merge the new summary into a cached detail, keeping its draft.
      const form = formSummarySchema.safeParse(data)
      if (form.success) {
        qc.setQueryData<FormDetail>(formKeys.detail(form.data.id), (old) =>
          old ? { ...old, ...form.data } : old,
        )
      }
      // Refresh the list in the background. Returning (awaiting) it would hold back the
      // caller's next step (like opening a new form) until the whole list had reloaded.
      void qc.invalidateQueries({ queryKey: formKeys.all, exact: true })
    },
  })
}

export function useCreateForm() {
  return useFormMutation(async (input: CreateFormInput = {}) =>
    formSummarySchema.parse(
      // New forms (and templates) start in the language the app is showing.
      await api('/forms', { method: 'POST', body: { locale: currentLocale(), ...input } }),
    ),
  )
}

export function useUpdateForm() {
  return useFormMutation(async ({ id, ...input }: UpdateFormInput & { id: string }) =>
    formSummarySchema.parse(await api(`/forms/${id}`, { method: 'PATCH', body: input })),
  )
}

export function useDuplicateForm() {
  return useFormMutation(async (id: string) =>
    formSummarySchema.parse(await api(`/forms/${id}/duplicate`, { method: 'POST' })),
  )
}

export function useDeleteForm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api(`/forms/${id}`, { method: 'DELETE' }),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: formKeys.detail(id) })
      // Refresh the list in the background. Returning (awaiting) it would hold back the
      // caller's next step (like opening a new form) until the whole list had reloaded.
      void qc.invalidateQueries({ queryKey: formKeys.all, exact: true })
    },
  })
}

export function usePublishForm() {
  return useFormMutation(async (id: string) =>
    formSummarySchema.parse(await api(`/forms/${id}/publish`, { method: 'POST' })),
  )
}

export function useUnpublishForm() {
  return useFormMutation(async (id: string) =>
    formSummarySchema.parse(await api(`/forms/${id}/unpublish`, { method: 'POST' })),
  )
}
