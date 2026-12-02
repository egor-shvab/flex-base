import { readValidatedBody } from 'h3'
import { defineTableHandler } from '#server/utils/handler'
import { ColumnLayoutService } from '#server/services/column-layouts'
import { columnLayoutInputSchema } from '#shared/validation/column-layout'
import type { IColumnLayoutResponse } from '#shared/types/api'

export default defineTableHandler(
  'READ',
  async ({ event, membership, table }): Promise<IColumnLayoutResponse> => {
    const { columns } = await readValidatedBody(event, columnLayoutInputSchema.parse)
    const kept = await ColumnLayoutService.setColumnLayout(
      { workspaceId: membership.workspace.id, memberId: membership.memberId, tableId: table.id },
      columns,
    )
    return { columns: kept }
  },
)
