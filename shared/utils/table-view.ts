import { CALENDAR_RECORD_COLUMN_KEYS } from '#shared/constants/table-view'
import { canDateRecords } from '#shared/field-types/table-view'
import type { IField } from '#shared/types/field'
import { buildQueryColumns } from '#shared/utils/filter'

const CALENDAR_RECORD_COLUMN_KEY_LIST: readonly string[] = CALENDAR_RECORD_COLUMN_KEYS

/** What a calendar may date records by: the fields that place a record on a day, then Created and Updated. */
export function toCalendarColumns(fields: readonly IField[]): IField[] {
  const recordColumns = buildQueryColumns([]).filter((column) =>
    CALENDAR_RECORD_COLUMN_KEY_LIST.includes(column.key),
  )
  return [...fields.filter(canDateRecords), ...recordColumns]
}
