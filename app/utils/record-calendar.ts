import type { TCalendarCounts } from '~/stores/record-calendar'
import { formatCount, formatNumber } from '~/utils/format'
import { badgeColorFor } from '#shared/field-types/select'
import type { TBadgeColor } from '#shared/types/color'
import type { IField } from '#shared/types/field'
import type { IRecord } from '#shared/types/record'

/**
 * The «Colour» select's value for no field: not `''`, which a select reads as nothing chosen, and
 * outside the field key pattern, so no field can claim it.
 */
export const NO_COLOUR_KEY = '-'

/** The hue of a record's choice in `colourField`; `null` — the neutral chip — for none or no field. */
export function toRecordColor(
  record: IRecord,
  colourField: IField | undefined,
): TBadgeColor | null {
  if (!colourField) return null
  const value = record.data[colourField.key]
  return typeof value === 'string' && value !== '' ? badgeColorFor(colourField, value) : null
}

/** A count the server stopped reading at its cap, as the pager writes one: «1,000+ records». */
function formatCappedCount(count: number, isCapped: boolean, noun: string): string {
  return isCapped ? `${formatNumber(count)}+ ${noun}s` : formatCount(count, noun)
}

/** «25 of 207 records dated here»: the month's records among every record the view matches. */
export function summariseCalendarMonth(counts: TCalendarCounts): string {
  const total = counts.monthCount + counts.outsideCount + counts.undatedCount
  const isCapped = counts.outsideCapped || counts.undatedCapped
  return `${formatNumber(counts.monthCount)} of ${formatCappedCount(total, isCapped, 'record')} dated here`
}

/** «171 records», dated outside the month. */
export function summariseOutsideMonth(counts: TCalendarCounts): string {
  return formatCappedCount(counts.outsideCount, counts.outsideCapped, 'record')
}

/** A capped count alone: «1,000+». */
export function formatCappedNumber(count: number, isCapped: boolean): string {
  return `${formatNumber(count)}${isCapped ? '+' : ''}`
}
