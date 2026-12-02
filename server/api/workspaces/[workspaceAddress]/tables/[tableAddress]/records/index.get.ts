import { defineFieldsHandler } from '#server/utils/handler'
import { parseRecordQuery } from '#server/utils/record-query'
import { toRecordActor } from '#server/utils/table-access'
import { RecordService } from '#server/services/records'
import type { IRecordPage } from '#shared/types/record'

export default defineFieldsHandler('READ', async (context): Promise<IRecordPage> => {
  const { event, tableId, fields } = context
  const query = await parseRecordQuery(event, fields)

  return RecordService.listRecords(tableId, fields, query, toRecordActor(context))
})
