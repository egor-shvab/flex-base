import { VIEW_RECORD_COLUMN_KEYS } from '#shared/constants/table-view'
import {
  canColourRecords,
  canDateRecords,
  canGroupRecords,
  toCalendarDayRange,
} from '#shared/field-types/table-view'
import type { IField } from '#shared/types/field'
import type { TRecordFilterValues } from '#shared/types/filter'
import { toRangeIntersection } from '#shared/utils/calendar-day'
import { buildQueryColumns, isRangeFilterValue } from '#shared/utils/filter'
import { canLabelRecords } from '#shared/utils/record-label'

const VIEW_RECORD_COLUMN_KEY_LIST: readonly string[] = VIEW_RECORD_COLUMN_KEYS

function toViewRecordColumns(): IField[] {
  return buildQueryColumns([]).filter((column) => VIEW_RECORD_COLUMN_KEY_LIST.includes(column.key))
}

/** What a calendar may date records by: the fields that place a record on a day, then Created and Updated. */
export function toCalendarColumns(fields: readonly IField[]): IField[] {
  return [...fields.filter(canDateRecords), ...toViewRecordColumns()]
}

/** What a card may show under its title: every field, then Created and Updated. */
export function toCardColumns(fields: readonly IField[]): IField[] {
  return [...fields, ...toViewRecordColumns()]
}

function findFieldBy(
  fields: readonly IField[],
  key: string | null,
  isEligible: (field: IField) => boolean,
): IField | undefined {
  return key === null ? undefined : fields.find((field) => field.key === key && isEligible(field))
}

/** The field `key` names, while a board may still group records by it. */
export function findGroupField(fields: readonly IField[], key: string | null): IField | undefined {
  return findFieldBy(fields, key, canGroupRecords)
}

/** The field `key` names, while a calendar may still colour its records by it. */
export function findColourField(fields: readonly IField[], key: string | null): IField | undefined {
  return findFieldBy(fields, key, canColourRecords)
}

/** The field `key` names, while it may still name records. */
export function findLabelField(fields: readonly IField[], key: string | null): IField | undefined {
  return findFieldBy(fields, key, canLabelRecords)
}

/** The field or record column `key` names, while a calendar may still date records by it. */
export function findCalendarColumn(
  fields: readonly IField[],
  key: string | null,
): IField | undefined {
  return findFieldBy(toCalendarColumns(fields), key, () => true)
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
