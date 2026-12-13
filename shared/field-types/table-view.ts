import { isMultiValue } from '#shared/field-types/cardinality'
import { BOARD_BY_TYPE, CALENDAR_BY_TYPE } from '#shared/field-types/registry'
import { choiceValues } from '#shared/field-types/select'
import type { IField } from '#shared/types/field'
import type { IDateRange } from '#shared/types/range'

export function canDateRecords(field: IField): boolean {
  const calendar = CALENDAR_BY_TYPE[field.type]
  return calendar !== null && !isMultiValue(field) && calendar.canDate(field)
}

/** The range filter on `field` that matches every record on `day`; only for a field that `canDateRecords`. */
export function toCalendarDayRange(field: IField, day: string): IDateRange {
  const calendar = CALENDAR_BY_TYPE[field.type]
  if (!calendar) throw new Error(`${field.type} fields name no day`)
  return calendar.toDayRange(day)
}

/** The value a record created on `day` starts with: the first moment of the day on `field`. */
export function toCalendarDayValue(field: IField, day: string): string {
  const { from } = toCalendarDayRange(field, day)
  if (from === null) throw new Error(`${field.type} fields open no day`)
  return from
}

export function canGroupRecords(field: IField): boolean {
  return BOARD_BY_TYPE[field.type] && !isMultiValue(field)
}

/** The fields a board groups by: a choice per record, and a colour per choice. */
export function canColourRecords(field: IField): boolean {
  return canGroupRecords(field)
}

/** A board's columns in order: «No {field}» (`null`) first, then the field's choices as listed. */
export function toBoardColumnValues(field: IField): (string | null)[] {
  return [null, ...choiceValues(field)]
}
