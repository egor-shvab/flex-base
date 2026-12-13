import type { TBadgeColor } from '#shared/types/color'

/** A board column as its controls name it: the store's column, labelled for this field. */
export interface IBoardColumnView {
  /** The choice, or `null` for «No {field}». */
  value: string | null
  /** `value` as a string no choice can be — «No {field}» is `''` — for keys and tabs. */
  key: string
  name: string
  color: TBadgeColor | null
  count: number
  isHidden: boolean
}
