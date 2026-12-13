import {
  containsAny,
  fieldArray,
  fieldText,
  firstElement,
  matchesAny,
  matchesAnyElement,
  matchesText,
} from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const SELECT_FIELD_SQL: IFieldSqlModule = {
  sql: {
    expr: fieldText,
    searchPredicate: matchesText,
    filter: matchesAny,
    sortJoin: null,
    dayExpr: null,
    filterIndex: 'btree',
    sortIndex: 'btree',
  },
  multi: {
    expr: fieldArray,
    sortExpr: firstElement,
    searchPredicate: matchesAnyElement,
    filter: containsAny,
    sortJoin: null,
    dayExpr: null,
    filterIndex: 'gin',
    sortIndex: 'btree',
  },
}
