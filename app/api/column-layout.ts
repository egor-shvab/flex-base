import { useApi } from '~/api/client'
import { apiPath } from '~/api/paths'
import type { IColumnLayoutResponse, IOkResponse } from '#shared/types/api'
import type { TColumnLayout } from '#shared/types/column-layout'

export function useColumnLayoutApi() {
  const api = useApi()

  return {
    get: (workspaceAddress: string, tableAddress: string, signal?: AbortSignal) =>
      api<IColumnLayoutResponse>(apiPath.columnLayout(workspaceAddress, tableAddress), { signal }),
    save: (workspaceAddress: string, tableAddress: string, columns: TColumnLayout) =>
      api<IColumnLayoutResponse>(apiPath.columnLayout(workspaceAddress, tableAddress), {
        method: 'PUT',
        body: { columns },
      }),
    reset: (workspaceAddress: string, tableAddress: string) =>
      api<IOkResponse>(apiPath.columnLayout(workspaceAddress, tableAddress), {
        method: 'DELETE',
      }),
  }
}
