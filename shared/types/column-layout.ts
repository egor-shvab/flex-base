/** One column of a member's layout, keyed by `Field.key` or a record column's reserved key. */
export interface IColumnLayoutEntry {
  key: string
  hidden: boolean
  /** The whole column in CSS pixels; `null` keeps the content-sized default. */
  width: number | null
}

/** In display order; a column it does not name keeps its default place. */
export type TColumnLayout = IColumnLayoutEntry[]
