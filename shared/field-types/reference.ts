import { REFERENCE_BY_TYPE } from '#shared/field-types/registry'
import type { IField } from '#shared/types/field'

/** Whether the field stores ids of records in another table. */
export function isRecordReference(field: Pick<IField, 'type'>): boolean {
  return REFERENCE_BY_TYPE[field.type] === 'record'
}

/** Whether the field shows users by their id — stored, or read from the record. */
export function isUserReference(field: Pick<IField, 'type'>): boolean {
  return REFERENCE_BY_TYPE[field.type] === 'user'
}

/** Whether the field stores ids of uploaded files. */
export function isFileReference(field: Pick<IField, 'type'>): boolean {
  return REFERENCE_BY_TYPE[field.type] === 'file'
}
