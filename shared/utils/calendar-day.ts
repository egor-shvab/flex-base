import type { IDateRange } from '#shared/types/range'

/** A run of whole days, both ends `YYYY-MM-DD` and included. */
export interface IDayWindow {
  from: string
  to: string
}

const DAY_MS = 86_400_000

/** Days are UTC days throughout, as the SQL reads them: no local zone can shift one. */
function toUtcTime(day: string): number {
  return Date.parse(`${day}T00:00:00Z`)
}

function toDay(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}

/** The day `offset` days after `day` (before it, for a negative offset). */
export function toOffsetDay(day: string, offset: number): string {
  return toDay(toUtcTime(day) + offset * DAY_MS)
}

/** How many days `window` holds, both ends counted. */
export function toDaySpan(window: IDayWindow): number {
  return Math.round((toUtcTime(window.to) - toUtcTime(window.from)) / DAY_MS) + 1
}

/** The first and the last day of the month `day` falls in. */
export function toMonthWindow(day: string): IDayWindow {
  const [year, month] = day.split('-').map(Number) as [number, number]
  return {
    from: toDay(Date.UTC(year, month - 1, 1)),
    to: toDay(Date.UTC(year, month, 0)),
  }
}

/**
 * The month a calendar window shows, as far as the window reaches: the month of its middle day.
 * A month's grid runs less than a week into either neighbour, so its middle is always its month.
 */
export function toWindowMonth(window: IDayWindow): IDayWindow {
  const month = toMonthWindow(toOffsetDay(window.from, Math.floor((toDaySpan(window) - 1) / 2)))
  return {
    from: month.from > window.from ? month.from : window.from,
    to: month.to < window.to ? month.to : window.to,
  }
}

/**
 * Where two ranges of the same type overlap, an open end reaching as far as the other range; `null`
 * where they do not. Bounds compare as text: a type's dates and times sort that way.
 */
export function toRangeIntersection(first: IDateRange, second: IDateRange): IDateRange | null {
  const from =
    first.from === null || (second.from !== null && second.from > first.from)
      ? second.from
      : first.from
  const to =
    first.to === null || (second.to !== null && second.to < first.to) ? second.to : first.to

  return from !== null && to !== null && from > to ? null : { from, to }
}
