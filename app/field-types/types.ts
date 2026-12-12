import type { Component } from 'vue'
import type { TFieldOptionKey } from '#shared/field-types/options'
import type { IUserRef } from '#shared/types/auth'
import type { IField, TFieldType } from '#shared/types/field'
import type { IFilterValueByType, TFilterValue } from '#shared/types/filter'
import type { ILinkedRecord, TRecordSingleValue, TRecordValue } from '#shared/types/record'
import type { TFieldInput } from '#shared/validation/field'

export interface IFieldControl<TValue extends TFilterValue> {
  component: Component
  props: (field: IField) => Record<string, unknown>
  toControl?: (value: TFilterValue) => TFilterValue
  fromControl?: (model: TFilterValue) => TValue
}

export type TRecordFieldControl = Required<IFieldControl<TRecordValue>>

/** A control the type fixes, or one picked by the field's options. */
export type TFieldControlChoice<TControl> = TControl | ((field: IField) => TControl)

/**
 * `TRecordSingleValue`, not `TRecordValue`: `defineProps<T>()` compiles to a runtime check, and
 * the wider union would accept `Array` in cells that cannot render one.
 */
export interface IFieldCellProps {
  field: IField
  value: TRecordSingleValue
  /** Where the cell is drawn: a table row (one line) or the record's detail, with room to spare. */
  layout?: TCellLayout
}

/** `'card'` is a board card: narrow, with room to wrap; a single value draws there as in a row. */
export type TCellLayout = 'row' | 'card' | 'detail'

export interface IMultiValueCellProps {
  field: IField
  value: string[]
  layout?: TCellLayout
}

export interface IFilterSummaryContext {
  findLinkedRecordByNumber: (fieldId: string, number: number) => ILinkedRecord | undefined
  findLinkedRecord: (fieldId: string, recordId: string) => ILinkedRecord | undefined
  findUser: (userId: string) => IUserRef | undefined
}

/**
 * Supplied by the caller: a registry entry would read Pinia's SSR-unsafe module-global instance.
 */
export interface IFieldConfigSummaryContext {
  tableName: (tableId: string) => string | undefined
}

export type TFieldConfigSummary = (field: IField, ctx: IFieldConfigSummaryContext) => string

/**
 * `value` is widened to `TFilterValue`: indexing a mapped type by a union in parameter position
 * collapses to an intersection.
 */
export type TFilterSummary = (
  value: TFilterValue,
  field: IField,
  ctx: IFilterSummaryContext,
) => string

export type TCellAlign = 'start' | 'end'

/** A computed amount or bound — a sum, an average, a range's end — as the field shows a value. */
export type TAggregateFormat = (value: string | number, field: IField) => string

/** A type's own part of the field form: it reads the whole form and changes only its own keys. */
export interface IFieldConfigEditorProps {
  form: TFieldInput
  errors: Partial<Record<keyof TFieldInput, string>>
  isEditing: boolean
}

export interface IFieldConfigEditorEmits {
  update: [change: Partial<TFieldInput>]
}

/** `field` is what an edit started from, `undefined` while creating. */
export interface IFieldConfigContext {
  form: TFieldInput
  field: IField | undefined
}

/** One option key edited by a kit control, with no data beyond the form. */
export interface IFieldConfigControl {
  key: TFieldOptionKey
  component: Component
  props: (ctx: IFieldConfigContext) => Record<string, unknown>
  isVisible?: (ctx: IFieldConfigContext) => boolean
  /** Where the control speaks another shape than the key — a select's string for a number. */
  toControl?: (value: unknown) => unknown
  fromControl?: (model: unknown) => unknown
}

export interface IAppFieldType<K extends TFieldType> {
  /** `null` for a computed type, which no form edits. */
  input: TFieldControlChoice<TRecordFieldControl> | null
  multiInput: TRecordFieldControl | null
  /** `null` exactly where the shared module's `filter` is: nothing filters by the type. */
  filter: TFieldControlChoice<IFieldControl<IFilterValueByType[K]>> | null
  multiFilter: IFieldControl<TFilterValue> | null
  cell: Component
  summary: TFilterSummary
  multiSummary: TFilterSummary | null
  /** `null` exactly where the shared module offers no sum, average or range. */
  formatAggregate: TAggregateFormat | null
  icon: string
  align: TCellAlign
  configSummary: TFieldConfigSummary
  configControls: IFieldConfigControl[]
  configEditor: Component | null
}
