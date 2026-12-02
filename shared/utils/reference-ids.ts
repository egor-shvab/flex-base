import type { IField } from '#shared/types/field'
import type { TRecordData } from '#shared/types/record'

/** The ids a reference holds, one or a list; a blank or a non-string entry is no id. */
export function toReferenceIds(value: unknown): string[] {
  return (Array.isArray(value) ? value : [value]).filter(
    (id): id is string => typeof id === 'string' && id !== '',
  )
}

/** Whether the stored data already holds `id` under the field: a value kept, not named anew. */
export function isStoredReference(
  stored: TRecordData | null,
  field: Pick<IField, 'key'>,
  id: string,
): boolean {
  return toReferenceIds(stored?.[field.key]).includes(id)
}
