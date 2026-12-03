import type { TABLE_VIEW_KINDS } from '#shared/constants/table-view'

export type TTableViewKind = (typeof TABLE_VIEW_KINDS)[number]

export interface ICalendarViewSettings {
  /** A field's key or a calendar record column's; `null` until one is chosen. */
  fieldKey: string | null
  /** `null` draws neutral chips. */
  colourFieldKey: string | null
}

export interface IBoardViewSettings {
  fieldKey: string | null
  /** Choice values of the grouping field; `null` is its «No {field}» column. */
  hiddenColumns: (string | null)[]
}

/** One member's view of one table; each mode keeps its own choices while another is shown. */
export interface ITableViewSettings {
  view: TTableViewKind
  calendar: ICalendarViewSettings
  board: IBoardViewSettings
}
