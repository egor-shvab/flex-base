import {
  containsAny,
  fieldArray,
  fieldText,
  matchesExactly,
  notSearchable,
  targetLabelJoin,
} from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const RELATION_FIELD_SQL: IFieldSqlModule = {
  sql: {
    expr: fieldText,
    searchPredicate: notSearchable,
    sortJoin: targetLabelJoin,
    dayExpr: null,
    filter: matchesExactly,
    filterIndex: 'btree',
    sortIndex: null,
  },
  multi: {
    expr: fieldArray,
    sortJoin: targetLabelJoin,
    dayExpr: null,
    searchPredicate: notSearchable,
    filter: containsAny,
    filterIndex: 'gin',
    sortIndex: null,
  },
}
