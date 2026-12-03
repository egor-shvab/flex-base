import { createError } from 'h3'
import type { Prisma } from '#server/generated/prisma/client'
import { prisma } from '#server/db/prisma'
import { RECORD_COUNT_CAP } from '#shared/constants/record'
import { buildStaleWriteError, toHttpError } from '#server/utils/http-errors'
import { isMissingRow } from '#server/db/prisma-errors'
import {
  type IRecordActor,
  recordColumns,
  recordSelect,
  recordWithAuthorsSelect,
  buildRecordAddressWhere,
  buildRecordScopeWhere,
  toJsonData,
  toRecordWithAuthors,
  toSharedRecord,
  type TRecordRow,
} from '#server/db/records'
import {
  buildRecordMergeUpdate,
  buildRecordOrderBy,
  buildRecordWhere,
  toDayExpr,
  type IRecordOrder,
} from '#server/db/record-sql'
import { buildAggregateQuery, type TAggregateRow } from '#server/db/record-aggregates'
import { buildBoardColumnQuery, buildBoardQuery, type TBoardRow } from '#server/db/record-board'
import { buildCalendarQuery, type TCalendarRow } from '#server/db/record-calendar'
import { FileService } from '#server/services/files'
import { MemberService } from '#server/services/members'
import { RelationService } from '#server/services/relations'
import { BOARD_COLUMN_PAGE, CALENDAR_DAY_PREVIEW } from '#shared/constants/table-view'
import { toBoardColumnValues } from '#shared/field-types/table-view'
import type { IField } from '#shared/types/field'
import type { TRecordFilterValues } from '#shared/types/filter'
import type {
  IRecord,
  IRecordAggregates,
  IRecordBoard,
  IRecordBoardColumn,
  IRecordBoardSlice,
  IRecordCalendar,
  IRecordCalendarDay,
  IRecordDetail,
  IRecordPage,
  IRecordQuery,
  IRecordReferences,
  TRecordData,
} from '#shared/types/record'
import type { ITable } from '#shared/types/table'
import { toWindowMonth, type IDayWindow } from '#shared/utils/calendar-day'
import { isListFilterValue } from '#shared/utils/filter'
import { canDeleteRecord, canUpdateRecord } from '#shared/utils/table-access'

const recordErrors = { notFound: 'Record not found' }

function buildOwnRecordsError(verb: 'edit' | 'delete') {
  return createError({ statusCode: 403, statusMessage: `You can only ${verb} your own records` })
}

/** After a scoped write missed: what the caller can read of the record, if anything. */
function findReadableRecord(
  tableId: string,
  address: string,
  actor: Pick<IRecordActor, 'userId' | 'access'>,
) {
  return prisma.record.findUnique({
    where: buildRecordAddressWhere(
      tableId,
      address,
      buildRecordScopeWhere(actor.access.readScope, actor.userId),
    ),
    select: { createdById: true },
  })
}

/**
 * No `WITH … AS MATERIALIZED`: it builds every matching row before the `LIMIT` can discard any,
 * which measured three orders of magnitude slower for a common term.
 */
function listPageRows(where: Prisma.Sql, order: IRecordOrder, query: IRecordQuery) {
  const { page, pageSize } = query
  const offset = (page - 1) * pageSize

  return prisma.$queryRaw<TRecordRow[]>`
    SELECT ${recordColumns} FROM "Record"
    ${order.join}
    ${where}
    ORDER BY ${order.orderBy}
    LIMIT ${pageSize} OFFSET ${offset}
  `
}

function countMatchingRecords(where: Prisma.Sql) {
  // COUNT(*) is a bigint, which would arrive as a string without the cast
  return prisma.$queryRaw<{ count: number }[]>`
    SELECT COUNT(*)::int AS count
    FROM (SELECT 1 FROM "Record" ${where} LIMIT ${RECORD_COUNT_CAP + 1}) AS capped
  `
}

/** The rows a view matches: what the caller may read, narrowed by its filters and search. */
async function buildQueryWhere(
  tableId: string,
  fields: IField[],
  query: Pick<IRecordQuery, 'filters' | 'search'>,
  actor: IRecordActor,
) {
  const resolvedFilters = await RelationService.resolveFilterTargets(fields, query.filters)
  const reader = { tableId, readScope: actor.access.readScope, userId: actor.userId }
  const where = buildRecordWhere(reader, fields, resolvedFilters, query.search)

  return { where, resolvedFilters }
}

interface IStatedFilters {
  /** As the caller sent them: a user filter names users only where they are current members. */
  filters: TRecordFilterValues
  /** With relation addresses resolved to ids, so a filter chip has its record's label. */
  resolvedFilters: TRecordFilterValues
}

/** What `records` link to, every kind in one batch across all of them — never a query per record. */
async function resolveRecordReferences(
  tableId: string,
  fields: IField[],
  records: IRecord[],
  actor: IRecordActor,
  stated: IStatedFilters = { filters: {}, resolvedFilters: {} },
): Promise<IRecordReferences> {
  const [linkedRecords, referencedUsers, referencedFiles] = await Promise.all([
    RelationService.resolveLinkedRecords(fields, [
      ...records.map((record) => record.data),
      stated.resolvedFilters,
    ]),
    MemberService.resolveReferencedUsers(fields, records, stated.filters, actor.workspaceId),
    FileService.resolveReferencedFiles(tableId, fields, records),
  ])

  return { linkedRecords, referencedUsers, referencedFiles }
}

/** A count read only up to one past the cap, as it reaches the caller. */
function toCappedCount(counted: number) {
  return { count: Math.min(counted, RECORD_COUNT_CAP), isCapped: counted > RECORD_COUNT_CAP }
}

async function listRecords(
  tableId: string,
  fields: IField[],
  query: IRecordQuery,
  actor: IRecordActor,
): Promise<IRecordPage> {
  const { page, pageSize, sort, filters } = query
  const { where, resolvedFilters } = await buildQueryWhere(tableId, fields, query, actor)
  const order = buildRecordOrderBy(fields, sort)

  const [rows, counts] = await prisma.$transaction([
    listPageRows(where, order, query),
    countMatchingRecords(where),
  ])

  const records = rows.map((row) => toSharedRecord(row, fields))
  const total = toCappedCount(counts[0]?.count ?? 0)
  const references = await resolveRecordReferences(tableId, fields, records, actor, {
    filters,
    resolvedFilters,
  })

  return {
    records,
    total: total.count,
    totalCapped: total.isCapped,
    page,
    pageSize,
    ...references,
  }
}

/**
 * The columns a board shows, in its order. A filter on the grouping field leaves only the choices
 * it names — «No {field}» among the excluded, since a filter names choices only.
 */
function buildBoardColumnValues(
  groupField: IField,
  filters: TRecordFilterValues,
): (string | null)[] {
  const values = toBoardColumnValues(groupField)
  const filter = filters[groupField.key]
  if (filter === undefined || !isListFilterValue(filter) || filter.length === 0) return values

  return values.filter((value) => value !== null && filter.includes(value))
}

/**
 * A column per choice of `groupField` — one the caller sees and `canGroupRecords` allows — with
 * each column's exact count and first `BOARD_COLUMN_PAGE` cards, read in one statement.
 */
async function listBoard(
  tableId: string,
  fields: IField[],
  query: Pick<IRecordQuery, 'filters' | 'search' | 'sort'>,
  groupField: IField,
  actor: IRecordActor,
): Promise<IRecordBoard> {
  const { where, resolvedFilters } = await buildQueryWhere(tableId, fields, query, actor)
  const order = buildRecordOrderBy(fields, query.sort)

  const rows = await prisma.$queryRaw<TBoardRow[]>(
    buildBoardQuery(where, order, groupField, BOARD_COLUMN_PAGE),
  )

  const columnByValue = new Map<string | null, IRecordBoardColumn>()
  for (const value of buildBoardColumnValues(groupField, query.filters)) {
    columnByValue.set(value, { value, count: 0, records: [] })
  }
  for (const row of rows) {
    const column = columnByValue.get(row.boardGroup)
    if (!column) continue
    column.count = row.boardCount
    column.records.push(toSharedRecord(row, fields))
  }

  const columns = [...columnByValue.values()]
  const references = await resolveRecordReferences(
    tableId,
    fields,
    columns.flatMap((column) => column.records),
    actor,
    { filters: query.filters, resolvedFilters },
  )

  return { columns, ...references }
}

/** The next `BOARD_COLUMN_PAGE` cards of the column holding `value`, after the `offset` shown. */
async function listBoardColumn(
  tableId: string,
  fields: IField[],
  query: Pick<IRecordQuery, 'filters' | 'search' | 'sort'>,
  groupField: IField,
  column: { value: string | null; offset: number },
  actor: IRecordActor,
): Promise<IRecordBoardSlice> {
  const { where } = await buildQueryWhere(tableId, fields, query, actor)
  const order = buildRecordOrderBy(fields, query.sort)

  const rows = await prisma.$queryRaw<TRecordRow[]>(
    buildBoardColumnQuery(where, order, groupField, column.value, {
      offset: column.offset,
      limit: BOARD_COLUMN_PAGE,
    }),
  )

  const records = rows.map((row) => toSharedRecord(row, fields))
  const references = await resolveRecordReferences(tableId, fields, records, actor)

  return { records, ...references }
}

/**
 * The days of `window` that hold records — one the caller sees and `canDateRecords` allows, or
 * Created / Updated — each with its exact count and first `CALENDAR_DAY_PREVIEW` records, read in
 * one statement with how many records the month leaves out. Within a day records run by the date
 * field's own order, so a time of day comes first — the order the day's full list is asked in.
 */
async function listCalendar(
  tableId: string,
  fields: IField[],
  query: Pick<IRecordQuery, 'filters' | 'search'>,
  dateField: IField,
  window: IDayWindow,
  actor: IRecordActor,
): Promise<IRecordCalendar> {
  const day = toDayExpr(dateField)
  if (!day) throw new Error(`${dateField.key} names no day`)

  const { where, resolvedFilters } = await buildQueryWhere(tableId, fields, query, actor)
  const month = toWindowMonth(window)

  const rows = await prisma.$queryRaw<TCalendarRow[]>(
    buildCalendarQuery({
      where,
      order: buildRecordOrderBy(fields, { key: dateField.key, direction: 'asc' }),
      day,
      window,
      month,
      limit: CALENDAR_DAY_PREVIEW,
      countCap: RECORD_COUNT_CAP + 1,
    }),
  )

  const dayByDate = new Map<string, IRecordCalendarDay>()
  for (const row of rows) {
    if (row.id === null || row.calendarDay === null) continue
    let calendarDay = dayByDate.get(row.calendarDay)
    if (!calendarDay) {
      calendarDay = { date: row.calendarDay, count: row.dayCount ?? 0, records: [] }
      dayByDate.set(row.calendarDay, calendarDay)
    }
    calendarDay.records.push(toSharedRecord(row as TRecordRow, fields))
  }

  const days = [...dayByDate.values()]
  const monthCount = days
    .filter(({ date }) => date >= month.from && date <= month.to)
    .reduce((total, { count }) => total + count, 0)
  const outside = toCappedCount(rows[0]?.outsideCount ?? 0)
  const undated = toCappedCount(rows[0]?.undatedCount ?? 0)
  const references = await resolveRecordReferences(
    tableId,
    fields,
    days.flatMap(({ records }) => records),
    actor,
    { filters: query.filters, resolvedFilters },
  )

  return {
    days,
    monthCount,
    outsideCount: outside.count,
    outsideCapped: outside.isCapped,
    undatedCount: undated.count,
    undatedCapped: undated.isCapped,
    ...references,
  }
}

/**
 * Every footer cell and the exact count in one pass over the matching rows — `O(rows)`, so asked
 * for only while a field shows an aggregate. A field the caller cannot see is not in `fields`.
 */
async function listFieldAggregates(
  tableId: string,
  fields: IField[],
  query: Pick<IRecordQuery, 'filters' | 'search'>,
  actor: IRecordActor,
): Promise<IRecordAggregates> {
  const { where } = await buildQueryWhere(tableId, fields, query, actor)
  const aggregates = buildAggregateQuery(fields)

  const rows = await prisma.$queryRaw<TAggregateRow[]>`${aggregates.select} FROM "Record" ${where}`

  return aggregates.read(rows[0])
}

async function getRecordDetail(
  table: Pick<ITable, 'id' | 'number' | 'name'>,
  fields: IField[],
  address: string,
  actor: IRecordActor,
): Promise<IRecordDetail> {
  const row = await prisma.record.findUnique({
    where: buildRecordAddressWhere(
      table.id,
      address,
      buildRecordScopeWhere(actor.access.readScope, actor.userId),
    ),
    select: recordWithAuthorsSelect,
  })

  if (!row) {
    throw createError({ statusCode: 404, statusMessage: recordErrors.notFound })
  }

  const record = toRecordWithAuthors(row, fields)
  const references = await resolveRecordReferences(table.id, fields, [record], actor)

  return { table, fields, record, ...references }
}

/** `fields` are the caller's visible ones; `data` holds only those they may write. */
async function createRecord(
  tableId: string,
  fields: IField[],
  data: TRecordData,
  actor: IRecordActor,
): Promise<IRecord> {
  await RelationService.assertRelationTargets(fields, data, actor)
  await MemberService.assertMemberReferences(fields, data, actor.workspaceId)
  await FileService.assertFileReferences(tableId, fields, data, actor.userId)

  try {
    const record = await prisma.$transaction(async (tx) => {
      const { recordCounter } = await tx.table.update({
        where: { id: tableId },
        data: { recordCounter: { increment: 1 }, recordCount: { increment: 1 } },
        select: { recordCounter: true },
      })

      return tx.record.create({
        data: {
          tableId,
          number: recordCounter,
          data: toJsonData(data),
          createdById: actor.userId,
          updatedById: actor.userId,
        },
        select: recordSelect,
      })
    })

    return toSharedRecord(record, fields)
  } catch (error) {
    throw toHttpError(error, recordErrors)
  }
}

/**
 * `data` holds only the fields the caller may write, merged over the stored data so every other
 * keeps its value. The caller's update scope and the version they read are both in the `where`,
 * so neither a save racing another nor a record changing hands can slip past them. A miss is told
 * apart afterwards, scope before version: a record they read but may not edit is a 403 whatever its
 * version, one they may edit is a 412, one gone or out of their sight is the usual 404.
 */
async function updateRecord(
  tableId: string,
  fields: IField[],
  address: string,
  data: TRecordData,
  actor: IRecordActor,
  expectedUpdatedAt?: Date,
): Promise<IRecord> {
  // Read once however often asked: each check asks again for every id it cannot vouch for itself
  let storedData: Promise<TRecordData | null> | undefined
  const findStoredData = () =>
    (storedData ??= prisma.record
      .findUnique({ where: buildRecordAddressWhere(tableId, address), select: { data: true } })
      .then((stored) => (stored?.data as TRecordData | null | undefined) ?? null))

  await RelationService.assertRelationTargets(fields, data, actor, findStoredData)
  await MemberService.assertMemberReferences(fields, data, actor.workspaceId, findStoredData)
  await FileService.assertFileReferences(tableId, fields, data, actor.userId, findStoredData)

  let rows: TRecordRow[]
  try {
    rows = await prisma.$queryRaw<TRecordRow[]>(
      buildRecordMergeUpdate({
        tableId,
        address,
        patch: data,
        userId: actor.userId,
        updateScope: actor.access.updateScope,
        expectedUpdatedAt,
        now: new Date(),
      }),
    )
  } catch (error) {
    throw toHttpError(error, recordErrors)
  }

  const [row] = rows
  if (row) return toSharedRecord(row, fields)

  const current = await findReadableRecord(tableId, address, actor)
  if (current && !canUpdateRecord(actor.access, current, actor.userId)) {
    throw buildOwnRecordsError('edit')
  }
  if (current && expectedUpdatedAt) throw buildStaleWriteError('record')
  throw createError({ statusCode: 404, statusMessage: recordErrors.notFound })
}

/**
 * The count moves only after the delete found its row: a missing one throws before it. The scope
 * is in the `where`; a miss on a record the caller reads is theirs to be refused, not a 404.
 */
async function deleteRecord(
  tableId: string,
  address: string,
  actor: Pick<IRecordActor, 'userId' | 'access'>,
) {
  try {
    await prisma.$transaction(async (tx) => {
      await tx.record.delete({
        where: buildRecordAddressWhere(
          tableId,
          address,
          buildRecordScopeWhere(actor.access.deleteScope, actor.userId),
        ),
      })
      await tx.table.update({
        where: { id: tableId },
        data: { recordCount: { decrement: 1 } },
        select: { id: true },
      })
    })
  } catch (error) {
    if (isMissingRow(error)) {
      const current = await findReadableRecord(tableId, address, actor)
      if (current && !canDeleteRecord(actor.access, current, actor.userId)) {
        throw buildOwnRecordsError('delete')
      }
    }
    throw toHttpError(error, recordErrors)
  }
}

export const RecordService = {
  listRecords,
  listFieldAggregates,
  listBoard,
  listBoardColumn,
  listCalendar,
  getRecordDetail,
  createRecord,
  updateRecord,
  deleteRecord,
}
