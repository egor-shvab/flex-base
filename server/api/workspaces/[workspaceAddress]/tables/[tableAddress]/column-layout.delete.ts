import { defineTableHandler } from '#server/utils/handler'
import { ColumnLayoutService } from '#server/services/column-layouts'
import type { IOkResponse } from '#shared/types/api'

export default defineTableHandler('READ', async ({ membership, table }): Promise<IOkResponse> => {
  await ColumnLayoutService.deleteColumnLayout(membership.memberId, table.id)
  return { ok: true }
})
