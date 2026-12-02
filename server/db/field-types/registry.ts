import { AUTHOR_FIELD_SQL } from '#server/db/field-types/author'
import { BARCODE_FIELD_SQL } from '#server/db/field-types/barcode'
import { BOOLEAN_FIELD_SQL } from '#server/db/field-types/boolean'
import { DATE_FIELD_SQL } from '#server/db/field-types/date'
import { DATETIME_FIELD_SQL } from '#server/db/field-types/datetime'
import { DURATION_FIELD_SQL } from '#server/db/field-types/duration'
import { EMAIL_FIELD_SQL } from '#server/db/field-types/email'
import { FILE_FIELD_SQL } from '#server/db/field-types/file'
import { IMAGE_FIELD_SQL } from '#server/db/field-types/image'
import { JSON_FIELD_SQL } from '#server/db/field-types/json'
import { MEMBER_FIELD_SQL } from '#server/db/field-types/member'
import { NUMBER_FIELD_SQL } from '#server/db/field-types/number'
import { PHONE_FIELD_SQL } from '#server/db/field-types/phone'
import { RATING_FIELD_SQL } from '#server/db/field-types/rating'
import { RELATION_FIELD_SQL } from '#server/db/field-types/relation'
import { SELECT_FIELD_SQL } from '#server/db/field-types/select'
import { TEXT_FIELD_SQL } from '#server/db/field-types/text'
import { TIME_FIELD_SQL } from '#server/db/field-types/time'
import { URL_FIELD_SQL } from '#server/db/field-types/url'
import type { IFieldSqlModule, IFieldSqlRules } from '#server/db/field-types/types'
import { isMultiValue } from '#shared/field-types/cardinality'
import { FIELD_TYPES } from '#shared/field-types/registry'
import type { IField, TFieldType } from '#shared/types/field'

const MODULES: Record<TFieldType, IFieldSqlModule> = {
  TEXT: TEXT_FIELD_SQL,
  EMAIL: EMAIL_FIELD_SQL,
  PHONE: PHONE_FIELD_SQL,
  URL: URL_FIELD_SQL,
  JSON: JSON_FIELD_SQL,
  BARCODE: BARCODE_FIELD_SQL,
  NUMBER: NUMBER_FIELD_SQL,
  RATING: RATING_FIELD_SQL,
  DURATION: DURATION_FIELD_SQL,
  BOOLEAN: BOOLEAN_FIELD_SQL,
  DATE: DATE_FIELD_SQL,
  DATETIME: DATETIME_FIELD_SQL,
  TIME: TIME_FIELD_SQL,
  SELECT: SELECT_FIELD_SQL,
  RELATION: RELATION_FIELD_SQL,
  MEMBER: MEMBER_FIELD_SQL,
  AUTHOR: AUTHOR_FIELD_SQL,
  FILE: FILE_FIELD_SQL,
  IMAGE: IMAGE_FIELD_SQL,
}

/** One slot of every module, keyed by its type: how each map below is built. */
function pickSlot<S extends keyof IFieldSqlModule>(
  slot: S,
): Record<TFieldType, IFieldSqlModule[S]> {
  return Object.fromEntries(FIELD_TYPES.map((type) => [type, MODULES[type][slot]])) as Record<
    TFieldType,
    IFieldSqlModule[S]
  >
}

export const FIELD_SQL_BY_TYPE: Record<TFieldType, IFieldSqlRules> = pickSlot('sql')

export const MULTI_SQL: Record<TFieldType, IFieldSqlRules | null> = pickSlot('multi')

export function sqlFor(field: IField): IFieldSqlRules {
  return (isMultiValue(field) ? MULTI_SQL[field.type] : null) ?? FIELD_SQL_BY_TYPE[field.type]
}
