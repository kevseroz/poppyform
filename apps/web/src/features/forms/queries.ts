import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  formSummarySchema,
  type CreateFormInput,
  type FormSummary,
  type UpdateFormInput,
} from '@formbloom/shared'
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

export function useForm(id: string) {
  const qc = useQueryClient()
  return useQuery({
    queryKey: formKeys.detail(id),
    queryFn: async () => formSummarySchema.parse(await api(`/forms/${id}`)),
    // Coming from the dashboard, show the card's data at once while the fresh copy loads.
    placeholderData: () => qc.getQueryData<FormSummary[]>(formKeys.all)?.find((f) => f.id === id),
  })
}

function useFormMutation<TVars, TData>(fn: (vars: TVars) => Promise<TData>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      const form = formSummarySchema.safeParse(data)
      if (form.success) qc.setQueryData(formKeys.detail(form.data.id), form.data)
      return qc.invalidateQueries({ queryKey: formKeys.all, exact: true })
    },
  })
}

export function useCreateForm() {
  return useFormMutation(async (input: CreateFormInput = {}) =>
    formSummarySchema.parse(await api('/forms', { method: 'POST', body: input })),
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
      return qc.invalidateQueries({ queryKey: formKeys.all, exact: true })
    },
  })
}
