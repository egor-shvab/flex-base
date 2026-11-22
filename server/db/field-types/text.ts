import {
  jsonText,
  jsonTextPrefix,
  matchesPartially,
  matchesText,
} from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const TEXT_FIELD_SQL: IFieldSqlModule = {
  sql: {
    expr: jsonText,
    sortExpr: jsonTextPrefix,
    searchPredicate: matchesText,
    filter: matchesPartially,
    sortJoin: null,
    filterIndex: 'trigram',
    sortIndex: 'btree',
  },
  multi: null,
}
