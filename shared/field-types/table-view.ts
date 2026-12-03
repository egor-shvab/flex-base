import { isMultiValue } from '#shared/field-types/cardinality'
import { BOARD_BY_TYPE, CALENDAR_BY_TYPE } from '#shared/field-types/registry'
import type { IField } from '#shared/types/field'

export function canDateRecords(field: IField): boolean {
  const calendar = CALENDAR_BY_TYPE[field.type]
  return calendar !== null && !isMultiValue(field) && calendar(field)
}

export function canGroupRecords(field: IField): boolean {
  return BOARD_BY_TYPE[field.type] && !isMultiValue(field)
}

/** The fields a board groups by: a choice per record, and a colour per choice. */
export function canColourRecords(field: IField): boolean {
  return canGroupRecords(field)
}
