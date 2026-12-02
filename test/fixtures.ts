import type { TBadgeColor } from '#shared/types/color'
import type { IField, IFieldOptions, TFieldType } from '#shared/types/field'
import type { IRecord, IRecordWithAuthors } from '#shared/types/record'
import { buildQueryColumns } from '#shared/utils/filter'

export function field(overrides: Partial<IField> & Pick<IField, 'key' | 'type'>): IField {
  return {
    id: `fld_${overrides.key}`,
    name: overrides.key,
    required: false,
    options: null,
    order: 0,
    indexed: false,
    aggregate: null,
    ...overrides,
  }
}

export function textField(key = 'company', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'TEXT', ...overrides })
}

export function emailField(key = 'email', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'EMAIL', ...overrides })
}

export function phoneField(key = 'phone', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'PHONE', ...overrides })
}

export function urlField(key = 'website', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'URL', ...overrides })
}

export function jsonField(key = 'payload', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'JSON', ...overrides })
}

export function barcodeField(key = 'asset_tag', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'BARCODE', ...overrides })
}

export function numberField(key = 'contract_value', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'NUMBER', ...overrides })
}

export function ratingField(key = 'score', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'RATING', ...overrides })
}

export function durationField(key = 'time_spent', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'DURATION', ...overrides })
}

export function booleanField(key = 'active', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'BOOLEAN', ...overrides })
}

export function dateField(key = 'signed_on', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'DATE', ...overrides })
}

export function dateTimeField(key = 'meeting_at', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'DATETIME', ...overrides })
}

export function timeField(key = 'opens_at', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'TIME', ...overrides })
}

export function selectField(
  choices: (string | { value: string; color: TBadgeColor })[] = ['Won', 'Lost'],
  overrides: Partial<IField> = {},
): IField {
  return field({
    key: 'stage',
    type: 'SELECT',
    ...overrides,
    options: {
      choices: choices.map((choice) =>
        typeof choice === 'string' ? { value: choice, color: 'gray' } : choice,
      ),
      ...overrides.options,
    },
  })
}

export function relationField(
  options: IFieldOptions = {},
  overrides: Partial<IField> = {},
): IField {
  return field({
    key: 'owner',
    type: 'RELATION',
    ...overrides,
    options: { targetTableId: 'tbl_people', labelFieldKey: 'full_name', ...options },
  })
}

export function memberField(key = 'lead', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'MEMBER', ...overrides })
}

export function authorField(key = 'added_by', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'AUTHOR', ...overrides })
}

export function fileField(key = 'attachments', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'FILE', ...overrides })
}

export function imageField(key = 'photo', overrides: Partial<IField> = {}): IField {
  return field({ key, type: 'IMAGE', ...overrides })
}

export function asMultiple(source: IField): IField {
  return { ...source, options: { ...source.options, multiple: true } }
}

/**
 * Derived, never hand-written: built by hand, the timestamps silently get `type: 'TEXT'` where the
 * app builds them `'DATE'`.
 */
export const [recordNumberColumn, createdAtColumn, updatedAtColumn] = buildQueryColumns([]) as [
  IField,
  IField,
  IField,
]

export const ALL_TYPE_FIELDS: Record<TFieldType, IField> = {
  TEXT: textField(),
  EMAIL: emailField(),
  PHONE: phoneField(),
  URL: urlField(),
  JSON: jsonField(),
  BARCODE: barcodeField(),
  NUMBER: numberField(),
  RATING: ratingField(),
  DURATION: durationField(),
  BOOLEAN: booleanField(),
  DATE: dateField(),
  DATETIME: dateTimeField(),
  TIME: timeField(),
  SELECT: selectField(),
  RELATION: relationField(),
  MEMBER: memberField(),
  AUTHOR: authorField(),
  FILE: fileField(),
  IMAGE: imageField(),
}

export function record(overrides: Partial<IRecord> = {}): IRecord {
  return {
    id: 'rec_1',
    number: 1,
    createdById: 'usr_1',
    updatedById: 'usr_1',
    data: {},
    createdAt: '2026-01-05T09:14:00.000Z',
    updatedAt: '2026-02-11T16:30:00.000Z',
    ...overrides,
  }
}

export function recordWithAuthors(overrides: Partial<IRecordWithAuthors> = {}): IRecordWithAuthors {
  return { ...record(), createdBy: null, updatedBy: null, ...overrides }
}
