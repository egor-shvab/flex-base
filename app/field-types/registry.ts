import type { Component } from 'vue'
import { isMultiValue } from '#shared/field-types/cardinality'
import { FIELD_TYPES } from '#shared/field-types/registry'
import type { IField, TFieldType } from '#shared/types/field'
import type { IFilterValueByType, TFilterValue } from '#shared/types/filter'
import { AUTHOR_APP_FIELD_TYPE } from '~/field-types/author'
import { BARCODE_APP_FIELD_TYPE } from '~/field-types/barcode'
import { BOOLEAN_APP_FIELD_TYPE } from '~/field-types/boolean'
import { DATE_APP_FIELD_TYPE } from '~/field-types/date'
import { DATETIME_APP_FIELD_TYPE } from '~/field-types/datetime'
import { DURATION_APP_FIELD_TYPE } from '~/field-types/duration'
import { EMAIL_APP_FIELD_TYPE } from '~/field-types/email'
import { FILE_APP_FIELD_TYPE } from '~/field-types/file'
import { IMAGE_APP_FIELD_TYPE } from '~/field-types/image'
import { JSON_APP_FIELD_TYPE } from '~/field-types/json'
import { MEMBER_APP_FIELD_TYPE } from '~/field-types/member'
import { NUMBER_APP_FIELD_TYPE } from '~/field-types/number'
import { PHONE_APP_FIELD_TYPE } from '~/field-types/phone'
import { RATING_APP_FIELD_TYPE } from '~/field-types/rating'
import { RELATION_APP_FIELD_TYPE } from '~/field-types/relation'
import { SELECT_APP_FIELD_TYPE } from '~/field-types/select'
import { TEXT_APP_FIELD_TYPE } from '~/field-types/text'
import { TIME_APP_FIELD_TYPE } from '~/field-types/time'
import { URL_APP_FIELD_TYPE } from '~/field-types/url'
import type {
  IAppFieldType,
  IFieldConfigControl,
  IFieldControl,
  TAggregateFormat,
  TCellAlign,
  TFieldControlChoice,
  TFieldConfigSummary,
  TFilterSummary,
  TRecordFieldControl,
} from '~/field-types/types'

/**
 * Must never import `MultiValueCell`, which reads `FIELD_CELLS` back out of here — hence
 * `cellComponent` living in `cell-resolver.ts`.
 */
const MODULES: { [K in TFieldType]: IAppFieldType<K> } = {
  TEXT: TEXT_APP_FIELD_TYPE,
  EMAIL: EMAIL_APP_FIELD_TYPE,
  PHONE: PHONE_APP_FIELD_TYPE,
  URL: URL_APP_FIELD_TYPE,
  JSON: JSON_APP_FIELD_TYPE,
  BARCODE: BARCODE_APP_FIELD_TYPE,
  NUMBER: NUMBER_APP_FIELD_TYPE,
  RATING: RATING_APP_FIELD_TYPE,
  DURATION: DURATION_APP_FIELD_TYPE,
  BOOLEAN: BOOLEAN_APP_FIELD_TYPE,
  DATE: DATE_APP_FIELD_TYPE,
  DATETIME: DATETIME_APP_FIELD_TYPE,
  TIME: TIME_APP_FIELD_TYPE,
  SELECT: SELECT_APP_FIELD_TYPE,
  RELATION: RELATION_APP_FIELD_TYPE,
  MEMBER: MEMBER_APP_FIELD_TYPE,
  AUTHOR: AUTHOR_APP_FIELD_TYPE,
  FILE: FILE_APP_FIELD_TYPE,
  IMAGE: IMAGE_APP_FIELD_TYPE,
}

/** One slot of every module, keyed by its type: how each map below is built. */
function pickSlot<S extends keyof IAppFieldType<TFieldType>>(
  slot: S,
): { [K in TFieldType]: IAppFieldType<K>[S] } {
  return Object.fromEntries(FIELD_TYPES.map((type) => [type, MODULES[type][slot]])) as {
    [K in TFieldType]: IAppFieldType<K>[S]
  }
}

export const FIELD_INPUTS: Record<TFieldType, TFieldControlChoice<TRecordFieldControl> | null> =
  pickSlot('input')

const MULTI_INPUTS: Record<TFieldType, TRecordFieldControl | null> = pickSlot('multiInput')

export const FIELD_FILTERS: {
  [K in TFieldType]: TFieldControlChoice<IFieldControl<IFilterValueByType[K]>> | null
} = pickSlot('filter')

const MULTI_FILTERS: Record<TFieldType, IFieldControl<TFilterValue> | null> =
  pickSlot('multiFilter')

export const FIELD_CELLS: Record<TFieldType, Component> = pickSlot('cell')

export const FILTER_SUMMARIES: Record<TFieldType, TFilterSummary> = pickSlot('summary')

const MULTI_SUMMARIES: Record<TFieldType, TFilterSummary | null> = pickSlot('multiSummary')

export const AGGREGATE_FORMATS: Record<TFieldType, TAggregateFormat | null> =
  pickSlot('formatAggregate')

export const FIELD_TYPE_ICONS: Record<TFieldType, string> = pickSlot('icon')

const FIELD_CELL_ALIGN: Record<TFieldType, TCellAlign> = pickSlot('align')

export const FIELD_CONFIG_SUMMARIES: Record<TFieldType, TFieldConfigSummary> =
  pickSlot('configSummary')

export const FIELD_CONFIG_EDITORS: Record<TFieldType, Component | null> = pickSlot('configEditor')

export const FIELD_CONFIG_CONTROLS: Record<TFieldType, IFieldConfigControl[]> =
  pickSlot('configControls')

function toFieldControl<TControl>(choice: TFieldControlChoice<TControl>, field: IField): TControl {
  return typeof choice === 'function' ? (choice as (field: IField) => TControl)(field) : choice
}

/** Asked only of a field the caller writes (`editableFields`): a computed type has no input. */
export function inputFor(field: IField): TRecordFieldControl {
  const multiInput = isMultiValue(field) ? MULTI_INPUTS[field.type] : null
  if (multiInput) return multiInput

  const choice = FIELD_INPUTS[field.type]
  if (!choice) throw new Error(`${field.type} fields are not edited`)

  return toFieldControl(choice, field)
}

/** Asked only of a filterable field (`toFilterableColumns`): a type with no filter has no control. */
export function filterFor(field: IField): IFieldControl<TFilterValue> {
  const multiFilter = isMultiValue(field) ? MULTI_FILTERS[field.type] : null
  if (multiFilter) return multiFilter

  const choice = FIELD_FILTERS[field.type]
  if (!choice) throw new Error(`${field.type} fields are not filtered`)

  return toFieldControl<IFieldControl<TFilterValue>>(choice, field)
}

export function alignFor(field: IField): TCellAlign {
  return FIELD_CELL_ALIGN[field.type]
}

export function summaryFor(field: IField): TFilterSummary {
  return (isMultiValue(field) ? MULTI_SUMMARIES[field.type] : null) ?? FILTER_SUMMARIES[field.type]
}
