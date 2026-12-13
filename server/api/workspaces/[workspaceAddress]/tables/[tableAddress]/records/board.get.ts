import { defineFieldsHandler } from '#server/utils/handler'
import { parseBoardQuery } from '#server/utils/record-query'
import { toRecordActor } from '#server/utils/table-access'
import { RecordService } from '#server/services/records'
import type { IRecordBoard } from '#shared/types/record'

export default defineFieldsHandler('READ', async (context): Promise<IRecordBoard> => {
  const { event, tableId, fields } = context
  const { query, groupField } = await parseBoardQuery(event, fields)

  return RecordService.listBoard(tableId, fields, query, groupField, toRecordActor(context))
})
