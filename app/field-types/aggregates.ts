import type { IField, TFieldAggregate } from '#shared/types/field'
import type { TAggregateResult, TRecordSingleValue } from '#shared/types/record'
import { AGGREGATE_FORMATS } from '~/field-types/registry'
import { formatNumber } from '~/utils/format'

/** `menu` names the choice; `cell` names the result beside its value, set in small capitals. */
export const AGGREGATE_LABELS: Record<TFieldAggregate, { menu: string; cell: string }> = {
  SUM: { menu: 'Sum', cell: 'Sum' },
  AVERAGE: { menu: 'Average', cell: 'Avg' },
  RANGE: { menu: 'Min / Max', cell: 'Range' },
  FILLED: { menu: 'Filled', cell: 'Filled' },
  EMPTY: { menu: 'Empty', cell: 'Empty' },
  UNIQUE: { menu: 'Unique', cell: 'Unique' },
}

/** Blank is a dash, as in a cell: no values to add up is not a sum of zero. */
const BLANK = '—'

function formatAmount(value: TRecordSingleValue, field: IField): string {
  if (value === null || typeof value === 'boolean') return BLANK

  const format = AGGREGATE_FORMATS[field.type]
  return format ? format(value, field) : String(value)
}

/** A footer result as its cell writes it, after the label: `€1,250.00`, `3 Jan 2025 – 9 Mar 2026`. */
export function summariseAggregate(result: TAggregateResult, field: IField): string {
  switch (result.aggregate) {
    case 'SUM':
      return formatAmount(result.value, field)
    case 'AVERAGE':
      return result.value === null
        ? BLANK
        : `${formatAmount(result.value, field)} of ${formatNumber(result.count)}`
    case 'RANGE': {
      const min = formatAmount(result.min, field)
      const max = formatAmount(result.max, field)
      return min === max ? min : `${min} – ${max}`
    }
    default:
      return formatNumber(result.count)
  }
}
