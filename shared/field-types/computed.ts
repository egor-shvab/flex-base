import { COMPUTED_BY_TYPE } from '#shared/field-types/registry'
import type { TComputedSource } from '#shared/field-types/types'
import type { IField } from '#shared/types/field'
import type { TRecordValue } from '#shared/types/record'

/** Whether the field's value is read from the record rather than stored: never written. */
export function isComputedField(field: Pick<IField, 'type'>): boolean {
  return COMPUTED_BY_TYPE[field.type] !== null
}

/** The value a field shows for a record: a computed type's column, else its key in `data`. */
export function readFieldValue(
  record: TComputedSource & { data: Readonly<Record<string, TRecordValue>> },
  field: IField,
): TRecordValue {
  const computed = COMPUTED_BY_TYPE[field.type]
  return computed ? computed(record, field) : (record.data[field.key] ?? null)
}
