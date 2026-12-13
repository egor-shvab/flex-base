import { jsonCast, matchesExactly, notSearchable } from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const BOOLEAN_FIELD_SQL: IFieldSqlModule = {
  sql: {
    expr: (field) => jsonCast(field.key, 'boolean'),
    searchPredicate: notSearchable,
    filter: matchesExactly,
    sortJoin: null,
    dayExpr: null,
    filterIndex: 'btree',
    sortIndex: 'btree',
  },
  multi: null,
}
