import { PRESENCE_AGGREGATES } from '#shared/constants/aggregate'
import { isMultiValue } from '#shared/field-types/cardinality'
import { AGGREGATES_BY_TYPE } from '#shared/field-types/registry'
import type { IField, TFieldAggregate } from '#shared/types/field'

/** What the field's footer cell may compute: a list of values only says whether it is there. */
export function aggregatesFor(field: Pick<IField, 'type' | 'options'>): readonly TFieldAggregate[] {
  return isMultiValue(field) ? PRESENCE_AGGREGATES : AGGREGATES_BY_TYPE[field.type]
}

export function canAggregate(
  field: Pick<IField, 'type' | 'options'>,
  aggregate: TFieldAggregate,
): boolean {
  return aggregatesFor(field).includes(aggregate)
}
