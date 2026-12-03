import { Prisma } from '#server/generated/prisma/client'
import { matchesExactly, notSearchable, userNameJoin } from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'
import { readAuthorSource } from '#shared/field-types/author'
import type { IField } from '#shared/types/field'

/** The record's own column: an author is never stored in `data`. */
function authorColumn(field: IField): Prisma.Sql {
  return readAuthorSource(field) === 'createdBy'
    ? Prisma.sql`"createdById"`
    : Prisma.sql`"updatedById"`
}

export const AUTHOR_FIELD_SQL: IFieldSqlModule = {
  sql: {
    expr: authorColumn,
    searchPredicate: notSearchable,
    sortJoin: (field, alias) => userNameJoin(authorColumn(field), alias),
    dayExpr: null,
    filter: matchesExactly,
    filterIndex: 'btree',
    sortIndex: null,
  },
  multi: null,
}
