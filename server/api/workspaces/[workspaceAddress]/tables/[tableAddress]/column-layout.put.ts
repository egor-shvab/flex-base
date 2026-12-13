import { readValidatedBody } from 'h3'
import { defineFieldsHandler } from '#server/utils/handler'
import { ColumnLayoutService } from '#server/services/column-layouts'
import { columnLayoutInputSchema } from '#shared/validation/column-layout'
import type { IColumnLayoutResponse } from '#shared/types/api'

export default defineFieldsHandler(
  'READ',
  async ({ event, membership, tableId, fields }): Promise<IColumnLayoutResponse> => {
    const { columns } = await readValidatedBody(event, columnLayoutInputSchema.parse)
    const kept = await ColumnLayoutService.setColumnLayout(
      { workspaceId: membership.workspace.id, memberId: membership.memberId, tableId },
      columns,
      fields,
    )
    return { columns: kept }
  },
)
