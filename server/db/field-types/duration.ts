import { MEASURE_SQL } from '#server/db/field-types/number'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const DURATION_FIELD_SQL: IFieldSqlModule = { sql: MEASURE_SQL, multi: null }
