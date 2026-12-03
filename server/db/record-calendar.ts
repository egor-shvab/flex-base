import { Prisma } from '#server/generated/prisma/client'
import type { IRecordOrder } from '#server/db/record-sql'
import { recordColumns, type TRecordRow } from '#server/db/records'
import type { IDayWindow } from '#shared/utils/calendar-day'

/**
 * A record shown on a day, with that day and how many records it holds — or, when the window holds
 * none, one row of nulls carrying the counts alone. Every row carries the two capped counts.
 */
export type TCalendarRow = { [K in keyof TRecordRow]: TRecordRow[K] | null } & {
  calendarDay: string | null
  dayCount: number | null
  outsideCount: number
  undatedCount: number
}

export interface ICalendarQuery {
  where: Prisma.Sql
  /** Orders the records of one day. */
  order: IRecordOrder
  /** The day a record falls on, as `YYYY-MM-DD` text (`toDayExpr`). */
  day: Prisma.Sql
  window: IDayWindow
  /** The part of the window its month covers: a record dated elsewhere is outside it. */
  month: IDayWindow
  /** Records per day sent, at most. */
  limit: number
  /** Each of the two counts stops here, as a page's total does. */
  countCap: number
}

/**
 * Every day of the window — its exact count and first `limit` records — in one pass over the rows
 * dated within it, and beside them how many matching records are dated outside the month or not at
 * all, each count stopping at `countCap`. The counts sit in a one-row subquery joined to the days,
 * so they arrive even when the window holds no record. `''` is no day, as it is no value.
 */
export function buildCalendarQuery(query: ICalendarQuery): Prisma.Sql {
  const { where, order, day, window, month, limit, countCap } = query

  return Prisma.sql`
    SELECT ${recordColumns}, "calendarDay", "dayCount", "outsideCount", "undatedCount"
    FROM (
      SELECT
        (SELECT count(*) FROM (
          SELECT 1 FROM "Record" ${where}
            AND ${day} <> '' AND ${day} NOT BETWEEN ${month.from} AND ${month.to}
          LIMIT ${countCap}
        ) AS outside)::int AS "outsideCount",
        (SELECT count(*) FROM (
          SELECT 1 FROM "Record" ${where} AND COALESCE(${day}, '') = ''
          LIMIT ${countCap}
        ) AS undated)::int AS "undatedCount"
    ) AS counts
    LEFT JOIN (
      SELECT ${recordColumns}, "calendarDay", "dayRank", "dayCount"
      FROM (
        SELECT ${recordColumns}, ${day} AS "calendarDay",
          row_number() OVER (PARTITION BY ${day} ORDER BY ${order.orderBy}) AS "dayRank",
          (count(*) OVER (PARTITION BY ${day}))::int AS "dayCount"
        FROM "Record"
        ${order.join}
        ${where} AND ${day} BETWEEN ${window.from} AND ${window.to}
      ) AS ranked
      WHERE "dayRank" <= ${limit}
    ) AS calendar ON TRUE
    ORDER BY "calendarDay", "dayRank"
  `
}
