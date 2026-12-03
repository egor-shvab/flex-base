import { createError, getValidatedQuery, type H3Event } from 'h3'
import { canGroupRecords } from '#shared/field-types/table-view'
import type { IField } from '#shared/types/field'
import type { IRecordQuery } from '#shared/types/record'
import { parseRecordQueryState } from '#shared/utils/record-query'
import type { IDayWindow } from '#shared/utils/calendar-day'
import { toCalendarColumns } from '#shared/utils/table-view'
import {
  buildRecordQuerySchema,
  recordBoardColumnQuerySchema,
  recordBoardQuerySchema,
  recordCalendarQuerySchema,
} from '#shared/validation/record'

/** The view a records request names — filters, search, sort, page — or a 400 with zod's details. */
export async function parseRecordQuery(event: H3Event, fields: IField[]): Promise<IRecordQuery> {
  const params = await getValidatedQuery(event, buildRecordQuerySchema(fields).parse)

  return { ...parseRecordQueryState(fields, params), pageSize: params.pageSize }
}

interface IBoardQuery {
  query: IRecordQuery
  groupField: IField
}

/**
 * A field the caller's role hides is refused like one that does not exist, so the answer reveals
 * nothing; so is one that cannot group records.
 */
function requireGroupField(fields: IField[], key: string): IField {
  const groupField = fields.find((field) => field.key === key)

  if (!groupField || !canGroupRecords(groupField)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'The board cannot group records by that field',
    })
  }

  return groupField
}

/** A board's view — the records query's filters, search and sort — and the field it groups by. */
export async function parseBoardQuery(event: H3Event, fields: IField[]): Promise<IBoardQuery> {
  const query = await parseRecordQuery(event, fields)
  const { groupField } = await getValidatedQuery(event, recordBoardQuerySchema.parse)

  return { query, groupField: requireGroupField(fields, groupField) }
}

/** As `parseBoardQuery`, plus the one column asked for and how many of its cards are shown. */
export async function parseBoardColumnQuery(
  event: H3Event,
  fields: IField[],
): Promise<IBoardQuery & { column: { value: string | null; offset: number } }> {
  const query = await parseRecordQuery(event, fields)
  const params = await getValidatedQuery(event, recordBoardColumnQuerySchema.parse)

  return {
    query,
    groupField: requireGroupField(fields, params.groupField),
    column: { value: params.groupValue ?? null, offset: params.offset },
  }
}

interface ICalendarView {
  query: IRecordQuery
  dateField: IField
  window: IDayWindow
}

/** A calendar's view — the records query's filters and search — the field it dates by, and its days. */
export async function parseCalendarQuery(event: H3Event, fields: IField[]): Promise<ICalendarView> {
  const query = await parseRecordQuery(event, fields)
  const params = await getValidatedQuery(event, recordCalendarQuerySchema.parse)
  // Refused alike whether hidden by the role, missing, or unable to name a day
  const dateField = toCalendarColumns(fields).find((field) => field.key === params.calendarField)

  if (!dateField) {
    throw createError({
      statusCode: 400,
      statusMessage: 'The calendar cannot date records by that field',
    })
  }

  return { query, dateField, window: { from: params.calendarFrom, to: params.calendarTo } }
}
