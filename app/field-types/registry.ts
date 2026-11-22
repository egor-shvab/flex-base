import type { Component } from 'vue'
import { isMultiValue } from '#shared/field-types/cardinality'
import type { IField, TFieldType } from '#shared/types/field'
import type { IFilterValueByType, TFilterValue } from '#shared/types/filter'
import { BOOLEAN_APP_FIELD_TYPE } from '~/field-types/boolean'
import { DATE_APP_FIELD_TYPE } from '~/field-types/date'
import { EMAIL_APP_FIELD_TYPE } from '~/field-types/email'
import { NUMBER_APP_FIELD_TYPE } from '~/field-types/number'
import { PHONE_APP_FIELD_TYPE } from '~/field-types/phone'
import { RELATION_APP_FIELD_TYPE } from '~/field-types/relation'
import { SELECT_APP_FIELD_TYPE } from '~/field-types/select'
import { TEXT_APP_FIELD_TYPE } from '~/field-types/text'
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
  NUMBER: NUMBER_APP_FIELD_TYPE,
  BOOLEAN: BOOLEAN_APP_FIELD_TYPE,
  DATE: DATE_APP_FIELD_TYPE,
  SELECT: SELECT_APP_FIELD_TYPE,
  RELATION: RELATION_APP_FIELD_TYPE,
}

export const FIELD_INPUTS: Record<TFieldType, TFieldControlChoice<TRecordFieldControl>> = {
  TEXT: MODULES.TEXT.input,
  EMAIL: MODULES.EMAIL.input,
  PHONE: MODULES.PHONE.input,
  URL: MODULES.URL.input,
  NUMBER: MODULES.NUMBER.input,
  BOOLEAN: MODULES.BOOLEAN.input,
  DATE: MODULES.DATE.input,
  SELECT: MODULES.SELECT.input,
  RELATION: MODULES.RELATION.input,
}

const MULTI_INPUTS: Record<TFieldType, TRecordFieldControl | null> = {
  TEXT: MODULES.TEXT.multiInput,
  EMAIL: MODULES.EMAIL.multiInput,
  PHONE: MODULES.PHONE.multiInput,
  URL: MODULES.URL.multiInput,
  NUMBER: MODULES.NUMBER.multiInput,
  BOOLEAN: MODULES.BOOLEAN.multiInput,
  DATE: MODULES.DATE.multiInput,
  SELECT: MODULES.SELECT.multiInput,
  RELATION: MODULES.RELATION.multiInput,
}

export const FIELD_FILTERS: {
  [K in TFieldType]: TFieldControlChoice<IFieldControl<IFilterValueByType[K]>>
} = {
  TEXT: MODULES.TEXT.filter,
  EMAIL: MODULES.EMAIL.filter,
  PHONE: MODULES.PHONE.filter,
  URL: MODULES.URL.filter,
  NUMBER: MODULES.NUMBER.filter,
  BOOLEAN: MODULES.BOOLEAN.filter,
  DATE: MODULES.DATE.filter,
  SELECT: MODULES.SELECT.filter,
  RELATION: MODULES.RELATION.filter,
}

const MULTI_FILTERS: Record<TFieldType, IFieldControl<TFilterValue> | null> = {
  TEXT: MODULES.TEXT.multiFilter,
  EMAIL: MODULES.EMAIL.multiFilter,
  PHONE: MODULES.PHONE.multiFilter,
  URL: MODULES.URL.multiFilter,
  NUMBER: MODULES.NUMBER.multiFilter,
  BOOLEAN: MODULES.BOOLEAN.multiFilter,
  DATE: MODULES.DATE.multiFilter,
  SELECT: MODULES.SELECT.multiFilter,
  RELATION: MODULES.RELATION.multiFilter,
}

export const FIELD_CELLS: Record<TFieldType, Component> = {
  TEXT: MODULES.TEXT.cell,
  EMAIL: MODULES.EMAIL.cell,
  PHONE: MODULES.PHONE.cell,
  URL: MODULES.URL.cell,
  NUMBER: MODULES.NUMBER.cell,
  BOOLEAN: MODULES.BOOLEAN.cell,
  DATE: MODULES.DATE.cell,
  SELECT: MODULES.SELECT.cell,
  RELATION: MODULES.RELATION.cell,
}

export const FILTER_SUMMARIES: Record<TFieldType, TFilterSummary> = {
  TEXT: MODULES.TEXT.summary,
  EMAIL: MODULES.EMAIL.summary,
  PHONE: MODULES.PHONE.summary,
  URL: MODULES.URL.summary,
  NUMBER: MODULES.NUMBER.summary,
  BOOLEAN: MODULES.BOOLEAN.summary,
  DATE: MODULES.DATE.summary,
  SELECT: MODULES.SELECT.summary,
  RELATION: MODULES.RELATION.summary,
}

const MULTI_SUMMARIES: Record<TFieldType, TFilterSummary | null> = {
  TEXT: MODULES.TEXT.multiSummary,
  EMAIL: MODULES.EMAIL.multiSummary,
  PHONE: MODULES.PHONE.multiSummary,
  URL: MODULES.URL.multiSummary,
  NUMBER: MODULES.NUMBER.multiSummary,
  BOOLEAN: MODULES.BOOLEAN.multiSummary,
  DATE: MODULES.DATE.multiSummary,
  SELECT: MODULES.SELECT.multiSummary,
  RELATION: MODULES.RELATION.multiSummary,
}

export const FIELD_TYPE_ICONS: Record<TFieldType, string> = {
  TEXT: MODULES.TEXT.icon,
  EMAIL: MODULES.EMAIL.icon,
  PHONE: MODULES.PHONE.icon,
  URL: MODULES.URL.icon,
  NUMBER: MODULES.NUMBER.icon,
  BOOLEAN: MODULES.BOOLEAN.icon,
  DATE: MODULES.DATE.icon,
  SELECT: MODULES.SELECT.icon,
  RELATION: MODULES.RELATION.icon,
}

const FIELD_CELL_ALIGN: Record<TFieldType, TCellAlign> = {
  TEXT: MODULES.TEXT.align,
  EMAIL: MODULES.EMAIL.align,
  PHONE: MODULES.PHONE.align,
  URL: MODULES.URL.align,
  NUMBER: MODULES.NUMBER.align,
  BOOLEAN: MODULES.BOOLEAN.align,
  DATE: MODULES.DATE.align,
  SELECT: MODULES.SELECT.align,
  RELATION: MODULES.RELATION.align,
}

export const FIELD_CONFIG_SUMMARIES: Record<TFieldType, TFieldConfigSummary> = {
  TEXT: MODULES.TEXT.configSummary,
  EMAIL: MODULES.EMAIL.configSummary,
  PHONE: MODULES.PHONE.configSummary,
  URL: MODULES.URL.configSummary,
  NUMBER: MODULES.NUMBER.configSummary,
  BOOLEAN: MODULES.BOOLEAN.configSummary,
  DATE: MODULES.DATE.configSummary,
  SELECT: MODULES.SELECT.configSummary,
  RELATION: MODULES.RELATION.configSummary,
}

export const FIELD_CONFIG_EDITORS: Record<TFieldType, Component | null> = {
  TEXT: MODULES.TEXT.configEditor,
  EMAIL: MODULES.EMAIL.configEditor,
  PHONE: MODULES.PHONE.configEditor,
  URL: MODULES.URL.configEditor,
  NUMBER: MODULES.NUMBER.configEditor,
  BOOLEAN: MODULES.BOOLEAN.configEditor,
  DATE: MODULES.DATE.configEditor,
  SELECT: MODULES.SELECT.configEditor,
  RELATION: MODULES.RELATION.configEditor,
}

export const FIELD_CONFIG_CONTROLS: Record<TFieldType, IFieldConfigControl[]> = {
  TEXT: MODULES.TEXT.configControls,
  EMAIL: MODULES.EMAIL.configControls,
  PHONE: MODULES.PHONE.configControls,
  URL: MODULES.URL.configControls,
  NUMBER: MODULES.NUMBER.configControls,
  BOOLEAN: MODULES.BOOLEAN.configControls,
  DATE: MODULES.DATE.configControls,
  SELECT: MODULES.SELECT.configControls,
  RELATION: MODULES.RELATION.configControls,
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

export function filterFor(field: IField): IFieldControl<TFilterValue> {
  return (
    (isMultiValue(field) ? MULTI_FILTERS[field.type] : null) ??
    toFieldControl<IFieldControl<TFilterValue>>(FIELD_FILTERS[field.type], field)
  )
}

export function alignFor(field: IField): TCellAlign {
  return FIELD_CELL_ALIGN[field.type]
}

export function summaryFor(field: IField): TFilterSummary {
  return (isMultiValue(field) ? MULTI_SUMMARIES[field.type] : null) ?? FILTER_SUMMARIES[field.type]
}
