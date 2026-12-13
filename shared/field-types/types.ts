import type { z } from 'zod'
import type { IField, IFieldOptions, TFieldAggregate, TFieldType } from '#shared/types/field'
import type { IFilterValueByType, IFilterValueRules } from '#shared/types/filter'
import type { IRecord, TRecordSingleValue } from '#shared/types/record'
import type { IDateRange } from '#shared/types/range'

export interface IValueSchemaRules {
  base: (field: IField) => z.ZodType<TRecordSingleValue>
  listBase: ((field: IField) => z.ZodType<string>) | null
  /** What an empty control stores; `null` is the one blank `required` can refuse. */
  blank: (field: IField) => TRecordSingleValue
  fromQuery: (raw: string) => unknown
}

/**
 * A type's own `Field.options` keys. The request body is flat — one object for every type — so a
 * key belongs to exactly one module and its `input` carries a default, which a body for another
 * type leaves untouched. Methods, not arrow properties: the registry holds every module under one
 * widened type, which only method parameters accept.
 */
export interface IFieldOptionRules<TInput extends z.ZodRawShape, TStored extends z.ZodRawShape> {
  input: TInput
  /** Optional keys: `Field.options` is untyped JSON, read back through this. */
  stored: TStored
  /** Checks across keys, or of one key against the type; left out where the shape says it all. */
  refine?(input: z.output<z.ZodObject<TInput>>, ctx: z.RefinementCtx): void
  toStored(input: z.output<z.ZodObject<TInput>>): IFieldOptions
  /** Why an edit may not move the stored options to these; `undefined` when it may. */
  findChangeError(stored: IFieldOptions, next: IFieldOptions): string | undefined
}

export type TFieldOptionShape = Record<never, never>

export type TFieldReference = 'record' | 'user' | 'file' | null

export interface IFileUploadRules {
  maxBytes: number
  /** Only PNG, JPEG, GIF or WebP, judged by the file's bytes. */
  isImageOnly: boolean
}

/** The record columns a computed value may come from. */
export type TComputedSource = Pick<IRecord, 'createdById' | 'updatedById'>

export type TComputedValue = (record: TComputedSource, field: IField) => TRecordSingleValue

/** How a type that can name a day places records on one. */
export interface ICalendarRules {
  /** Whether this field names a day: a date of coarser precision names none. */
  canDate: (field: IField) => boolean
  /** The filter value matching every record on `day` (`YYYY-MM-DD`), in the type's own format. */
  toDayRange: (day: string) => IDateRange
}

export interface IFieldTypeModule<
  K extends TFieldType,
  TInput extends z.ZodRawShape = TFieldOptionShape,
  TStored extends z.ZodRawShape = TFieldOptionShape,
> {
  label: string
  canBeMultiValue: boolean
  /** Whether a relation may show this field for each linked record — the type alone decides. */
  canLabelRecords: boolean
  /** Whether the field can put a record on a day; `null` for a type that never names one. */
  calendar: ICalendarRules | null
  /** Whether the field can group records into board columns, one per choice. */
  board: boolean
  /** What a stored value points at, in place of the value itself. */
  reference: TFieldReference
  /**
   * Where a computed type reads its value — a column of the record, never `data` — or `null` for
   * a type stored under its key. A computed field is never written, so never required or edited.
   */
  computed: TComputedValue | null
  /** What an upload to the field may be; `null` for a type that stores no file. */
  upload: IFileUploadRules | null
  /** What its footer cell may compute for a single value; a list only says whether it is there. */
  aggregates: readonly TFieldAggregate[]
  /** `null` for a type nothing filters by: it claims no URL param and draws no control. */
  filter: IFilterValueRules<IFilterValueByType[K]> | null
  value: IValueSchemaRules
  options: IFieldOptionRules<TInput, TStored> | null
}
