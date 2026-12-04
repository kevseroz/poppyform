import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formResultsSummarySchema, responsesPageSchema, type Range } from '@poppyform/shared'
import { api } from '@/lib/api'

export const resultsKeys = {
  all: (formId: string) => ['results', formId] as const,
  summary: (formId: string, range: Range) => ['results', formId, 'summary', range] as const,
  page: (formId: string, params: { range: Range; page: number; q: string }) =>
    ['results', formId, 'page', params] as const,
}

export function useResultsSummary(formId: string, range: Range) {
  return useQuery({
    queryKey: resultsKeys.summary(formId, range),
    queryFn: async () =>
      formResultsSummarySchema.parse(await api(`/forms/${formId}/summary?range=${range}`)),
  })
}

export const PAGE_SIZE = 25

export function useResponsesPage(
  formId: string,
  params: { range: Range; page: number; q: string },
) {
  return useQuery({
    queryKey: resultsKeys.page(formId, params),
    queryFn: async () => {
      const qs = new URLSearchParams({
        range: params.range,
        page: String(params.page),
        pageSize: String(PAGE_SIZE),
        ...(params.q && { q: params.q }),
      })
      return responsesPageSchema.parse(await api(`/forms/${formId}/responses?${qs}`))
    },
    // Keep the current page on screen while the next one loads (no flash of empty table).
    placeholderData: keepPreviousData,
  })
}

export function useDeleteResponse(formId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (responseId: string) =>
      api(`/forms/${formId}/responses/${responseId}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: resultsKeys.all(formId) }),
  })
}

/** lang: a plain link can't set Accept-Language, so the CSV's headings go in the URL. */
export const csvUrl = (formId: string, range: Range, lang: string) =>
  `${import.meta.env.VITE_API_URL ?? '/api'}/forms/${formId}/responses.csv?range=${range}&lang=${lang}`
