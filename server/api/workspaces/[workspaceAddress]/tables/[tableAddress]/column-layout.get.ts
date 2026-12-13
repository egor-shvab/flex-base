import { defineFieldsHandler } from '#server/utils/handler'
import { ColumnLayoutService } from '#server/services/column-layouts'
import type { IColumnLayoutResponse } from '#shared/types/api'

export default defineFieldsHandler(
  'READ',
  async ({ membership, tableId, fields }): Promise<IColumnLayoutResponse> => {
    const columns = await ColumnLayoutService.findColumnLayout(membership.memberId, tableId, fields)
    return { columns: columns ?? [] }
  },
)
