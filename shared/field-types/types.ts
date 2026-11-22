import type { z } from 'zod'
import type { IField, IFieldOptions, TFieldType } from '#shared/types/field'
import type { IFilterValueByType, IFilterValueRules } from '#shared/types/filter'
import type { TRecordSingleValue } from '#shared/types/record'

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

export interface IFieldTypeModule<
  K extends TFieldType,
  TInput extends z.ZodRawShape = TFieldOptionShape,
  TStored extends z.ZodRawShape = TFieldOptionShape,
> {
  label: string
  canBeMultiValue: boolean
  /** Whether a relation may show this field for each linked record — the type alone decides. */
  canLabelRecords: boolean
  /** What a stored value points at, in place of the value itself. */
  reference: 'record' | null
  filter: IFilterValueRules<IFilterValueByType[K]>
  value: IValueSchemaRules
  options: IFieldOptionRules<TInput, TStored> | null
}
