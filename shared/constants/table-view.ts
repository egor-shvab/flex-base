import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'

/** The record columns a calendar may date records by: they are no field, so no module says so. */
export const CALENDAR_RECORD_COLUMN_KEYS = [CREATED_AT_KEY, UPDATED_AT_KEY] as const
