import { TEXT_SQL } from '#server/db/field-types/text'
import type { IFieldSqlModule } from '#server/db/field-types/types'

export const BARCODE_FIELD_SQL: IFieldSqlModule = { sql: TEXT_SQL, multi: null }
