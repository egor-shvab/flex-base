import type { TFieldType } from '#shared/types/field'
import type { IDateRange, INumberRange } from '#shared/types/range'

export type TSortDirection = 'asc' | 'desc'

export interface IRecordSort {
  key: string
  direction: TSortDirection
}

export type TFilterValue = string | string[] | number | boolean | null | INumberRange | IDateRange

export interface IFilterValueByType extends Record<TFieldType, TFilterValue> {
  TEXT: string
  EMAIL: string
  PHONE: string
  URL: string
  JSON: string
  BARCODE: string
  NUMBER: INumberRange
  RATING: INumberRange
  DURATION: INumberRange
  BOOLEAN: boolean | null
  DATE: IDateRange
  DATETIME: IDateRange
  TIME: IDateRange
  SELECT: string[]
  RELATION: string
  MEMBER: string
  AUTHOR: string
  // Nothing filters by a file: their modules' `filter` is `null`
  FILE: never
  IMAGE: never
}

export type TRecordFilterValues = Record<string, TFilterValue>

export interface IFilterValueRules<TValue extends TFilterValue> {
  shape: 'scalar' | 'list' | 'range'
  empty: TValue
}

export type TFilterParamPart = 'value' | 'from' | 'to'
