import { jsonCast, matchesText, notSearchable, withinRange } from '#server/db/field-types/fragments'
import type { IFieldSqlModule, IFieldSqlRules } from '#server/db/field-types/types'

const NUMBER_SQL: IFieldSqlRules = {
  expr: (field) => jsonCast(field.key, 'number'),
  searchPredicate: matchesText,
  filter: withinRange,
  sortJoin: null,
  dayExpr: null,
  filterIndex: 'btree',
  sortIndex: 'btree',
}

/** A number that only stands for something — a score, seconds — compares as one, unsearched. */
export const MEASURE_SQL: IFieldSqlRules = { ...NUMBER_SQL, searchPredicate: notSearchable }

export const NUMBER_FIELD_SQL: IFieldSqlModule = { sql: NUMBER_SQL, multi: null }
