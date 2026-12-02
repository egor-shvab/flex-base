import { MAX_TABLE_FIELDS } from '#shared/constants/field'
import { RECORD_NUMBER_KEY } from '#shared/constants/filter'

export const COLUMN_WIDTH_MIN = 80
export const COLUMN_WIDTH_MAX = 800

/** It opens the record and anchors the row, so no layout may move, hide or size it. */
export const PINNED_COLUMN_KEY = RECORD_NUMBER_KEY

/** A bound on the body, not on the table: a field cap is counted, not locked. */
export const COLUMN_LAYOUT_MAX_ENTRIES = MAX_TABLE_FIELDS * 2
