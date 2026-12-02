import { Prisma } from '#server/generated/prisma/client'
import { holdsValue } from '#server/db/field-types/fragments'
import { sqlFor } from '#server/db/field-types/registry'
import type { IField, TFieldAggregate } from '#shared/types/field'
import type { IRecordAggregates, TAggregateResult, TRecordSingleValue } from '#shared/types/record'

export type TAggregateRow = Record<string, unknown>

interface IAggregateColumns {
  columns: Prisma.Sql[]
  read: (row: TAggregateRow) => TAggregateResult
}

type TAggregatedField = IField & { aggregate: TFieldAggregate }

/** A JSON value or NULL, as `to_jsonb` hands it back: anything else reads as no value. */
function toSingleValue(value: unknown): TRecordSingleValue {
  return typeof value === 'string' || typeof value === 'number' ? value : null
}

function toNumber(value: unknown): number | null {
  return typeof value === 'number' ? value : null
}

function toCount(value: unknown): number {
  return typeof value === 'number' ? value : 0
}

/**
 * An alias is built from the field's position, never its key: a key is the user's, and an alias
 * cannot be a bound parameter.
 */
function buildAggregateColumns(field: TAggregatedField, index: number): IAggregateColumns {
  const expr = sqlFor(field).expr(field)
  const name = `a${index}`
  const alias = (suffix = '') => Prisma.raw(`"${name}${suffix}"`)

  switch (field.aggregate) {
    case 'SUM':
      return {
        columns: [Prisma.sql`to_jsonb(SUM(${expr})) AS ${alias()}`],
        read: (row) => ({ aggregate: 'SUM', value: toNumber(row[name]) }),
      }
    case 'AVERAGE':
      return {
        columns: [
          Prisma.sql`to_jsonb(AVG(${expr})) AS ${alias()}`,
          Prisma.sql`COUNT(${expr})::int AS ${alias('_count')}`,
        ],
        read: (row) => ({
          aggregate: 'AVERAGE',
          value: toNumber(row[name]),
          count: toCount(row[`${name}_count`]),
        }),
      }
    case 'RANGE':
      return {
        columns: [
          Prisma.sql`to_jsonb(MIN(${expr})) AS ${alias('_min')}`,
          Prisma.sql`to_jsonb(MAX(${expr})) AS ${alias('_max')}`,
        ],
        read: (row) => ({
          aggregate: 'RANGE',
          min: toSingleValue(row[`${name}_min`]),
          max: toSingleValue(row[`${name}_max`]),
        }),
      }
    case 'FILLED':
    case 'EMPTY': {
      const aggregate = field.aggregate
      const condition =
        aggregate === 'FILLED'
          ? holdsValue(field, expr)
          : Prisma.sql`NOT ${holdsValue(field, expr)}`
      return {
        columns: [Prisma.sql`(COUNT(*) FILTER (WHERE ${condition}))::int AS ${alias()}`],
        read: (row) => ({ aggregate, count: toCount(row[name]) }),
      }
    }
    case 'UNIQUE':
      return {
        columns: [Prisma.sql`COUNT(DISTINCT NULLIF((${expr})::text, ''))::int AS ${alias()}`],
        read: (row) => ({ aggregate: 'UNIQUE', count: toCount(row[name]) }),
      }
  }
}

function isAggregated(field: IField): field is TAggregatedField {
  return field.aggregate !== null
}

export interface IAggregateQuery {
  select: Prisma.Sql
  read: (row: TAggregateRow | undefined) => IRecordAggregates
}

/**
 * One pass over the matching rows for every field's footer and the exact count. `to_jsonb` hands a
 * value back as the JSON a record stores — a number stays a number, a date its ISO text — so the
 * footer formats it as the field's own cell would.
 */
export function buildAggregateQuery(fields: IField[]): IAggregateQuery {
  const aggregated = fields.filter(isAggregated).map((field, index) => ({
    key: field.key,
    ...buildAggregateColumns(field, index),
  }))

  const columns = [
    Prisma.sql`COUNT(*)::int AS "recordCount"`,
    ...aggregated.flatMap((entry) => entry.columns),
  ]

  return {
    select: Prisma.sql`SELECT ${Prisma.join(columns, ', ')}`,
    read: (row) => ({
      recordCount: toCount(row?.recordCount),
      results: Object.fromEntries(
        aggregated.map((entry): [string, TAggregateResult] => [entry.key, entry.read(row ?? {})]),
      ),
    }),
  }
}
