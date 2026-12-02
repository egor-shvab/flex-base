import { defineFieldsHandler } from '#server/utils/handler'
import { parseRecordQuery } from '#server/utils/record-query'
import { toRecordActor } from '#server/utils/table-access'
import { RecordService } from '#server/services/records'
import type { IRecordAggregates } from '#shared/types/record'

export default defineFieldsHandler('READ', async (context): Promise<IRecordAggregates> => {
  const { event, tableId, fields } = context
  const query = await parseRecordQuery(event, fields)

  return RecordService.listFieldAggregates(tableId, fields, query, toRecordActor(context))
})
