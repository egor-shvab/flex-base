import type { Component } from 'vue'
import { isMultiValue } from '#shared/field-types/cardinality'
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

export const FIELD_INPUTS: Record<TFieldType, TFieldControlChoice<TRecordFieldControl>> = {
  TEXT: MODULES.TEXT.input,
  EMAIL: MODULES.EMAIL.input,
  PHONE: MODULES.PHONE.input,
  URL: MODULES.URL.input,
  JSON: MODULES.JSON.input,
  BARCODE: MODULES.BARCODE.input,
  NUMBER: MODULES.NUMBER.input,
  RATING: MODULES.RATING.input,
  DURATION: MODULES.DURATION.input,
  BOOLEAN: MODULES.BOOLEAN.input,
  DATE: MODULES.DATE.input,
  DATETIME: MODULES.DATETIME.input,
  TIME: MODULES.TIME.input,
  SELECT: MODULES.SELECT.input,
  RELATION: MODULES.RELATION.input,
  MEMBER: MODULES.MEMBER.input,
  AUTHOR: MODULES.AUTHOR.input,
  FILE: MODULES.FILE.input,
  IMAGE: MODULES.IMAGE.input,
}

const MULTI_INPUTS: Record<TFieldType, TRecordFieldControl | null> = {
  TEXT: MODULES.TEXT.multiInput,
  EMAIL: MODULES.EMAIL.multiInput,
  PHONE: MODULES.PHONE.multiInput,
  URL: MODULES.URL.multiInput,
  JSON: MODULES.JSON.multiInput,
  BARCODE: MODULES.BARCODE.multiInput,
  NUMBER: MODULES.NUMBER.multiInput,
  RATING: MODULES.RATING.multiInput,
  DURATION: MODULES.DURATION.multiInput,
  BOOLEAN: MODULES.BOOLEAN.multiInput,
  DATE: MODULES.DATE.multiInput,
  DATETIME: MODULES.DATETIME.multiInput,
  TIME: MODULES.TIME.multiInput,
  SELECT: MODULES.SELECT.multiInput,
  RELATION: MODULES.RELATION.multiInput,
  MEMBER: MODULES.MEMBER.multiInput,
  AUTHOR: MODULES.AUTHOR.multiInput,
  FILE: MODULES.FILE.multiInput,
  IMAGE: MODULES.IMAGE.multiInput,
}

export const FIELD_FILTERS: {
  [K in TFieldType]: TFieldControlChoice<IFieldControl<IFilterValueByType[K]>> | null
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

const MULTI_FILTERS: Record<TFieldType, IFieldControl<TFilterValue> | null> = {
  TEXT: MODULES.TEXT.multiFilter,
  EMAIL: MODULES.EMAIL.multiFilter,
  PHONE: MODULES.PHONE.multiFilter,
  URL: MODULES.URL.multiFilter,
  JSON: MODULES.JSON.multiFilter,
  BARCODE: MODULES.BARCODE.multiFilter,
  NUMBER: MODULES.NUMBER.multiFilter,
  RATING: MODULES.RATING.multiFilter,
  DURATION: MODULES.DURATION.multiFilter,
  BOOLEAN: MODULES.BOOLEAN.multiFilter,
  DATE: MODULES.DATE.multiFilter,
  DATETIME: MODULES.DATETIME.multiFilter,
  TIME: MODULES.TIME.multiFilter,
  SELECT: MODULES.SELECT.multiFilter,
  RELATION: MODULES.RELATION.multiFilter,
  MEMBER: MODULES.MEMBER.multiFilter,
  AUTHOR: MODULES.AUTHOR.multiFilter,
  FILE: MODULES.FILE.multiFilter,
  IMAGE: MODULES.IMAGE.multiFilter,
}

export const FIELD_CELLS: Record<TFieldType, Component> = {
  TEXT: MODULES.TEXT.cell,
  EMAIL: MODULES.EMAIL.cell,
  PHONE: MODULES.PHONE.cell,
  URL: MODULES.URL.cell,
  JSON: MODULES.JSON.cell,
  BARCODE: MODULES.BARCODE.cell,
  NUMBER: MODULES.NUMBER.cell,
  RATING: MODULES.RATING.cell,
  DURATION: MODULES.DURATION.cell,
  BOOLEAN: MODULES.BOOLEAN.cell,
  DATE: MODULES.DATE.cell,
  DATETIME: MODULES.DATETIME.cell,
  TIME: MODULES.TIME.cell,
  SELECT: MODULES.SELECT.cell,
  RELATION: MODULES.RELATION.cell,
  MEMBER: MODULES.MEMBER.cell,
  AUTHOR: MODULES.AUTHOR.cell,
  FILE: MODULES.FILE.cell,
  IMAGE: MODULES.IMAGE.cell,
}

export const FILTER_SUMMARIES: Record<TFieldType, TFilterSummary> = {
  TEXT: MODULES.TEXT.summary,
  EMAIL: MODULES.EMAIL.summary,
  PHONE: MODULES.PHONE.summary,
  URL: MODULES.URL.summary,
  JSON: MODULES.JSON.summary,
  BARCODE: MODULES.BARCODE.summary,
  NUMBER: MODULES.NUMBER.summary,
  RATING: MODULES.RATING.summary,
  DURATION: MODULES.DURATION.summary,
  BOOLEAN: MODULES.BOOLEAN.summary,
  DATE: MODULES.DATE.summary,
  DATETIME: MODULES.DATETIME.summary,
  TIME: MODULES.TIME.summary,
  SELECT: MODULES.SELECT.summary,
  RELATION: MODULES.RELATION.summary,
  MEMBER: MODULES.MEMBER.summary,
  AUTHOR: MODULES.AUTHOR.summary,
  FILE: MODULES.FILE.summary,
  IMAGE: MODULES.IMAGE.summary,
}

const MULTI_SUMMARIES: Record<TFieldType, TFilterSummary | null> = {
  TEXT: MODULES.TEXT.multiSummary,
  EMAIL: MODULES.EMAIL.multiSummary,
  PHONE: MODULES.PHONE.multiSummary,
  URL: MODULES.URL.multiSummary,
  JSON: MODULES.JSON.multiSummary,
  BARCODE: MODULES.BARCODE.multiSummary,
  NUMBER: MODULES.NUMBER.multiSummary,
  RATING: MODULES.RATING.multiSummary,
  DURATION: MODULES.DURATION.multiSummary,
  BOOLEAN: MODULES.BOOLEAN.multiSummary,
  DATE: MODULES.DATE.multiSummary,
  DATETIME: MODULES.DATETIME.multiSummary,
  TIME: MODULES.TIME.multiSummary,
  SELECT: MODULES.SELECT.multiSummary,
  RELATION: MODULES.RELATION.multiSummary,
  MEMBER: MODULES.MEMBER.multiSummary,
  AUTHOR: MODULES.AUTHOR.multiSummary,
  FILE: MODULES.FILE.multiSummary,
  IMAGE: MODULES.IMAGE.multiSummary,
}

export const FIELD_TYPE_ICONS: Record<TFieldType, string> = {
  TEXT: MODULES.TEXT.icon,
  EMAIL: MODULES.EMAIL.icon,
  PHONE: MODULES.PHONE.icon,
  URL: MODULES.URL.icon,
  JSON: MODULES.JSON.icon,
  BARCODE: MODULES.BARCODE.icon,
  NUMBER: MODULES.NUMBER.icon,
  RATING: MODULES.RATING.icon,
  DURATION: MODULES.DURATION.icon,
  BOOLEAN: MODULES.BOOLEAN.icon,
  DATE: MODULES.DATE.icon,
  DATETIME: MODULES.DATETIME.icon,
  TIME: MODULES.TIME.icon,
  SELECT: MODULES.SELECT.icon,
  RELATION: MODULES.RELATION.icon,
  MEMBER: MODULES.MEMBER.icon,
  AUTHOR: MODULES.AUTHOR.icon,
  FILE: MODULES.FILE.icon,
  IMAGE: MODULES.IMAGE.icon,
}

const FIELD_CELL_ALIGN: Record<TFieldType, TCellAlign> = {
  TEXT: MODULES.TEXT.align,
  EMAIL: MODULES.EMAIL.align,
  PHONE: MODULES.PHONE.align,
  URL: MODULES.URL.align,
  JSON: MODULES.JSON.align,
  BARCODE: MODULES.BARCODE.align,
  NUMBER: MODULES.NUMBER.align,
  RATING: MODULES.RATING.align,
  DURATION: MODULES.DURATION.align,
  BOOLEAN: MODULES.BOOLEAN.align,
  DATE: MODULES.DATE.align,
  DATETIME: MODULES.DATETIME.align,
  TIME: MODULES.TIME.align,
  SELECT: MODULES.SELECT.align,
  RELATION: MODULES.RELATION.align,
  MEMBER: MODULES.MEMBER.align,
  AUTHOR: MODULES.AUTHOR.align,
  FILE: MODULES.FILE.align,
  IMAGE: MODULES.IMAGE.align,
}

export const FIELD_CONFIG_SUMMARIES: Record<TFieldType, TFieldConfigSummary> = {
  TEXT: MODULES.TEXT.configSummary,
  EMAIL: MODULES.EMAIL.configSummary,
  PHONE: MODULES.PHONE.configSummary,
  URL: MODULES.URL.configSummary,
  JSON: MODULES.JSON.configSummary,
  BARCODE: MODULES.BARCODE.configSummary,
  NUMBER: MODULES.NUMBER.configSummary,
  RATING: MODULES.RATING.configSummary,
  DURATION: MODULES.DURATION.configSummary,
  BOOLEAN: MODULES.BOOLEAN.configSummary,
  DATE: MODULES.DATE.configSummary,
  DATETIME: MODULES.DATETIME.configSummary,
  TIME: MODULES.TIME.configSummary,
  SELECT: MODULES.SELECT.configSummary,
  RELATION: MODULES.RELATION.configSummary,
  MEMBER: MODULES.MEMBER.configSummary,
  AUTHOR: MODULES.AUTHOR.configSummary,
  FILE: MODULES.FILE.configSummary,
  IMAGE: MODULES.IMAGE.configSummary,
}

export const FIELD_CONFIG_EDITORS: Record<TFieldType, Component | null> = {
  TEXT: MODULES.TEXT.configEditor,
  EMAIL: MODULES.EMAIL.configEditor,
  PHONE: MODULES.PHONE.configEditor,
  URL: MODULES.URL.configEditor,
  JSON: MODULES.JSON.configEditor,
  BARCODE: MODULES.BARCODE.configEditor,
  NUMBER: MODULES.NUMBER.configEditor,
  RATING: MODULES.RATING.configEditor,
  DURATION: MODULES.DURATION.configEditor,
  BOOLEAN: MODULES.BOOLEAN.configEditor,
  DATE: MODULES.DATE.configEditor,
  DATETIME: MODULES.DATETIME.configEditor,
  TIME: MODULES.TIME.configEditor,
  SELECT: MODULES.SELECT.configEditor,
  RELATION: MODULES.RELATION.configEditor,
  MEMBER: MODULES.MEMBER.configEditor,
  AUTHOR: MODULES.AUTHOR.configEditor,
  FILE: MODULES.FILE.configEditor,
  IMAGE: MODULES.IMAGE.configEditor,
}

export const FIELD_CONFIG_CONTROLS: Record<TFieldType, IFieldConfigControl[]> = {
  TEXT: MODULES.TEXT.configControls,
  EMAIL: MODULES.EMAIL.configControls,
  PHONE: MODULES.PHONE.configControls,
  URL: MODULES.URL.configControls,
  JSON: MODULES.JSON.configControls,
  BARCODE: MODULES.BARCODE.configControls,
  NUMBER: MODULES.NUMBER.configControls,
  RATING: MODULES.RATING.configControls,
  DURATION: MODULES.DURATION.configControls,
  BOOLEAN: MODULES.BOOLEAN.configControls,
  DATE: MODULES.DATE.configControls,
  DATETIME: MODULES.DATETIME.configControls,
  TIME: MODULES.TIME.configControls,
  SELECT: MODULES.SELECT.configControls,
  RELATION: MODULES.RELATION.configControls,
  MEMBER: MODULES.MEMBER.configControls,
  AUTHOR: MODULES.AUTHOR.configControls,
  FILE: MODULES.FILE.configControls,
  IMAGE: MODULES.IMAGE.configControls,
}

function toFieldControl<TControl>(choice: TFieldControlChoice<TControl>, field: IField): TControl {
  return typeof choice === 'function' ? (choice as (field: IField) => TControl)(field) : choice
}

export function inputFor(field: IField): TRecordFieldControl {
  return (
    (isMultiValue(field) ? MULTI_INPUTS[field.type] : null) ??
    toFieldControl(FIELD_INPUTS[field.type], field)
  )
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
