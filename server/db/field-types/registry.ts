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

export const FIELD_SQL_BY_TYPE: Record<TFieldType, IFieldSqlRules> = {
  TEXT: MODULES.TEXT.sql,
  EMAIL: MODULES.EMAIL.sql,
  PHONE: MODULES.PHONE.sql,
  URL: MODULES.URL.sql,
  JSON: MODULES.JSON.sql,
  BARCODE: MODULES.BARCODE.sql,
  NUMBER: MODULES.NUMBER.sql,
  RATING: MODULES.RATING.sql,
  DURATION: MODULES.DURATION.sql,
  BOOLEAN: MODULES.BOOLEAN.sql,
  DATE: MODULES.DATE.sql,
  DATETIME: MODULES.DATETIME.sql,
  TIME: MODULES.TIME.sql,
  SELECT: MODULES.SELECT.sql,
  RELATION: MODULES.RELATION.sql,
  MEMBER: MODULES.MEMBER.sql,
  AUTHOR: MODULES.AUTHOR.sql,
  FILE: MODULES.FILE.sql,
  IMAGE: MODULES.IMAGE.sql,
}

export const MULTI_SQL: Record<TFieldType, IFieldSqlRules | null> = {
  TEXT: MODULES.TEXT.multi,
  EMAIL: MODULES.EMAIL.multi,
  PHONE: MODULES.PHONE.multi,
  URL: MODULES.URL.multi,
  JSON: MODULES.JSON.multi,
  BARCODE: MODULES.BARCODE.multi,
  NUMBER: MODULES.NUMBER.multi,
  RATING: MODULES.RATING.multi,
  DURATION: MODULES.DURATION.multi,
  BOOLEAN: MODULES.BOOLEAN.multi,
  DATE: MODULES.DATE.multi,
  DATETIME: MODULES.DATETIME.multi,
  TIME: MODULES.TIME.multi,
  SELECT: MODULES.SELECT.multi,
  RELATION: MODULES.RELATION.multi,
  MEMBER: MODULES.MEMBER.multi,
  AUTHOR: MODULES.AUTHOR.multi,
  FILE: MODULES.FILE.multi,
  IMAGE: MODULES.IMAGE.multi,
}

export function sqlFor(field: IField): IFieldSqlRules {
  return (isMultiValue(field) ? MULTI_SQL[field.type] : null) ?? FIELD_SQL_BY_TYPE[field.type]
}
