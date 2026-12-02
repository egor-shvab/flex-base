import { UNKNOWN_RECORD_LABEL, UNKNOWN_USER_LABEL } from '#shared/constants/record'
import type { IField } from '#shared/types/field'
import type { TFilterValue } from '#shared/types/filter'
import { isListFilterValue, isRangeFilterValue } from '#shared/utils/filter'
import { formatLinkedRecord } from '#shared/utils/record-label'
import type { IFilterSummaryContext, TFilterSummary } from '~/field-types/types'

export function summariseRange(
  value: TFilterValue,
  format: (bound: string | number) => string,
  both: (from: string, to: string) => string,
  lower: (from: string) => string,
  upper: (to: string) => string,
): string {
  if (!isRangeFilterValue(value)) return ''

  const { from, to } = value
  if (from !== null && to !== null) return both(format(from), format(to))
  if (from !== null) return lower(format(from))
  if (to !== null) return upper(format(to))
  return ''
}

/** A range of amounts, each bound read inclusively. */
export function summariseAmountRange(
  value: TFilterValue,
  format: (bound: string | number) => string,
): string {
  return summariseRange(
    value,
    format,
    (from, to) => `between ${from} and ${to}`,
    (from) => `${from} or more`,
    (to) => `${to} or less`,
  )
}

/** A range of moments — days, times — read inclusively: from, until, between. */
export function summariseMomentRange(
  value: TFilterValue,
  format: (bound: string | number) => string,
  both: (from: string, to: string) => string = (from, to) => `between ${from} and ${to}`,
): string {
  return summariseRange(
    value,
    format,
    both,
    (from) => `from ${from}`,
    (to) => `until ${to}`,
  )
}

export function summariseList(value: TFilterValue, entry: (value: string) => string): string {
  if (!isListFilterValue(value) || value.length === 0) return ''

  const entries = value.map(entry)

  return entries.length === 1 ? `is ${entries[0]}` : `is any of ${entries.join(', ')}`
}

export function summariseLinkedRecord(
  ctx: IFilterSummaryContext,
  field: IField,
  address: string,
): string {
  const ref =
    ctx.findLinkedRecordByNumber(field.id, Number(address)) ??
    ctx.findLinkedRecord(field.id, address)

  return ref === undefined ? UNKNOWN_RECORD_LABEL : formatLinkedRecord(ref)
}

/** What every type stored as typed text says of its filter. */
export const summariseContains: TFilterSummary = (value) => `contains ${String(value)}`

export function summariseMember(ctx: IFilterSummaryContext, userId: string): string {
  return ctx.findUser(userId)?.name ?? UNKNOWN_USER_LABEL
}
