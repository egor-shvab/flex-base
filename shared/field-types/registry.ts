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
  ICalendarRules,
  IFieldOptionRules,
  IFieldTypeModule,
  IFileUploadRules,
  IValueSchemaRules,
  TComputedValue,
  TFieldReference,
} from '#shared/field-types/types'
import type { TFieldAggregate, TFieldType } from '#shared/types/field'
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

type TModules = typeof MODULES

/** One slot of every module, keyed by its type: how each map below is built. */
function pickSlot<S extends keyof TModules[TFieldType]>(
  slot: S,
): { [K in TFieldType]: TModules[K][S] } {
  return Object.fromEntries(FIELD_TYPES.map((type) => [type, MODULES[type][slot]])) as {
    [K in TFieldType]: TModules[K][S]
  }
}

export const FIELD_TYPE_LABELS: Record<TFieldType, string> = pickSlot('label')

export const MULTI_VALUE_BY_TYPE: Record<TFieldType, boolean> = pickSlot('canBeMultiValue')

export const AGGREGATES_BY_TYPE: Record<TFieldType, readonly TFieldAggregate[]> =
  pickSlot('aggregates')

export const FILTER_VALUE_BY_TYPE: {
  [K in TFieldType]: IFilterValueRules<IFilterValueByType[K]> | null
} = pickSlot('filter')

export const VALUE_SCHEMA_BY_TYPE: Record<TFieldType, IValueSchemaRules> = pickSlot('value')

export const CAN_LABEL_RECORDS_BY_TYPE: Record<TFieldType, boolean> = pickSlot('canLabelRecords')

export const CALENDAR_BY_TYPE: Record<TFieldType, ICalendarRules | null> = pickSlot('calendar')

export const BOARD_BY_TYPE: Record<TFieldType, boolean> = pickSlot('board')

export const REFERENCE_BY_TYPE: Record<TFieldType, TFieldReference> = pickSlot('reference')

export const COMPUTED_BY_TYPE: Record<TFieldType, TComputedValue | null> = pickSlot('computed')

export const UPLOAD_BY_TYPE: Record<TFieldType, IFileUploadRules | null> = pickSlot('upload')

export const FIELD_OPTION_RULES: Record<
  TFieldType,
  IFieldOptionRules<z.ZodRawShape, z.ZodRawShape> | null
> = pickSlot('options')

type TIntersection<U> = (U extends unknown ? (arg: U) => void : never) extends (
  arg: infer I,
) => void
  ? I
  : never

type TModuleOptionRules = NonNullable<(typeof MODULES)[TFieldType]['options']>

function buildOptionShape(
  pick: (rules: IFieldOptionRules<z.ZodRawShape, z.ZodRawShape>) => z.ZodRawShape,
) {
  return Object.fromEntries(
    Object.values(FIELD_OPTION_RULES).flatMap((rules) =>
      rules === null ? [] : Object.entries(pick(rules)),
    ),
  )
}

/** Every type's option keys as one flat body shape; no two modules may declare the same key. */
export const FIELD_OPTION_INPUT_SHAPE = buildOptionShape((rules) => rules.input) as TIntersection<
  TModuleOptionRules['input']
>

export const FIELD_OPTION_STORED_SHAPE = buildOptionShape((rules) => rules.stored) as TIntersection<
  TModuleOptionRules['stored']
>
