import { Prisma } from '#server/generated/prisma/client'
import { MOMENT_SQL } from '#server/db/field-types/date'
import { fieldText } from '#server/db/field-types/fragments'
import type { IFieldSqlModule } from '#server/db/field-types/types'

/** A wall-clock value with no zone: its day is its first ten characters, never a conversion. */
export const DATETIME_FIELD_SQL: IFieldSqlModule = {
  sql: { ...MOMENT_SQL, dayExpr: (field) => Prisma.sql`left(${fieldText(field)}, 10)` },
  multi: null,
}
