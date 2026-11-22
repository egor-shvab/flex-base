import { AUTHOR_FIELD_TYPE } from '#shared/field-types/author'
import { BARCODE_FIELD_TYPE } from '#shared/field-types/barcode'
import { BOOLEAN_FIELD_TYPE } from '#shared/field-types/boolean'
import { DATE_FIELD_TYPE } from '#shared/field-types/date'
import { DATETIME_FIELD_TYPE } from '#shared/field-types/datetime'
import { DURATION_FIELD_TYPE } from '#shared/field-types/duration'
import { EMAIL_FIELD_TYPE } from '#shared/field-types/email'
import { FILE_FIELD_TYPE } from '#shared/field-types/file'
import { IMAGE_FIELD_TYPE } from '#shared/field-types/image'
import { JSON_FIELD_TYPE } from '#shared/field-types/json'
import { MEMBER_FIELD_TYPE } from '#shared/field-types/member'
import { NUMBER_FIELD_TYPE } from '#shared/field-types/number'
import { PHONE_FIELD_TYPE } from '#shared/field-types/phone'
import { RATING_FIELD_TYPE } from '#shared/field-types/rating'
import { RELATION_FIELD_TYPE } from '#shared/field-types/relation'
import { SELECT_FIELD_TYPE } from '#shared/field-types/select'
import { TEXT_FIELD_TYPE } from '#shared/field-types/text'
import { TIME_FIELD_TYPE } from '#shared/field-types/time'
import { URL_FIELD_TYPE } from '#shared/field-types/url'
import type { z } from 'zod'
import type {
  IFieldOptionRules,
  IFieldTypeModule,
  IFileUploadRules,
  IValueSchemaRules,
  TComputedValue,
  TFieldReference,
} from '#shared/field-types/types'
import type { TFieldType } from '#shared/types/field'
import type { IFilterValueByType, IFilterValueRules } from '#shared/types/filter'

export const FIELD_TYPES = [
  'TEXT',
  'EMAIL',
  'PHONE',
  'URL',
  'JSON',
  'BARCODE',
  'NUMBER',
  'RATING',
  'DURATION',
  'BOOLEAN',
  'DATE',
  'DATETIME',
  'TIME',
  'SELECT',
  'RELATION',
  'MEMBER',
  'AUTHOR',
  'FILE',
  'IMAGE',
] as const

// `satisfies`, not an annotation: the option shapes below are read from each module's own type
const MODULES = {
  TEXT: TEXT_FIELD_TYPE,
  EMAIL: EMAIL_FIELD_TYPE,
  PHONE: PHONE_FIELD_TYPE,
  URL: URL_FIELD_TYPE,
  JSON: JSON_FIELD_TYPE,
  BARCODE: BARCODE_FIELD_TYPE,
  NUMBER: NUMBER_FIELD_TYPE,
  RATING: RATING_FIELD_TYPE,
  DURATION: DURATION_FIELD_TYPE,
  BOOLEAN: BOOLEAN_FIELD_TYPE,
  DATE: DATE_FIELD_TYPE,
  DATETIME: DATETIME_FIELD_TYPE,
  TIME: TIME_FIELD_TYPE,
  SELECT: SELECT_FIELD_TYPE,
  RELATION: RELATION_FIELD_TYPE,
  MEMBER: MEMBER_FIELD_TYPE,
  AUTHOR: AUTHOR_FIELD_TYPE,
  FILE: FILE_FIELD_TYPE,
  IMAGE: IMAGE_FIELD_TYPE,
} satisfies { [K in TFieldType]: IFieldTypeModule<K, z.ZodRawShape, z.ZodRawShape> }

export const FIELD_TYPE_LABELS: Record<TFieldType, string> = {
  TEXT: MODULES.TEXT.label,
  EMAIL: MODULES.EMAIL.label,
  PHONE: MODULES.PHONE.label,
  URL: MODULES.URL.label,
  JSON: MODULES.JSON.label,
  BARCODE: MODULES.BARCODE.label,
  NUMBER: MODULES.NUMBER.label,
  RATING: MODULES.RATING.label,
  DURATION: MODULES.DURATION.label,
  BOOLEAN: MODULES.BOOLEAN.label,
  DATE: MODULES.DATE.label,
  DATETIME: MODULES.DATETIME.label,
  TIME: MODULES.TIME.label,
  SELECT: MODULES.SELECT.label,
  RELATION: MODULES.RELATION.label,
  MEMBER: MODULES.MEMBER.label,
  AUTHOR: MODULES.AUTHOR.label,
  FILE: MODULES.FILE.label,
  IMAGE: MODULES.IMAGE.label,
}

export const MULTI_VALUE_BY_TYPE: Record<TFieldType, boolean> = {
  TEXT: MODULES.TEXT.canBeMultiValue,
  EMAIL: MODULES.EMAIL.canBeMultiValue,
  PHONE: MODULES.PHONE.canBeMultiValue,
  URL: MODULES.URL.canBeMultiValue,
  JSON: MODULES.JSON.canBeMultiValue,
  BARCODE: MODULES.BARCODE.canBeMultiValue,
  NUMBER: MODULES.NUMBER.canBeMultiValue,
  RATING: MODULES.RATING.canBeMultiValue,
  DURATION: MODULES.DURATION.canBeMultiValue,
  BOOLEAN: MODULES.BOOLEAN.canBeMultiValue,
  DATE: MODULES.DATE.canBeMultiValue,
  DATETIME: MODULES.DATETIME.canBeMultiValue,
  TIME: MODULES.TIME.canBeMultiValue,
  SELECT: MODULES.SELECT.canBeMultiValue,
  RELATION: MODULES.RELATION.canBeMultiValue,
  MEMBER: MODULES.MEMBER.canBeMultiValue,
  AUTHOR: MODULES.AUTHOR.canBeMultiValue,
  FILE: MODULES.FILE.canBeMultiValue,
  IMAGE: MODULES.IMAGE.canBeMultiValue,
}

export const FILTER_VALUE_BY_TYPE: {
  [K in TFieldType]: IFilterValueRules<IFilterValueByType[K]> | null
} = {
  TEXT: MODULES.TEXT.filter,
  EMAIL: MODULES.EMAIL.filter,
  PHONE: MODULES.PHONE.filter,
  URL: MODULES.URL.filter,
  JSON: MODULES.JSON.filter,
  BARCODE: MODULES.BARCODE.filter,
  NUMBER: MODULES.NUMBER.filter,
  RATING: MODULES.RATING.filter,
  DURATION: MODULES.DURATION.filter,
  BOOLEAN: MODULES.BOOLEAN.filter,
  DATE: MODULES.DATE.filter,
  DATETIME: MODULES.DATETIME.filter,
  TIME: MODULES.TIME.filter,
  SELECT: MODULES.SELECT.filter,
  RELATION: MODULES.RELATION.filter,
  MEMBER: MODULES.MEMBER.filter,
  AUTHOR: MODULES.AUTHOR.filter,
  FILE: MODULES.FILE.filter,
  IMAGE: MODULES.IMAGE.filter,
}

export const VALUE_SCHEMA_BY_TYPE: Record<TFieldType, IValueSchemaRules> = {
  TEXT: MODULES.TEXT.value,
  EMAIL: MODULES.EMAIL.value,
  PHONE: MODULES.PHONE.value,
  URL: MODULES.URL.value,
  JSON: MODULES.JSON.value,
  BARCODE: MODULES.BARCODE.value,
  NUMBER: MODULES.NUMBER.value,
  RATING: MODULES.RATING.value,
  DURATION: MODULES.DURATION.value,
  BOOLEAN: MODULES.BOOLEAN.value,
  DATE: MODULES.DATE.value,
  DATETIME: MODULES.DATETIME.value,
  TIME: MODULES.TIME.value,
  SELECT: MODULES.SELECT.value,
  RELATION: MODULES.RELATION.value,
  MEMBER: MODULES.MEMBER.value,
  AUTHOR: MODULES.AUTHOR.value,
  FILE: MODULES.FILE.value,
  IMAGE: MODULES.IMAGE.value,
}

export const CAN_LABEL_RECORDS_BY_TYPE: Record<TFieldType, boolean> = {
  TEXT: MODULES.TEXT.canLabelRecords,
  EMAIL: MODULES.EMAIL.canLabelRecords,
  PHONE: MODULES.PHONE.canLabelRecords,
  URL: MODULES.URL.canLabelRecords,
  JSON: MODULES.JSON.canLabelRecords,
  BARCODE: MODULES.BARCODE.canLabelRecords,
  NUMBER: MODULES.NUMBER.canLabelRecords,
  RATING: MODULES.RATING.canLabelRecords,
  DURATION: MODULES.DURATION.canLabelRecords,
  BOOLEAN: MODULES.BOOLEAN.canLabelRecords,
  DATE: MODULES.DATE.canLabelRecords,
  DATETIME: MODULES.DATETIME.canLabelRecords,
  TIME: MODULES.TIME.canLabelRecords,
  SELECT: MODULES.SELECT.canLabelRecords,
  RELATION: MODULES.RELATION.canLabelRecords,
  MEMBER: MODULES.MEMBER.canLabelRecords,
  AUTHOR: MODULES.AUTHOR.canLabelRecords,
  FILE: MODULES.FILE.canLabelRecords,
  IMAGE: MODULES.IMAGE.canLabelRecords,
}

export const REFERENCE_BY_TYPE: Record<TFieldType, TFieldReference> = {
  TEXT: MODULES.TEXT.reference,
  EMAIL: MODULES.EMAIL.reference,
  PHONE: MODULES.PHONE.reference,
  URL: MODULES.URL.reference,
  JSON: MODULES.JSON.reference,
  BARCODE: MODULES.BARCODE.reference,
  NUMBER: MODULES.NUMBER.reference,
  RATING: MODULES.RATING.reference,
  DURATION: MODULES.DURATION.reference,
  BOOLEAN: MODULES.BOOLEAN.reference,
  DATE: MODULES.DATE.reference,
  DATETIME: MODULES.DATETIME.reference,
  TIME: MODULES.TIME.reference,
  SELECT: MODULES.SELECT.reference,
  RELATION: MODULES.RELATION.reference,
  MEMBER: MODULES.MEMBER.reference,
  AUTHOR: MODULES.AUTHOR.reference,
  FILE: MODULES.FILE.reference,
  IMAGE: MODULES.IMAGE.reference,
}

export const COMPUTED_BY_TYPE: Record<TFieldType, TComputedValue | null> = {
  TEXT: MODULES.TEXT.computed,
  EMAIL: MODULES.EMAIL.computed,
  PHONE: MODULES.PHONE.computed,
  URL: MODULES.URL.computed,
  JSON: MODULES.JSON.computed,
  BARCODE: MODULES.BARCODE.computed,
  NUMBER: MODULES.NUMBER.computed,
  RATING: MODULES.RATING.computed,
  DURATION: MODULES.DURATION.computed,
  BOOLEAN: MODULES.BOOLEAN.computed,
  DATE: MODULES.DATE.computed,
  DATETIME: MODULES.DATETIME.computed,
  TIME: MODULES.TIME.computed,
  SELECT: MODULES.SELECT.computed,
  RELATION: MODULES.RELATION.computed,
  MEMBER: MODULES.MEMBER.computed,
  AUTHOR: MODULES.AUTHOR.computed,
  FILE: MODULES.FILE.computed,
  IMAGE: MODULES.IMAGE.computed,
}

export const UPLOAD_BY_TYPE: Record<TFieldType, IFileUploadRules | null> = {
  TEXT: MODULES.TEXT.upload,
  EMAIL: MODULES.EMAIL.upload,
  PHONE: MODULES.PHONE.upload,
  URL: MODULES.URL.upload,
  JSON: MODULES.JSON.upload,
  BARCODE: MODULES.BARCODE.upload,
  NUMBER: MODULES.NUMBER.upload,
  RATING: MODULES.RATING.upload,
  DURATION: MODULES.DURATION.upload,
  BOOLEAN: MODULES.BOOLEAN.upload,
  DATE: MODULES.DATE.upload,
  DATETIME: MODULES.DATETIME.upload,
  TIME: MODULES.TIME.upload,
  SELECT: MODULES.SELECT.upload,
  RELATION: MODULES.RELATION.upload,
  MEMBER: MODULES.MEMBER.upload,
  AUTHOR: MODULES.AUTHOR.upload,
  FILE: MODULES.FILE.upload,
  IMAGE: MODULES.IMAGE.upload,
}

export const FIELD_OPTION_RULES: Record<
  TFieldType,
  IFieldOptionRules<z.ZodRawShape, z.ZodRawShape> | null
> = {
  TEXT: MODULES.TEXT.options,
  EMAIL: MODULES.EMAIL.options,
  PHONE: MODULES.PHONE.options,
  URL: MODULES.URL.options,
  JSON: MODULES.JSON.options,
  BARCODE: MODULES.BARCODE.options,
  NUMBER: MODULES.NUMBER.options,
  RATING: MODULES.RATING.options,
  DURATION: MODULES.DURATION.options,
  BOOLEAN: MODULES.BOOLEAN.options,
  DATE: MODULES.DATE.options,
  DATETIME: MODULES.DATETIME.options,
  TIME: MODULES.TIME.options,
  SELECT: MODULES.SELECT.options,
  RELATION: MODULES.RELATION.options,
  MEMBER: MODULES.MEMBER.options,
  AUTHOR: MODULES.AUTHOR.options,
  FILE: MODULES.FILE.options,
  IMAGE: MODULES.IMAGE.options,
}

type TIntersection<U> = (U extends unknown ? (arg: U) => void : never) extends (
  arg: infer I,
) => void
  ? I
  : never

type TModuleOptionRules = NonNullable<(typeof MODULES)[TFieldType]['options']>

function mergeOptionShapes(
  pick: (rules: IFieldOptionRules<z.ZodRawShape, z.ZodRawShape>) => z.ZodRawShape,
) {
  return Object.fromEntries(
    Object.values(FIELD_OPTION_RULES).flatMap((rules) =>
      rules === null ? [] : Object.entries(pick(rules)),
    ),
  )
}

/** Every type's option keys as one flat body shape; no two modules may declare the same key. */
export const FIELD_OPTION_INPUT_SHAPE = mergeOptionShapes((rules) => rules.input) as TIntersection<
  TModuleOptionRules['input']
>

export const FIELD_OPTION_STORED_SHAPE = mergeOptionShapes(
  (rules) => rules.stored,
) as TIntersection<TModuleOptionRules['stored']>
