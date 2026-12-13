/** A row of `BaseReorderList`: a checkbox that may be turned off, and a place in the order. */
export interface IReorderItem {
  key: string
  label: string
  isChecked: boolean
  /** `false` disables the checkbox while it is off; one that is on can always be turned off. */
  isCheckable: boolean
  /** `false` leaves the moves out: the row has no place in the order. */
  isMovable: boolean
}
