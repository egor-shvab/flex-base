import { CALENDAR_RECORD_COLUMN_KEYS } from '#shared/constants/table-view'
import { canDateRecords, toCalendarDayRange } from '#shared/field-types/table-view'
import type { IField } from '#shared/types/field'
import type { TRecordFilterValues } from '#shared/types/filter'
import { toRangeIntersection } from '#shared/utils/calendar-day'
import { buildQueryColumns, isRangeFilterValue } from '#shared/utils/filter'

const CALENDAR_RECORD_COLUMN_KEY_LIST: readonly string[] = CALENDAR_RECORD_COLUMN_KEYS

/** What a calendar may date records by: the fields that place a record on a day, then Created and Updated. */
export function toCalendarColumns(fields: readonly IField[]): IField[] {
  const recordColumns = buildQueryColumns([]).filter((column) =>
    CALENDAR_RECORD_COLUMN_KEY_LIST.includes(column.key),
  )
  return [...fields.filter(canDateRecords), ...recordColumns]
}

/**
 * The view's filters narrowed to the records `dateField` puts on `day`: a filter already on the
 * field keeps only the part of the day it allows. `null` where it allows none of it — nothing to ask.
 */
export function buildCalendarDayFilters(
  filters: TRecordFilterValues,
  dateField: IField,
  day: string,
): TRecordFilterValues | null {
  const dayRange = toCalendarDayRange(dateField, day)
  const filter = filters[dateField.key]
  const range =
    filter !== undefined && isRangeFilterValue(filter)
      ? toRangeIntersection(dayRange, {
          from: toRangeBound(filter.from),
          to: toRangeBound(filter.to),
        })
      : dayRange

  return range ? { ...filters, [dateField.key]: range } : null
}

/** A date field's filter holds text; a number bound would come only from a mistyped key. */
function toRangeBound(bound: string | number | null): string | null {
  return typeof bound === 'string' ? bound : null
}
