import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'
import type { ITableViewSettings } from '#shared/types/view-settings'

/**
 * The record columns a calendar may date records by and a card may show: they are no field, so no
 * module says so.
 */
export const VIEW_RECORD_COLUMN_KEYS = [CREATED_AT_KEY, UPDATED_AT_KEY] as const

/** Mirrors the `TableViewKind` enum; `TABLE` first, as the default. */
export const TABLE_VIEW_KINDS = ['TABLE', 'CALENDAR', 'BOARD'] as const

/** A member who never changed the view: the table, nothing chosen, nothing hidden. */
export const DEFAULT_TABLE_VIEW_SETTINGS: ITableViewSettings = {
  view: 'TABLE',
  calendar: { fieldKey: null, colourFieldKey: null, titleFieldKey: null },
  board: { fieldKey: null, hiddenColumns: [], titleFieldKey: null, cardFieldKeys: null },
}

/** The most fields a member may choose for under a board card's title. */
export const BOARD_CARD_FIELDS_MAX = 6

/** Cards a board column shows at first, and how many more each «Load more» brings. */
export const BOARD_COLUMN_PAGE = 10

/** Records a calendar day shows before its `+N more`. */
export const CALENDAR_DAY_PREVIEW = 3

/** The most days one calendar request reads: six weeks, a month's grid at its tallest. */
export const CALENDAR_WINDOW_DAYS_MAX = 42
