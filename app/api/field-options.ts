import { useApi } from '~/api/client'

type TFieldPath = (workspaceAddress: string, tableAddress: string, fieldId: string) => string

/** A field's picker endpoint: its default list, and a search of it by `q`. */
export function useFieldOptionsApi<TResponse>(pathFor: TFieldPath) {
  const api = useApi()

  return {
    options: (workspaceAddress: string, tableAddress: string, fieldId: string) =>
      api<TResponse>(pathFor(workspaceAddress, tableAddress, fieldId)),
    search: (
      workspaceAddress: string,
      tableAddress: string,
      fieldId: string,
      term: string,
      signal: AbortSignal,
    ) =>
      api<TResponse>(pathFor(workspaceAddress, tableAddress, fieldId), {
        query: { q: term },
        signal,
      }),
  }
}
