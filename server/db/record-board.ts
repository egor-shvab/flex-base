import { Prisma } from '#server/generated/prisma/client'
import { sqlFor } from '#server/db/field-types/registry'
import type { IRecordOrder } from '#server/db/record-sql'
import { recordColumns, type TRecordRow } from '#server/db/records'
import { choiceValues } from '#shared/field-types/select'
import type { IField } from '#shared/types/field'

/** A card of the board, with the column it falls in and how many records that column holds. */
export type TBoardRow = TRecordRow & { boardGroup: string | null; boardCount: number }

/**
 * The column a record falls in: its value where that is one of the field's choices, otherwise NULL
 * — the «No {field}» column, which so also collects `''` and a value orphaned by a renamed choice.
 */
function buildBoardGroup(groupField: IField): Prisma.Sql {
  const choices = choiceValues(groupField)
  if (choices.length === 0) return Prisma.sql`NULL::text`

  const expr = sqlFor(groupField).expr(groupField)

  return Prisma.sql`CASE WHEN ${expr} IN (${Prisma.join(choices)}) THEN ${expr} END`
}

/**
 * Every column's first `limit` cards and its exact count in one pass over the matching rows: a
 * window per column, not a statement per column. Cards come back in the view's order within each.
 */
export function buildBoardQuery(
  where: Prisma.Sql,
  order: IRecordOrder,
  groupField: IField,
  limit: number,
): Prisma.Sql {
  const group = buildBoardGroup(groupField)

  return Prisma.sql`
    SELECT ${recordColumns}, "boardGroup", "boardCount"
    FROM (
      SELECT ${recordColumns}, ${group} AS "boardGroup",
        row_number() OVER (PARTITION BY ${group} ORDER BY ${order.orderBy}) AS "boardRank",
        (count(*) OVER (PARTITION BY ${group}))::int AS "boardCount"
      FROM "Record"
      ${order.join}
      ${where}
    ) AS board
    WHERE "boardRank" <= ${limit}
    ORDER BY "boardRank"
  `
}

/** The next `limit` cards of one column, after the `offset` it already shows. */
export function buildBoardColumnQuery(
  where: Prisma.Sql,
  order: IRecordOrder,
  groupField: IField,
  value: string | null,
  page: { offset: number; limit: number },
): Prisma.Sql {
  const group = buildBoardGroup(groupField)
  const inColumn = value === null ? Prisma.sql`${group} IS NULL` : Prisma.sql`${group} = ${value}`

  return Prisma.sql`
    SELECT ${recordColumns} FROM "Record"
    ${order.join}
    ${where} AND ${inColumn}
    ORDER BY ${order.orderBy}
    LIMIT ${page.limit} OFFSET ${page.offset}
  `
}
