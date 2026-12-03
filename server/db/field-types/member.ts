import {
  containsAny,
  fieldArray,
  fieldText,
  firstElement,
  matchesExactly,
  notSearchable,
  userNameJoin,
} from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const MEMBER_FIELD_SQL: IFieldSqlModule = {
  sql: {
    expr: fieldText,
    searchPredicate: notSearchable,
    sortJoin: (field, alias) => userNameJoin(fieldText(field), alias),
    dayExpr: null,
    filter: matchesExactly,
    filterIndex: 'btree',
    sortIndex: null,
  },
  multi: {
    expr: fieldArray,
    searchPredicate: notSearchable,
    sortJoin: (field, alias) => userNameJoin(firstElement(field), alias),
    dayExpr: null,
    filter: containsAny,
    filterIndex: 'gin',
    sortIndex: null,
  },
}
