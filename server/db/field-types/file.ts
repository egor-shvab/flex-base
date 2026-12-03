import {
  fieldArray,
  fieldText,
  fileNameJoin,
  firstElement,
  notFilterable,
  notSearchable,
} from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'

/** Stores file ids: never filtered or searched, sorted by the (first) file's name. */
export const FILE_FIELD_SQL: IFieldSqlModule = {
  sql: {
    expr: fieldText,
    searchPredicate: notSearchable,
    sortJoin: (field, alias) => fileNameJoin(fieldText(field), alias),
    dayExpr: null,
    filter: notFilterable,
    filterIndex: null,
    sortIndex: null,
  },
  multi: {
    expr: fieldArray,
    searchPredicate: notSearchable,
    sortJoin: (field, alias) => fileNameJoin(firstElement(field), alias),
    dayExpr: null,
    filter: notFilterable,
    filterIndex: null,
    sortIndex: null,
  },
}
