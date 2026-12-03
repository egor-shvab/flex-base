import { z } from 'zod'
import { isMultiValue } from '#shared/field-types/cardinality'
import { VALUE_SCHEMA_BY_TYPE } from '#shared/field-types/registry'
import { isComputedField } from '#shared/field-types/computed'
import { TEXT_MAX_LENGTH } from '#shared/field-types/text'
import {
  DEFAULT_SORT_DIRECTION,
  DEFAULT_SORT_KEY,
  FILTER_VALUES_MAX,
  SEARCH_MIN_LENGTH,
} from '#shared/constants/filter'
import { FIELD_CHOICE_MAX_LENGTH, FIELD_KEY_PATTERN } from '#shared/constants/field'
import {
  MULTI_VALUE_MAX_ITEMS,
  RECORD_PAGE_SIZE,
  RECORD_PAGE_SIZE_MAX,
} from '#shared/constants/record'
import { CALENDAR_WINDOW_DAYS_MAX } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import type {
  IRecordQueryParams,
  TRecordData,
  TRecordSingleValue,
  TRecordValue,
} from '#shared/types/record'
import { toDaySpan } from '#shared/utils/calendar-day'
import { buildFilterParamClaims, filterShapeFor, buildQueryColumns } from '#shared/utils/filter'
import { calendarFieldKeySchema } from '#shared/validation/view-settings'

export function blankValueFor(field: IField): TRecordValue {
  return isMultiValue(field) ? [] : VALUE_SCHEMA_BY_TYPE[field.type].blank(field)
}

function buildMultiValueSchema(
  field: IField,
  listBase: (field: IField) => z.ZodType<string>,
): z.ZodType<string[]> {
  let list = z
    .array(listBase(field))
    .max(MULTI_VALUE_MAX_ITEMS, `Choose at most ${MULTI_VALUE_MAX_ITEMS} values`)
    .refine((values) => new Set(values).size === values.length, {
      error: `${field.name} cannot repeat a value`,
    })

  if (field.required) {
    list = list.refine((values) => values.length > 0, { error: `${field.name} is required` })
  }

  return z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? [] : value),
    list,
  )
}

function buildValueSchema(field: IField): z.ZodType<TRecordValue> {
  const rules = VALUE_SCHEMA_BY_TYPE[field.type]

  if (isMultiValue(field) && rules.listBase) return buildMultiValueSchema(field, rules.listBase)

  const nullable = rules.base(field).nullable()
  const blank = rules.blank(field)

  const shouldEnforceRequired = field.required && blank === null

  return z.preprocess(
    (value) => (value === '' || value === undefined ? blank : value),
    shouldEnforceRequired
      ? nullable.refine((value) => value !== null, { error: `${field.name} is required` })
      : nullable,
  )
}

/** A computed field is left out: its value is the record's own, and any sent for it is dropped. */
function buildRecordShape(fields: IField[]): Record<string, z.ZodType<TRecordValue>> {
  return Object.fromEntries(
    fields
      .filter((field) => !isComputedField(field))
      .map((field) => [field.key, buildValueSchema(field)]),
  )
}

/** A new record: a field left out is blank, and a required one is refused. */
export function buildRecordSchema(fields: IField[]): z.ZodType<TRecordData> {
  return z.object(buildRecordShape(fields))
}

/**
 * An update: a field left out keeps its stored value (the write merges), and one sent is checked
 * as on create — a required field sent blank is still refused.
 */
export function buildRecordPatchSchema(fields: IField[]): z.ZodType<TRecordData> {
  return z.object(buildRecordShape(fields)).partial() as z.ZodType<TRecordData>
}

export function buildFilterValueSchema(field: IField): z.ZodType<TRecordSingleValue> {
  const rules = VALUE_SCHEMA_BY_TYPE[field.type]

  return z.preprocess(
    (value) => (typeof value === 'string' ? rules.fromQuery(value) : value),
    rules.base(field),
  )
}

const baseQueryParamsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(RECORD_PAGE_SIZE_MAX).default(RECORD_PAGE_SIZE),
  sort: z.string().optional(),
  dir: z.enum(['asc', 'desc']).default(DEFAULT_SORT_DIRECTION),
  // A blank param is absent, not a zero-length term: without the preprocess `?search=` reaches
  // `min()` and 400s a link that means "not searching"
  search: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(SEARCH_MIN_LENGTH).max(TEXT_MAX_LENGTH).optional(),
  ),
})

export function buildRecordQuerySchema(fields: IField[]): z.ZodType<IRecordQueryParams> {
  const columns = buildQueryColumns(fields)
  const fieldByKey = new Map(columns.map((field) => [field.key, field]))
  const claims = buildFilterParamClaims(columns)

  return baseQueryParamsSchema.loose().superRefine((params, ctx) => {
    if (params.sort !== undefined && params.sort !== DEFAULT_SORT_KEY) {
      if (!fieldByKey.has(params.sort)) {
        ctx.addIssue({ code: 'custom', path: ['sort'], message: 'Unknown sort field' })
      }
    }

    for (const { field, name } of claims) {
      const raw = params[name]
      if (raw === undefined) continue

      const schema = buildFilterValueSchema(field)

      if (filterShapeFor(field) === 'list') {
        const entries = Array.isArray(raw) ? raw : [raw]

        if (entries.length > FILTER_VALUES_MAX) {
          ctx.addIssue({ code: 'custom', path: [name], message: 'Too many filter values' })
          continue
        }

        for (const entry of entries) {
          if (typeof entry !== 'string' || (entry !== '' && !schema.safeParse(entry).success)) {
            ctx.addIssue({ code: 'custom', path: [name], message: 'Invalid filter value' })
            break
          }
        }

        continue
      }

      if (typeof raw !== 'string') {
        ctx.addIssue({ code: 'custom', path: [name], message: 'Filter takes a single value' })
        continue
      }

      if (raw !== '' && !schema.safeParse(raw).success) {
        ctx.addIssue({ code: 'custom', path: [name], message: 'Invalid filter value' })
      }
    }
  })
}

/**
 * The board's own params, beside a records query's. Which field they name, and whether it may
 * group records, is judged against the caller's fields where the query is parsed.
 */
export const recordBoardQuerySchema = z.object({
  groupField: z.string().regex(FIELD_KEY_PATTERN, 'Unknown group field'),
})

/**
 * A calendar's own params: the field it dates records by — judged where the query is parsed — and
 * the days it shows, at most `CALENDAR_WINDOW_DAYS_MAX` of them.
 */
export const recordCalendarQuerySchema = z
  .object({
    calendarField: calendarFieldKeySchema,
    calendarFrom: z.iso.date(),
    calendarTo: z.iso.date(),
  })
  .refine(
    ({ calendarFrom: from, calendarTo: to }) =>
      from <= to && toDaySpan({ from, to }) <= CALENDAR_WINDOW_DAYS_MAX,
    { path: ['calendarTo'], error: `A calendar shows at most ${CALENDAR_WINDOW_DAYS_MAX} days` },
  )

/** An absent `groupValue` is the «No {field}» column: no choice is empty. */
export const recordBoardColumnQuerySchema = recordBoardQuerySchema.extend({
  groupValue: z.string().max(FIELD_CHOICE_MAX_LENGTH).optional(),
  offset: z.coerce.number().int().min(0),
})
