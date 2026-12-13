import { useApi } from '~/api/client'
import { apiPath } from '~/api/paths'
import type { IViewSettingsResponse } from '#shared/types/api'
import type { ITableViewSettings } from '#shared/types/view-settings'

export function useViewSettingsApi() {
  const api = useApi()

  return {
    get: (workspaceAddress: string, tableAddress: string, signal?: AbortSignal) =>
      api<IViewSettingsResponse>(apiPath.viewSettings(workspaceAddress, tableAddress), { signal }),
    save: (workspaceAddress: string, tableAddress: string, settings: ITableViewSettings) =>
      api<IViewSettingsResponse>(apiPath.viewSettings(workspaceAddress, tableAddress), {
        method: 'PUT',
        body: settings,
      }),
  }
}
