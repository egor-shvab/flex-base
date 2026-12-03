import { defineFieldsHandler } from '#server/utils/handler'
import { parseBoardColumnQuery } from '#server/utils/record-query'
import { toRecordActor } from '#server/utils/table-access'
import { RecordService } from '#server/services/records'
import type { IRecordBoardSlice } from '#shared/types/record'

export default defineFieldsHandler('READ', async (context): Promise<IRecordBoardSlice> => {
  const { event, tableId, fields } = context
  const { query, groupField, column } = await parseBoardColumnQuery(event, fields)

  return RecordService.listBoardColumn(
    tableId,
    fields,
    query,
    groupField,
    column,
    toRecordActor(context),
  )
})
