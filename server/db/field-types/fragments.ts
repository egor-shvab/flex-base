import { Prisma } from '#server/generated/prisma/client'
import { isMultiValue } from '#shared/field-types/cardinality'
import type { IField } from '#shared/types/field'
import type { TFilterValue } from '#shared/types/filter'
import { isListFilterValue, isRangeFilterValue, isScalarFilterValue } from '#shared/utils/filter'
import type { IJoinedSort, TFilterSql } from '#server/db/field-types/types'

/** The `::text` cast on the key disambiguates PostgreSQL's `->>` overloads. */
export function jsonText(key: string): Prisma.Sql {
  return Prisma.sql`data ->> ${key}::text`
}

/**
 * A B-tree refuses a row over ~2.7 kB, failing the write that stored it; 255 characters stay under
 * that at four bytes each. A sort index covers this, never the whole text.
 */
const TEXT_SORT_PREFIX_LENGTH = Prisma.raw('255')

export function jsonTextPrefix(field: IField): Prisma.Sql {
  return Prisma.sql`left(${jsonText(field.key)}, ${TEXT_SORT_PREFIX_LENGTH})`
}

/** A field's stored value as text — the `expr` of every type kept under its key in `data`. */
export function fieldText(field: IField): Prisma.Sql {
  return jsonText(field.key)
}

export function fieldArray(field: IField): Prisma.Sql {
  return jsonArray(field.key)
}

export function jsonArray(key: string): Prisma.Sql {
  return Prisma.sql`data -> ${key}::text`
}

const SQL_TYPE_BY_JSON_TYPE = { number: 'numeric', boolean: 'boolean' } as const

/**
 * Casts only a value stored as that JSON type, anything else reading as NULL: a cast that raises
 * takes down the whole query — and, inside an index expression, the write that stored the value.
 */
export function jsonCast(key: string, jsonType: keyof typeof SQL_TYPE_BY_JSON_TYPE): Prisma.Sql {
  const storedType = Prisma.raw(`'${jsonType}'`)
  const sqlType = Prisma.raw(SQL_TYPE_BY_JSON_TYPE[jsonType])
  return Prisma.sql`CASE WHEN jsonb_typeof(data -> ${key}::text) = ${storedType} THEN (${jsonText(key)})::${sqlType} END`
}

/**
 * `jsonb_array_elements_text` raises on a scalar, taking down the whole query — and a row written
 * mid-migration is a scalar, as is `null`.
 */
function jsonArrayElements(key: string): Prisma.Sql {
  return Prisma.sql`CASE WHEN jsonb_typeof(${jsonArray(key)}) = 'array'
    THEN ${jsonArray(key)} ELSE '[]'::jsonb END`
}

export function toContainsPattern(value: TFilterValue): string {
  return `%${String(value ?? '').replace(/[\\%_]/g, (character) => `\\${character}`)}%`
}

export const matchesPartially: TFilterSql = (expr, value) =>
  isScalarFilterValue(value) ? Prisma.sql`${expr} ILIKE ${toContainsPattern(value)}` : null

export const matchesExactly: TFilterSql = (expr, value) =>
  isScalarFilterValue(value) ? Prisma.sql`${expr} = ${value}` : null

export const matchesAny: TFilterSql = (expr, value) =>
  isListFilterValue(value) && value.length > 0
    ? Prisma.sql`${expr} IN (${Prisma.join(value)})`
    : null

/**
 * The `?|` operator, never `jsonb_exists_any`: only an operator can use a GIN index or get
 * selectivity statistics. Parenthesised so it cannot bind to a sibling's last term.
 */
export const containsAny: TFilterSql = (expr, value) =>
  isListFilterValue(value) && value.length > 0
    ? Prisma.sql`(${expr} ?| ARRAY[${Prisma.join(value)}]::text[])`
    : null

export const withinRange: TFilterSql = (expr, value) => {
  if (!isRangeFilterValue(value)) return null

  const bounds: Prisma.Sql[] = []
  if (value.from !== null) bounds.push(Prisma.sql`${expr} >= ${value.from}`)
  if (value.to !== null) bounds.push(Prisma.sql`${expr} <= ${value.to}`)

  return bounds.length > 0 ? Prisma.join(bounds, ' AND ') : null
}

/**
 * Orders by a label read from another row: `source` selects it as `ref_label` beside its `ref_id`.
 * A derived table with renamed columns, not a plain `LEFT JOIN "Record"`, which would make every
 * unqualified `data`, `id` and `"tableId"` around it ambiguous; `LEFT`, so a dangling id keeps its
 * row and sorts last.
 */
function labelJoin(source: Prisma.Sql, storedId: Prisma.Sql, alias: string): IJoinedSort {
  const joined = Prisma.raw(`"${alias}"`)

  return {
    join: Prisma.sql`LEFT JOIN (${source}) AS ${joined} ON ${joined}.ref_id = ${storedId}`,
    expr: Prisma.sql`${joined}.ref_label`,
  }
}

/** Orders by the linked record's label field, read from the target table alone. */
export function targetLabelJoin(field: IField, alias: string): IJoinedSort {
  const storedId = isMultiValue(field)
    ? Prisma.sql`data -> ${field.key}::text ->> 0`
    : Prisma.sql`data ->> ${field.key}::text`

  const labelFieldKey = field.options?.labelFieldKey
  const targetTableId = field.options?.targetTableId

  if (labelFieldKey === undefined || targetTableId === undefined) {
    return { join: Prisma.empty, expr: storedId }
  }

  return labelJoin(
    Prisma.sql`SELECT id AS ref_id, data ->> ${labelFieldKey}::text AS ref_label
      FROM "Record" WHERE "tableId" = ${targetTableId}`,
    storedId,
    alias,
  )
}

/** Orders by the name of the user an id names — a user's email or hash never reaches the query. */
export function userNameJoin(storedId: Prisma.Sql, alias: string): IJoinedSort {
  return labelJoin(Prisma.sql`SELECT id AS ref_id, name AS ref_label FROM "User"`, storedId, alias)
}

/** Orders by an uploaded file's name, reading nothing else of its row. */
export function fileNameJoin(storedId: Prisma.Sql, alias: string): IJoinedSort {
  return labelJoin(
    Prisma.sql`SELECT id AS ref_id, name AS ref_label FROM "FileAsset"`,
    storedId,
    alias,
  )
}

/** For a type nothing filters by: its shared module claims no param, so this is never reached. */
export const notFilterable: TFilterSql = () => null

export function firstElement(field: IField): Prisma.Sql {
  return Prisma.sql`${jsonArray(field.key)} ->> 0`
}

export function matchesText(key: string, pattern: string): Prisma.Sql {
  return Prisma.sql`${jsonText(key)} ILIKE ${pattern}`
}

export const notSearchable = (): null => null

export function matchesAnyElement(key: string, pattern: string): Prisma.Sql {
  return Prisma.sql`EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(${jsonArrayElements(key)}) AS element
    WHERE element ILIKE ${pattern}
  )`
}

/**
 * Whether the record holds a value for the field, never NULL: an empty text is blank, and so is an
 * empty list — or a scalar left in a list field before it was widened, if it is empty.
 */
export function holdsValue(field: IField, expr: Prisma.Sql): Prisma.Sql {
  if (!isMultiValue(field)) return Prisma.sql`COALESCE((${expr})::text <> '', FALSE)`

  return Prisma.sql`COALESCE(CASE jsonb_typeof(${expr})
    WHEN 'array' THEN jsonb_array_length(${expr}) > 0
    WHEN 'string' THEN ${expr} #>> '{}' <> ''
    ELSE FALSE END, FALSE)`
}
