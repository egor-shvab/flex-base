import {
  fieldText,
  jsonTextPrefix,
  matchesPartially,
  matchesText,
} from '#server/db/field-types/fragments'
import type { IFieldSqlModule, IFieldSqlRules } from '#server/db/field-types/types'

/** Every type stored as typed text compares, searches and indexes as text. */
export const TEXT_SQL: IFieldSqlRules = {
  expr: fieldText,
  sortExpr: jsonTextPrefix,
  searchPredicate: matchesText,
  filter: matchesPartially,
  sortJoin: null,
  dayExpr: null,
  filterIndex: 'trigram',
  sortIndex: 'btree',
}

export const TEXT_FIELD_SQL: IFieldSqlModule = { sql: TEXT_SQL, multi: null }
