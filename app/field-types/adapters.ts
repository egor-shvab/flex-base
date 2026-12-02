import type { TFilterValue } from '#shared/types/filter'
import type { IDateRange, INumberRange } from '#shared/types/range'
import { isRangeFilterValue } from '#shared/utils/filter'
import type { TRecordFieldControl } from '~/field-types/types'
import { toValueList } from '~/utils/value-shape'

export const blankIsNull: Pick<TRecordFieldControl, 'toControl' | 'fromControl'> = {
  toControl: (value) => (typeof value === 'string' ? value : ''),
  fromControl: (model) => (typeof model === 'string' && model !== '' ? model : null),
}

export const listValue: Pick<TRecordFieldControl, 'toControl' | 'fromControl'> = {
  toControl: (value) => toValueList(value),
  fromControl: (model) => toValueList(model),
}

type TRangeBound = string | number | null

/** A range filter's bounds as its control shows them; anything else passes through. */
export function toRangeControl(
  value: TFilterValue,
  toBound: (bound: TRangeBound) => TRangeBound,
): TFilterValue {
  if (!isRangeFilterValue(value)) return value
  // Each bound changes form, not kind: a number range stays one, a date range one
  return { from: toBound(value.from), to: toBound(value.to) } as INumberRange | IDateRange
}

/** A range control's model read back, each bound by its own reader; anything else is no range. */
export function fromRangeControl<TBound>(
  model: TFilterValue,
  readFrom: (bound: TRangeBound) => TBound | null,
  readTo: (bound: TRangeBound) => TBound | null = readFrom,
): { from: TBound | null; to: TBound | null } {
  return isRangeFilterValue(model)
    ? { from: readFrom(model.from), to: readTo(model.to) }
    : { from: null, to: null }
}
