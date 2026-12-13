import { readValidatedBody } from 'h3'
import { defineFieldsHandler } from '#server/utils/handler'
import { ViewSettingsService } from '#server/services/view-settings'
import { viewSettingsInputSchema } from '#shared/validation/view-settings'
import type { IViewSettingsResponse } from '#shared/types/api'

export default defineFieldsHandler(
  'READ',
  async ({ event, membership, tableId, fields }): Promise<IViewSettingsResponse> => {
    const input = await readValidatedBody(event, viewSettingsInputSchema.parse)
    const settings = await ViewSettingsService.setViewSettings(
      { workspaceId: membership.workspace.id, memberId: membership.memberId, tableId },
      input,
      fields,
    )
    return { settings }
  },
)
