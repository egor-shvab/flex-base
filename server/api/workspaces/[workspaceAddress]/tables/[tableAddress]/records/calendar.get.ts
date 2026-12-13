import { defineFieldsHandler } from '#server/utils/handler'
import { parseCalendarQuery } from '#server/utils/record-query'
import { toRecordActor } from '#server/utils/table-access'
import { RecordService } from '#server/services/records'
import type { IRecordCalendar } from '#shared/types/record'

export default defineFieldsHandler('READ', async (context): Promise<IRecordCalendar> => {
  const { event, tableId, fields } = context
  const { query, dateField, window } = await parseCalendarQuery(event, fields)

  return RecordService.listCalendar(
    tableId,
    fields,
    query,
    dateField,
    window,
    toRecordActor(context),
  )
})
