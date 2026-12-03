import { defineFieldsHandler } from '#server/utils/handler'
import { ViewSettingsService } from '#server/services/view-settings'
import type { IViewSettingsResponse } from '#shared/types/api'

export default defineFieldsHandler(
  'READ',
  async ({ membership, tableId, fields }): Promise<IViewSettingsResponse> => ({
    settings: await ViewSettingsService.getViewSettings(membership.memberId, tableId, fields),
  }),
)
