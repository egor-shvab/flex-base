import type { AUTHOR_SOURCES } from '#shared/field-types/author'
import type { BARCODE_FORMATS } from '#shared/field-types/barcode'
import type { DATE_PRECISIONS } from '#shared/field-types/date'
import type { NUMBER_FORMATS } from '#shared/field-types/number'
import type { FIELD_TYPES } from '#shared/field-types/registry'
import type { FIELD_AGGREGATES } from '#shared/constants/aggregate'
import type { CURRENCY_CODES } from '#shared/constants/field'
import type { TBadgeColor } from '#shared/types/color'

export type TFieldType = (typeof FIELD_TYPES)[number]

export type TNumberFormat = (typeof NUMBER_FORMATS)[number]

export type TCurrencyCode = (typeof CURRENCY_CODES)[number]

export type TDatePrecision = (typeof DATE_PRECISIONS)[number]

export type TBarcodeFormat = (typeof BARCODE_FORMATS)[number]

export type TAuthorSource = (typeof AUTHOR_SOURCES)[number]

export type TFieldAggregate = (typeof FIELD_AGGREGATES)[number]

export interface IFieldChoice {
  value: string
  color: TBadgeColor
}

export interface IFieldOptions {
  choices?: IFieldChoice[]
  targetTableId?: string
  labelFieldKey?: string
  multiline?: boolean
  numberFormat?: TNumberFormat
  currency?: TCurrencyCode
  datePrecision?: TDatePrecision
  canBeUnset?: boolean
  ratingMax?: number
  barcodeFormat?: TBarcodeFormat
  authorSource?: TAuthorSource
  multiple?: boolean
}

export interface IField {
  id: string
  name: string
  key: string
  type: TFieldType
  required: boolean
  options: IFieldOptions | null
  order: number
  indexed: boolean
  /** What the field's footer cell computes; `null` leaves it blank. */
  aggregate: TFieldAggregate | null
  /** The version an edit sends as `If-Match`; absent on the record columns, which are not stored. */
  updatedAt?: string
}
