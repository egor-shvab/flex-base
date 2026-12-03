import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { ITableViewSettings } from '#shared/types/view-settings'

/** The record columns a calendar may date records by: they are no field, so no module says so. */
export const CALENDAR_RECORD_COLUMN_KEYS = [CREATED_AT_KEY, UPDATED_AT_KEY] as const

/** Mirrors the `TableViewKind` enum; `TABLE` first, as the default. */
export const TABLE_VIEW_KINDS = ['TABLE', 'CALENDAR', 'BOARD'] as const

/** A member who never changed the view: the table, nothing chosen, nothing hidden. */
export const DEFAULT_TABLE_VIEW_SETTINGS: ITableViewSettings = {
  view: 'TABLE',
  calendar: { fieldKey: null, colourFieldKey: null },
  board: { fieldKey: null, hiddenColumns: [] },
}
