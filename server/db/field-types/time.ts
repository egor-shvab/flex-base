import { DATE_SQL } from '#server/db/field-types/date'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const TIME_FIELD_SQL: IFieldSqlModule = { sql: DATE_SQL, multi: null }
