import { fieldText, matchesText, withinRange } from '#server/db/field-types/fragments'
import type { IFieldSqlModule, IFieldSqlRules } from '#server/db/field-types/types'

/** A fixed-width ISO string — a date, a time, both — orders and compares as its text. */
export const MOMENT_SQL: IFieldSqlRules = {
  expr: fieldText,
  searchPredicate: matchesText,
  filter: withinRange,
  sortJoin: null,
  dayExpr: null,
  filterIndex: 'btree',
  sortIndex: 'btree',
}

export const DATE_FIELD_SQL: IFieldSqlModule = {
  sql: { ...MOMENT_SQL, dayExpr: fieldText },
  multi: null,
}
