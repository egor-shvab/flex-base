/** One cell of a month's grid. */
export interface IMonthGridDay {
  /** `YYYY-MM-DD`. */
  date: string
  dayOfMonth: number
  /** False for the neighbouring months' days that fill the first and last weeks. */
  isInMonth: boolean
  isWeekend: boolean
  /** Names the day in full for assistive technology: «Sunday, 6 September». */
  label: string
}
