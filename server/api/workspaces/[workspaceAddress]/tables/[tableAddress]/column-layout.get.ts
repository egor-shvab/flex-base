import { defineTableHandler } from '#server/utils/handler'
import { ColumnLayoutService } from '#server/services/column-layouts'
import type { IColumnLayoutResponse } from '#shared/types/api'

export default defineTableHandler(
  'READ',
  async ({ membership, table }): Promise<IColumnLayoutResponse> => {
    const columns = await ColumnLayoutService.findColumnLayout(membership.memberId, table.id)
    return { columns: columns ?? [] }
  },
)
